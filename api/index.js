// Vercel serverless entry: every /api/* request is rewritten here (see vercel.json).
// The Express app is built once per warm function; the MongoDB connection is cached between requests.
import { createApp } from '../server/src/app.js';
import { connectDbServerless } from '../server/src/db.js';

const app = createApp();

export default async function handler(req, res) {
  try {
    await connectDbServerless();
  } catch (err) {
    console.error('[db] connection failed:', err.message);
    res.writeHead(503, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: false, code: 'db_unavailable', message: 'The database is not reachable right now. Please try again shortly.', errors: {} }));
  }
  return app(req, res);
}
