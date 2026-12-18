// Vercel adapter for the chat endpoint (/api/chat). Logic lives in lib/cindy.js.
import { handleChat } from '../lib/cindy.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { status, body } = await handleChat(req.body);
  return res.status(status).json(body);
}
