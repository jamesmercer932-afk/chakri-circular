import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { DISTRICTS, DIVISIONS, DIVISION_OF, ORG_TYPES, CATEGORIES, EMPLOYMENT, EDUCATION, todayBD } from './public/data.js';
import { samples } from './samples.js';
import { createAI } from './ai.js';
import { SOURCES } from './sources.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const PAGE_SIZE = 20;
const MAX_FILE = 5 * 1024 * 1024;
const MAX_BODY = 8 * 1024 * 1024;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const FILE_TYPES = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

const hash = s => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));
class HttpError extends Error { constructor(status, code, fields) { super(code); this.status = status; this.fields = fields; } }

const FIELDS = ['title', 'org', 'org_type', 'category', 'district', 'division', 'employment', 'education', 'vacancies', 'experience', 'age_max',
  'salary_min', 'salary_max', 'description', 'requirements', 'how_to_apply', 'apply_url', 'apply_email', 'circular_no', 'deadline'];

// Returns clean values, or throws a 400 naming each bad field.
export function validate(input) {
  const v = {}, bad = {};
  const text = (k, max, required) => {
    const s = typeof input[k] === 'string' ? input[k].normalize('NFC').trim() : '';
    if (required && !s) bad[k] = 'required'; else if (s.length > max) bad[k] = 'too_long';
    v[k] = s;
  };
  const pick = (k, options) => { v[k] = input[k]; if (typeof input[k] !== 'string' || !Object.hasOwn(options, input[k])) bad[k] = 'required'; };
  const int = (k, min, max) => {
    if (input[k] === '' || input[k] == null) { v[k] = null; return; }
    const n = Number(input[k]);
    if (!Number.isInteger(n) || n < min || n > max) bad[k] = 'bad_number';
    v[k] = n;
  };
  text('title', 150, true); text('org', 150, true); text('description', 8000, true);
  text('requirements', 5000); text('how_to_apply', 3000); text('apply_url', 500); text('apply_email', 200); text('circular_no', 100);
  pick('org_type', ORG_TYPES); pick('category', CATEGORIES); pick('district', DISTRICTS); pick('employment', EMPLOYMENT); pick('education', EDUCATION);
  int('vacancies', 1, 100000); int('experience', 0, 40); int('age_max', 16, 80); int('salary_min', 0, 10000000); int('salary_max', 0, 10000000);
  if (v.salary_min != null && v.salary_max != null && v.salary_max < v.salary_min) bad.salary_max = 'salary_order';
  if (v.apply_url) { try { if (!['http:', 'https:'].includes(new URL(v.apply_url).protocol)) throw 0; } catch { bad.apply_url = 'bad_url'; } }
  if (v.apply_email && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(v.apply_email)) bad.apply_email = 'bad_email';
  if (!v.apply_url && !v.apply_email && !v.how_to_apply) bad.how_to_apply = 'need_apply';
  v.deadline = input.deadline;
  const d = typeof v.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.deadline) ? new Date(v.deadline + 'T00:00:00Z') : null;
  if (!d || isNaN(d) || d.toISOString().slice(0, 10) !== v.deadline) bad.deadline = 'required';
  else if (v.deadline < todayBD()) bad.deadline = 'past_date';
  v.division = DIVISION_OF[v.district] ?? null;
  if (Object.keys(bad).length) throw new HttpError(400, 'invalid', bad);
  return v;
}

function readFile(file) {
  if (!file) return null;
  if (typeof file.data !== 'string') throw new HttpError(400, 'invalid', { file: 'bad_file' });
  const buf = Buffer.from(file.data, 'base64');
  if (buf.length > MAX_FILE) throw new HttpError(400, 'invalid', { file: 'file_size' });
  // Trust the bytes, not the file name.
  const head = buf.toString('latin1', 0, 12);
  const ext = head.startsWith('%PDF') ? 'pdf' : head.startsWith('\x89PNG') ? 'png' : head.startsWith('\xff\xd8\xff') ? 'jpg'
    : head.startsWith('RIFF') && head.slice(8) === 'WEBP' ? 'webp' : null;
  if (!ext) throw new HttpError(400, 'invalid', { file: 'bad_file' });
  return { buf, ext };
}

async function readPage(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'job-board-checker/0.1' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('The site answered ' + r.status);
  return r.text();
}

export function createApp({ ai = null, dataDir = path.join(ROOT, 'data'), seed = true, autoApprove = false, postLimit = 10, trustProxy = false, locked = false, sources = [], fetchPage = readPage } = {}) {
  const uploads = path.join(dataDir, 'uploads');
  fs.mkdirSync(uploads, { recursive: true });
  const keyFile = path.join(dataDir, 'admin-key.txt');
  if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, crypto.randomBytes(18).toString('base64url'), { mode: 0o600 });
  const adminKey = fs.readFileSync(keyFile, 'utf8').trim();
  let sitePassword = null;
  if (locked) {
    const file = path.join(dataDir, 'site-password.txt');
    if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(12).toString('base64url'), { mode: 0o600 });
    sitePassword = fs.readFileSync(file, 'utf8').trim();
    if (sitePassword.length < 8) throw new Error('data/site-password.txt needs at least 8 characters');
  }

  const db = new DatabaseSync(path.join(dataDir, 'jobs.db'));
  const fresh = !db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'jobs'").get();
  db.exec(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL, org TEXT NOT NULL, org_type TEXT NOT NULL, category TEXT NOT NULL,
      district TEXT NOT NULL, division TEXT, employment TEXT NOT NULL, education TEXT NOT NULL,
      vacancies INTEGER, experience INTEGER, age_max INTEGER, salary_min INTEGER, salary_max INTEGER,
      description TEXT NOT NULL, requirements TEXT, how_to_apply TEXT, apply_url TEXT, apply_email TEXT,
      circular_no TEXT, deadline TEXT NOT NULL,
      file_ext TEXT, status TEXT NOT NULL DEFAULT 'pending', is_sample INTEGER NOT NULL DEFAULT 0,
      manage_key TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS seen (key TEXT PRIMARY KEY, job_id INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS jobs_open ON jobs (status, deadline);`);

  const insertSql = db.prepare(`INSERT INTO jobs (${FIELDS.join()}, file_ext, status, is_sample, manage_key, created_at)
    VALUES (${FIELDS.map(() => '?').join()}, ?, ?, ?, ?, ?)`);
  const insert = (v, { ext = null, status, sample = 0, key }) =>
    Number(insertSql.run(...FIELDS.map(f => v[f]), ext, status, sample, hash(key).toString('hex'), new Date().toISOString()).lastInsertRowid);
  if (fresh && seed) for (const s of samples()) insert(validate(s), { status: 'approved', sample: 1, key: crypto.randomUUID() });

  const getJob = id => db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  const view = ({ manage_key, ...job }) => job;
  const filePath = job => path.join(uploads, `${job.id}.${job.file_ext}`);
  const removeJob = job => { db.prepare('DELETE FROM jobs WHERE id = ?').run(job.id); if (job.file_ext) fs.rmSync(filePath(job), { force: true }); };

  // Official pages. A key stays in "seen" after its post is rejected or deleted, so it never comes back.
  const checks = sources.map(x => ({ name: x.name, url: x.page ?? x.url, checkedAt: null, error: null, added: 0 }));
  // The same post may already be here, added by hand or from another source. Same application site, deadline and post count,
  // preferring a matching title. One source never claims the same post twice.
  const host = url => { try { return new URL(url).host; } catch { return ''; } };
  const letters = title => title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  const findTwin = (v, prefix) => {
    if (!host(v.apply_url)) return null;
    const same = db.prepare("SELECT id, title, apply_url FROM jobs WHERE deadline = ? AND vacancies IS ? AND id NOT IN (SELECT job_id FROM seen WHERE key LIKE ?)")
      .all(v.deadline, v.vacancies, prefix + ':%').filter(j => host(j.apply_url) === host(v.apply_url));
    const names = v.title.split(/[()]/).map(letters).filter(Boolean);
    return (same.find(j => names.some(n => letters(j.title).includes(n))) ?? same[0])?.id ?? null;
  };
  let checking = null;
  const check = () => (checking ??= (async () => {
    for (const [i, source] of sources.entries()) {
      const state = checks[i];
      try {
        let bad = 0;
        // Lists run newest first. Adding from the end keeps that order on the site.
        for (const { key, ...job } of source.parse(await fetchPage(source.url)).toReversed()) {
          if (!job.deadline || job.deadline < todayBD()) continue;
          let v;
          try { v = validate(job); } catch (e) { bad++; console.error(source.name, key, e.fields); continue; }
          const known = db.prepare('SELECT job_id FROM seen WHERE key = ?').get(key);
          if (known) { // deadlines get extended and post counts corrected
            db.prepare('UPDATE jobs SET deadline = ?, vacancies = ? WHERE id = ?').run(v.deadline, v.vacancies, known.job_id);
            continue;
          }
          const jobId = findTwin(v, key.split(':')[0]);
          const id = jobId ?? insert(v, { status: 'approved', key: crypto.randomUUID() });
          db.prepare('INSERT INTO seen (key, job_id) VALUES (?, ?)').run(key, id);
          if (!jobId) state.added++;
        }
        state.error = bad ? bad + ' posts could not be read' : null;
      } catch (e) { state.error = e.message; console.error(source.name + ':', state.error); }
      state.checkedAt = new Date().toISOString();
    }
  })().finally(() => (checking = null)));

  const ip = req => (trustProxy && req.headers['x-forwarded-for']?.split(',').pop().trim()) || req.socket.remoteAddress;
  const hits = new Map();
  const limit = (bucket, max) => {
    const now = Date.now();
    const recent = (hits.get(bucket) ?? []).filter(t => now - t < 3600e3);
    if (recent.length >= max) throw new HttpError(429, 'rate_limited');
    recent.push(now); hits.set(bucket, recent);
    if (hits.size > 10000) hits.delete(hits.keys().next().value);
  };
  // A private site opens nothing, not even its icon, without the password (any user name) or the admin key.
  const allowed = req => {
    if (!locked) return true;
    const basic = /^Basic (.+)$/i.exec(req.headers.authorization ?? '');
    if (basic) {
      const text = Buffer.from(basic[1], 'base64').toString('utf8');
      if (same(text.slice(text.indexOf(':') + 1), sitePassword)) return true;
      limit('password:' + ip(req), 20);
    }
    return isAdmin(req);
  };
  const isAdmin = req => {
    const given = req.headers['x-admin-key'];
    if (!given) return false;
    if (same(given, adminKey)) return true;
    limit('admin:' + ip(req), 20);
    return false;
  };
  const isOwner = (req, job) => !!req.headers['x-manage-key'] && same(hash(req.headers['x-manage-key']).toString('hex'), job.manage_key);

  async function body(req) {
    const chunks = []; let size = 0;
    for await (const c of req) { if ((size += c.length) > MAX_BODY) throw new HttpError(413, 'too_large'); chunks.push(c); }
    try { const o = JSON.parse(Buffer.concat(chunks)); if (o && typeof o === 'object' && !Array.isArray(o)) return o; } catch {}
    throw new HttpError(400, 'bad_json');
  }

  function search(q) {
    const where = ["status = 'approved'", 'deadline >= ?'], args = [todayBD()];
    for (const word of (q.get('q') ?? '').normalize('NFC').trim().slice(0, 100).split(/\s+/).filter(Boolean)) {
      where.push("(title || ' ' || org || ' ' || district || ' ' || description || ' ' || coalesce(requirements, '')) LIKE ? ESCAPE '\\'");
      args.push('%' + word.replace(/[\\%_]/g, '\\$&') + '%');
    }
    for (const k of ['org_type', 'category', 'employment']) if (q.get(k)) { where.push(`${k} = ?`); args.push(q.get(k)); }
    const place = q.get('place') ?? '';
    // Nationwide circulars match every location.
    if (place.startsWith('div:') && Object.hasOwn(DIVISIONS, place.slice(4))) { where.push("(division = ? OR district = 'All Bangladesh')"); args.push(place.slice(4)); }
    else if (place) { where.push("(district = ? OR district = 'All Bangladesh')"); args.push(place); }
    if (q.get('fresher')) where.push('experience = 0');
    const salary = Number(q.get('salary'));
    if (salary > 0) { where.push('coalesce(salary_max, salary_min) >= ?'); args.push(salary); }
    if (q.has('ids')) {
      const ids = q.get('ids').split(',').map(Number).filter(Number.isInteger).slice(0, 200);
      where.splice(1, 1); args.shift(); // saved list keeps expired circulars
      where.push(`id IN (${ids.map(() => '?').join() || 'NULL'})`); args.push(...ids);
    }
    const order = q.get('sort') === 'deadline' ? 'deadline, id DESC' : q.get('sort') === 'salary' ? 'coalesce(salary_max, salary_min, 0) DESC, id DESC' : 'created_at DESC, id DESC';
    const size = q.has('ids') ? 200 : PAGE_SIZE;
    const page = Math.min(Math.max(1, Math.trunc(Number(q.get('page'))) || 1), 100000);
    const cond = where.join(' AND ');
    return {
      total: db.prepare(`SELECT count(*) n FROM jobs WHERE ${cond}`).get(...args).n, page, pageSize: size,
      jobs: db.prepare(`SELECT * FROM jobs WHERE ${cond} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...args, size, (page - 1) * size).map(view),
    };
  }

  // The model answers one person at a time. A short queue keeps a small computer from being swamped.
  let queue = Promise.resolve(), waiting = 0;
  const ask = (text, asked) => {
    if (waiting >= 4) throw new HttpError(503, 'busy');
    waiting++;
    const job = queue.then(() => ai.read(text, asked)).finally(() => waiting--);
    queue = job.catch(() => {});
    return job;
  };

  async function api(req, url) {
    const [, , resource, id, action] = url.pathname.split('/');
    const m = req.method;
    if (resource === 'jobs' && !id) {
      if (m === 'GET') return search(url.searchParams);
      if (m === 'POST') {
        const input = await body(req), v = validate(input), file = readFile(input.file);
        const admin = isAdmin(req);
        if (!admin) limit('post:' + ip(req), postLimit);
        const key = crypto.randomBytes(18).toString('base64url');
        const status = autoApprove || admin ? 'approved' : 'pending';
        const newId = insert(v, { ext: file?.ext, status, key });
        if (file) fs.writeFileSync(path.join(uploads, `${newId}.${file.ext}`), file.buf);
        return { id: newId, key, status };
      }
    }
    if (resource === 'jobs' && /^\d{1,12}$/.test(id ?? '')) {
      const job = getJob(Number(id));
      const trusted = job && (isOwner(req, job) || isAdmin(req));
      if (!job || (job.status !== 'approved' && !trusted)) throw new HttpError(404, 'not_found');
      if (m === 'GET' && action === 'file') {
        if (!job.file_ext) throw new HttpError(404, 'not_found');
        return { stream: filePath(job), type: FILE_TYPES[job.file_ext] };
      }
      if (m === 'GET' && !action) return { ...view(job), canEdit: !!trusted };
      if (!trusted) throw new HttpError(403, 'forbidden');
      if (m === 'PUT' && !action) {
        const input = await body(req), v = validate(input), file = readFile(input.file);
        // An employer's edit is reviewed again, so an approved post can't be swapped for a scam.
        const status = autoApprove || isAdmin(req) ? 'approved' : 'pending';
        db.prepare(`UPDATE jobs SET ${FIELDS.map(f => f + ' = ?').join()}, status = ?, file_ext = ? WHERE id = ?`)
          .run(...FIELDS.map(f => v[f]), status, file?.ext ?? job.file_ext, job.id);
        if (file) { if (job.file_ext) fs.rmSync(filePath(job), { force: true }); fs.writeFileSync(path.join(uploads, `${job.id}.${file.ext}`), file.buf); }
        return { id: job.id, status };
      }
      if (m === 'DELETE' && !action) { removeJob(job); return { ok: true }; }
    }
    if (resource === 'open' && m === 'GET') {
      return { jobs: db.prepare("SELECT * FROM jobs WHERE status = 'approved' AND deadline >= ?").all(todayBD()).map(view).map(({ description, how_to_apply, ...j }) => j) };
    }
    if (resource === 'assistant') {
      if (m === 'GET') return { ready: !!ai && await ai.ready(), ...ai?.about };
      if (m === 'POST') {
        limit('ai:' + ip(req), 40);
        const b = await body(req);
        if (typeof b.text !== 'string' || !b.text.trim()) throw new HttpError(400, 'invalid');
        if (!ai || !await ai.ready()) throw new HttpError(503, 'no_model');
        // Bangla uses far more of the model's reading space than English does.
        const bangla = (b.text.match(/[\u0980-\u09ff]/g) ?? []).length > b.text.length / 4;
        try { return await ask(b.text.slice(0, bangla ? 2000 : 6000), typeof b.asked === 'string' ? b.asked.slice(0, 60) : null); }
        catch (e) { if (e instanceof HttpError) throw e; console.error('Assistant:', e.message); throw new HttpError(502, 'model_failed'); } // never log what people write
      }
    }
    if (resource === 'admin') {
      if (!isAdmin(req)) throw new HttpError(403, 'forbidden');
      if (m === 'GET' && id === 'jobs') return {
        jobs: db.prepare("SELECT * FROM jobs ORDER BY status = 'pending' DESC, id DESC LIMIT 500").all().map(view), checks,
      };
      if (m === 'POST' && id === 'status') {
        const b = await body(req);
        if (!['approved', 'rejected'].includes(b.status) || !Number.isInteger(b.id)) throw new HttpError(400, 'invalid');
        if (!db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(b.status, b.id).changes) throw new HttpError(404, 'not_found');
        return { ok: true };
      }
      if (m === 'POST' && id === 'check') { await check(); return { checks }; }
      if (m === 'DELETE' && id === 'samples') return { removed: Number(db.prepare('DELETE FROM jobs WHERE is_sample = 1').run().changes) };
    }
    throw new HttpError(404, 'not_found');
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'");
    const json = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
    try {
      if (locked) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      if (!allowed(req)) {
        res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Private site", charset="UTF-8"', 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end('This site is private.');
      }
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        const out = await api(req, url);
        if (!out.stream) return json(200, out);
        res.writeHead(200, { 'Content-Type': out.type, 'Cache-Control': 'no-store' });
        return fs.createReadStream(out.stream).on('error', () => res.destroy()).pipe(res);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'method');
      const asset = fs.readdirSync(PUBLIC).find(f => '/' + f === url.pathname) ?? 'index.html';
      res.writeHead(200, { 'Content-Type': MIME[path.extname(asset)], 'Cache-Control': 'no-cache' });
      res.end(fs.readFileSync(path.join(PUBLIC, asset)));
    } catch (e) {
      if (res.headersSent) return res.destroy();
      if (!(e instanceof HttpError)) console.error(e);
      json(e.status ?? 500, { error: e.status ? e.message : 'server', fields: e.fields });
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
