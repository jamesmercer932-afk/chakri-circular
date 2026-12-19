// Runs the site on a PC or an ordinary server. The site itself is in core.js.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { createCore } from './core.js';
import { createAI } from './ai.js';
import { SOURCES } from './sources.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');

export function createApp({ dataDir = path.join(ROOT, 'data'), trustProxy = false, locked = false, seed = true, ...options } = {}) {
  const uploads = path.join(dataDir, 'uploads');
  fs.mkdirSync(uploads, { recursive: true });
  const secret = (name, bytes) => {
    const file = path.join(dataDir, name);
    if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(bytes).toString('base64url'), { mode: 0o600 });
    return fs.readFileSync(file, 'utf8').trim();
  };
  const adminKey = secret('admin-key.txt', 18);
  const sitePassword = locked ? secret('site-password.txt', 12) : null;
  if (locked && sitePassword.length < 8) throw new Error('data/site-password.txt needs at least 8 characters');

  const db = new DatabaseSync(path.join(dataDir, 'jobs.db'));
  db.exec('PRAGMA journal_mode = WAL');
  const fileOf = (id, ext) => path.join(uploads, `${id}.${ext}`);
  const { handle, check } = createCore({
    ...options, db, adminKey, sitePassword, locked, seed,
    files: {
      put: (id, ext, bytes) => fs.writeFileSync(fileOf(id, ext), bytes),
      get: (id, ext) => (fs.existsSync(fileOf(id, ext)) ? fs.readFileSync(fileOf(id, ext)) : null),
      remove: (id, ext) => fs.rmSync(fileOf(id, ext), { force: true }),
    },
    asset: async name => (fs.readdirSync(PUBLIC).includes(name) ? fs.readFileSync(path.join(PUBLIC, name)) : null),
    atomic: work => {
      db.exec('BEGIN');
      try { work(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  });

  const server = http.createServer(async (req, res) => {
    try {
      const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
      const request = new Request(new URL(req.url, 'http://localhost'), { method: req.method, headers: Object.entries(req.headers).map(([k, v]) => [k, String(v)]), ...(hasBody && { body: Readable.toWeb(req), duplex: 'half' }) });
      request.ip = (trustProxy && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
      const out = await handle(request);
      res.writeHead(out.status, Object.fromEntries(out.headers));
      if (req.method === 'HEAD' || !out.body) return res.end();
      await pipeline(Readable.fromWeb(out.body), res);
    } catch (e) {
      if (res.headersSent) return res.destroy();
      res.writeHead(400); res.end();
    }
  });
  server.on('close', () => db.close());
  return { server, adminKey, check };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000, host = process.env.HOST || '127.0.0.1';
  const minutes = Math.max(5, Number(process.env.CHECK_MINUTES) || 10);
  // Anything reachable from outside this computer is private unless PUBLIC=1 says otherwise.
  const trustProxy = process.env.TRUST_PROXY === '1';
  const locked = process.env.PUBLIC !== '1' && (trustProxy || !['127.0.0.1', 'localhost', '::1'].includes(host) || process.env.PRIVATE === '1');
  const { server, check } = createApp({ locked, ai: process.env.AI === '0' ? null : createAI({ url: process.env.AI_URL, model: process.env.AI_MODEL, key: process.env.AI_KEY }), sources: SOURCES.filter(x => !x.needs || process.env[x.needs] !== '0'), trustProxy, autoApprove: process.env.AUTO_APPROVE === '1', seed: process.env.SEED === '1' });
  check(); setInterval(check, minutes * 60e3);
  server.listen(port, host, () => console.log(`Job board: http://localhost:${port}\nAdmin page: http://localhost:${port}/admin (key is in data/admin-key.txt)\n${locked ? 'Private: the password is in data/site-password.txt' : 'No password: anyone who can reach this address can open it'}`));
}
