// Shared chat logic used by every host (Netlify, Vercel, local dev).
import { SYSTEM_PROMPT } from './persona.js';

// Gemini's native API. Models are tried in order; if one is busy or slow, the next is used.
const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
// Free hosting plans cut off slow requests, so the whole reply (including fallbacks) must fit in this budget.
const BUDGET_MS = Number(process.env.CHAT_BUDGET_MS) || 9000;

async function callGemini(model, apiKey, contents, timeoutMs) {
  const res = await fetch(`${API}/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      generationConfig: { maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: 'low' } },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => ({}));
  const reply = (data?.candidates?.[0]?.content?.parts || [])
    .filter(p => !p.thought && typeof p.text === 'string')
    .map(p => p.text).join('').trim();
  return { status: res.status, ok: res.ok, reply, error: data?.error?.message };
}

// Takes the parsed request body, returns { status, body } for the host adapter to send.
export async function handleChat(reqBody) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { status: 500, body: { error: 'GEMINI_API_KEY is not configured on the server.' } };

  const { messages } = reqBody || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return { status: 400, body: { error: 'messages array is required' } };
  }

  // Keep only user/assistant text turns, cap length to protect the free tier
  const contents = messages
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-40)
    .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content.slice(0, 4000) }] }));

  const models = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash')
    .split(',').map(s => s.trim()).filter(Boolean);
  const deadline = Date.now() + BUDGET_MS;

  let last = { status: 502, error: 'No model responded' };
  for (const model of models) {
    const remaining = deadline - Date.now();
    if (remaining < 1000) break;
    try {
      const r = await callGemini(model, apiKey, contents, remaining);
      if (r.ok && r.reply) return { status: 200, body: { reply: r.reply } };
      last = { status: r.ok ? 502 : r.status, error: r.error || 'Empty response from model' };
      if (r.ok || !RETRYABLE.has(r.status)) break;
    } catch (err) {
      last = { status: 504, error: `${model} did not respond in time` };
    }
  }
  return { status: last.status, body: { error: last.error } };
}
