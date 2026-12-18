// Netlify adapter for the chat endpoint (/api/chat). Logic lives in lib/cindy.js.
import { handleChat } from '../../lib/cindy.js';

export default async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  const reqBody = await req.json().catch(() => null);
  const { status, body } = await handleChat(reqBody);
  return Response.json(body, { status });
};

export const config = { path: '/api/chat' };
