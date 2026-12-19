// Runs the site on Cloudflare's free plan. The site itself is in core.js.
// Every request, pictures and scripts included, goes through the password check in core.js.
import { DurableObject } from 'cloudflare:workers';
import { createCore } from '../core.js';
import { SOURCES } from '../sources.js';
import { createAI } from '../ai.js';

// Cloudflare's free plan includes 10,000 AI "neurons" a day and cannot be billed for more.
// The site stops using the model well before that, then falls back to its built-in rules until 06:00 Bangladesh time (00:00 UTC).
const MODEL = '@cf/qwen/qwen3.8-27b';
const DAILY_NEURONS = 8000;
const NEURONS_PER_TOKEN = { in: 40909 / 1e6, out: 290909 / 1e6 }; // from Cloudflare's price list

const PIECE = 1024 * 1024; // uploaded files are stored in pieces, because one database value has a size limit

export class JobBoard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    const db = {
      exec: text => sql.exec(text),
      prepare: text => ({
        get: (...args) => sql.exec(text, ...args).toArray()[0],
        all: (...args) => sql.exec(text, ...args).toArray(),
        run: (...args) => {
          sql.exec(text, ...args);
          return sql.exec('SELECT last_insert_rowid() AS lastInsertRowid, changes() AS changes').one();
        },
      }),
    };
    db.exec('CREATE TABLE IF NOT EXISTS files (job_id INTEGER, piece INTEGER, data BLOB NOT NULL, PRIMARY KEY (job_id, piece))');
    const files = {
      put(id, ext, bytes) {
        files.remove(id);
        for (let at = 0, piece = 0; at < bytes.length; at += PIECE) sql.exec('INSERT INTO files (job_id, piece, data) VALUES (?, ?, ?)', id, piece++, new Uint8Array(bytes.subarray(at, at + PIECE)).buffer);
      },
      get(id) {
        const pieces = sql.exec('SELECT data FROM files WHERE job_id = ? ORDER BY piece', id).toArray();
        return pieces.length ? new Blob(pieces.map(p => p.data)) : null;
      },
      remove: id => sql.exec('DELETE FROM files WHERE job_id = ?', id),
    };
    this.db = db;
    db.exec('CREATE TABLE IF NOT EXISTS ai_use (day TEXT PRIMARY KEY, neurons REAL NOT NULL)');
    const today = () => new Date().toISOString().slice(0, 10);
    const used = () => db.prepare('SELECT neurons FROM ai_use WHERE day = ?').get(today())?.neurons ?? 0;
    const ai = env.AI && env.AI_OFF !== '1' && createAI({
      model: MODEL, name: 'Qwen 3.8 27B', host: 'Cloudflare', extra: { reasoning_effort: 'low' },
      ready: () => used() < DAILY_NEURONS,
      send: async request => {
        const out = await env.AI.run(MODEL, request);
        const u = out?.usage ?? {}, prompt = JSON.stringify(request.messages).length;
        // Counted from what Cloudflare reports, or a generous guess when it reports nothing.
        const cost = (u.prompt_tokens ?? prompt) * NEURONS_PER_TOKEN.in + (u.completion_tokens ?? 500) * NEURONS_PER_TOKEN.out;
        db.prepare('INSERT INTO ai_use (day, neurons) VALUES (?, ?) ON CONFLICT (day) DO UPDATE SET neurons = neurons + excluded.neurons').run(today(), cost);
        db.prepare('DELETE FROM ai_use WHERE day < ?').run(new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10));
        this.lastUsage = { ...u, cost };
        return out?.choices?.[0]?.message?.content ?? out?.response;
      },
    });
    this.core = createCore({
      db, files, ai: ai || null, locked: true, adminKey: env.ADMIN_KEY, sitePassword: env.SITE_PASSWORD, sources: SOURCES,
      atomic: work => ctx.storage.transactionSync(work),
      asset: async name => { const r = await env.ASSETS.fetch('https://assets.local/' + name); return r.ok ? r.arrayBuffer() : null; },
    });
  }
  async fetch(request) {
    request.ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
    return this.core.handle(request);
  }
  // Waits until the existing jobs have been moved in, so that new ones can't take their numbers.
  async check() {
    if (this.db.prepare('SELECT 1 FROM jobs LIMIT 1').get()) await this.core.check();
  }
}

const ready = env => env.SITE_PASSWORD?.length >= 16 && env.ADMIN_KEY?.length >= 16;
const board = env => env.BOARD.get(env.BOARD.idFromName('main'), { locationHint: 'apac' });

export default {
  // Without both secrets nothing opens at all.
  fetch: (request, env) => (ready(env) ? board(env).fetch(request) : new Response('This site is private.', { status: 503, headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' } })),
  scheduled: async (event, env) => { if (ready(env)) await board(env).check(); },
};
