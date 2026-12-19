// The site itself: every rule and route, with nothing tied to one computer.
// server.js runs it on a PC or server. cloud/worker.js runs it on Cloudflare.
import crypto from 'node:crypto';
import { DISTRICTS, DIVISIONS, DIVISION_OF, ORG_TYPES, CATEGORIES, EMPLOYMENT, EDUCATION, todayBD } from './public/data.js';
import { samples } from './samples.js';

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

// db:     prepare(sql) -> { get, all, run }, and exec(sql)
// files:  put(id, ext, bytes), get(id, ext) -> body or null, remove(id, ext)
// asset:  async name -> body of a file in public/, or null
// atomic: runs a function so that all of its database changes are kept, or none
export function createCore({ db, files, asset, atomic, adminKey, sitePassword = null, locked = true, ai = null, seed = false, autoApprove = false, postLimit = 10, sources = [], fetchPage = readPage }) {
  if (!adminKey || (locked && !sitePassword)) throw new Error('The admin key or site password is missing');
  const fresh = !db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'jobs'").get();
  db.exec(`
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
    CREATE TABLE IF NOT EXISTS checks (name TEXT PRIMARY KEY, checked_at TEXT, error TEXT, added INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS jobs_open ON jobs (status, deadline);`);

  const insertSql = db.prepare(`INSERT INTO jobs (${FIELDS.join()}, file_ext, status, is_sample, manage_key, created_at)
    VALUES (${FIELDS.map(() => '?').join()}, ?, ?, ?, ?, ?)`);
  const insert = (v, { ext = null, status, sample = 0, key }) =>
    Number(insertSql.run(...FIELDS.map(f => v[f]), ext, status, sample, hash(key).toString('hex'), new Date().toISOString()).lastInsertRowid);
  if (fresh && seed) for (const s of samples()) insert(validate(s), { status: 'approved', sample: 1, key: crypto.randomUUID() });

  const getJob = id => db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  const view = ({ manage_key, ...job }) => job;
  const removeJob = job => { db.prepare('DELETE FROM jobs WHERE id = ?').run(job.id); if (job.file_ext) files.remove(job.id, job.file_ext); };

  // Official pages. A key stays in "seen" after its post is rejected or deleted, so it never comes back.
  const checks = sources.map(x => {
    const last = db.prepare('SELECT * FROM checks WHERE name = ?').get(x.name);
    return { name: x.name, url: x.page ?? x.url, checkedAt: last?.checked_at ?? null, error: last?.error ?? null, added: last?.added ?? 0 };
  });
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
            // Only real changes are written: free hosts count every write.
            db.prepare('UPDATE jobs SET deadline = ?, vacancies = ? WHERE id = ? AND (deadline IS NOT ? OR vacancies IS NOT ?)').run(v.deadline, v.vacancies, known.job_id, v.deadline, v.vacancies);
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
      db.prepare('INSERT OR REPLACE INTO checks (name, checked_at, error, added) VALUES (?, ?, ?, ?)').run(state.name, state.checkedAt, state.error, state.added);
    }
  })().finally(() => (checking = null)));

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
    const basic = /^Basic (.+)$/i.exec(req.headers.get('authorization') ?? '');
    if (basic) {
      const text = Buffer.from(basic[1], 'base64').toString('utf8');
      if (same(text.slice(text.indexOf(':') + 1), sitePassword)) return true;
      limit('password:' + req.ip, 20);
    }
    return isAdmin(req);
  };
  const isAdmin = req => {
    const given = req.headers.get('x-admin-key');
    if (!given) return false;
    if (same(given, adminKey)) return true;
    limit('admin:' + req.ip, 20);
    return false;
  };
  const isOwner = (req, job) => !!req.headers.get('x-manage-key') && same(hash(req.headers.get('x-manage-key')).toString('hex'), job.manage_key);

  async function body(req) {
    const chunks = []; let size = 0;
    for await (const c of req.body ?? []) { if ((size += c.length) > MAX_BODY) throw new HttpError(413, 'too_large'); chunks.push(c); }
    try { const o = JSON.parse(Buffer.concat(chunks)); if (o && typeof o === 'object' && !Array.isArray(o)) return o; } catch {}
    throw new HttpError(400, 'bad_json');
  }

  function search(q) {
    const where = ["status = 'approved'", 'deadline >= ?'], args = [todayBD()];
    for (const word of (q.get('q') ?? '').normalize('NFC').trim().slice(0, 100).split(/\s+/).filter(Boolean)) {
      where.push("instr(lower(title || ' ' || org || ' ' || district || ' ' || description || ' ' || coalesce(requirements, '')), lower(?)) > 0");
      args.push(word);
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
      where.push('id IN (SELECT value FROM json_each(?))'); args.push(JSON.stringify(ids));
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
        if (!admin) limit('post:' + req.ip, postLimit);
        const key = crypto.randomBytes(18).toString('base64url');
        const status = autoApprove || admin ? 'approved' : 'pending';
        const newId = insert(v, { ext: file?.ext, status, key });
        if (file) files.put(newId, file.ext, file.buf);
        return { id: newId, key, status };
      }
    }
    if (resource === 'jobs' && /^\d{1,12}$/.test(id ?? '')) {
      const job = getJob(Number(id));
      const trusted = job && (isOwner(req, job) || isAdmin(req));
      if (!job || (job.status !== 'approved' && !trusted)) throw new HttpError(404, 'not_found');
      if (m === 'GET' && action === 'file') {
        if (!job.file_ext) throw new HttpError(404, 'not_found');
        const stream = files.get(job.id, job.file_ext);
        if (!stream) throw new HttpError(404, 'not_found');
        return { stream, type: FILE_TYPES[job.file_ext] };
      }
      if (m === 'GET' && !action) return { ...view(job), canEdit: !!trusted };
      if (!trusted) throw new HttpError(403, 'forbidden');
      if (m === 'PUT' && !action) {
        const input = await body(req), v = validate(input), file = readFile(input.file);
        // An employer's edit is reviewed again, so an approved post can't be swapped for a scam.
        const status = autoApprove || isAdmin(req) ? 'approved' : 'pending';
        db.prepare(`UPDATE jobs SET ${FIELDS.map(f => f + ' = ?').join()}, status = ?, file_ext = ? WHERE id = ?`)
          .run(...FIELDS.map(f => v[f]), status, file?.ext ?? job.file_ext, job.id);
        if (file) { if (job.file_ext) files.remove(job.id, job.file_ext); files.put(job.id, file.ext, file.buf); }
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
        limit('ai:' + req.ip, 40);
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
        jobs: db.prepare("SELECT * FROM jobs ORDER BY status = 'pending' DESC, id DESC LIMIT 2000").all().map(view), checks,
      };
      if (m === 'POST' && id === 'status') {
        const b = await body(req);
        if (!['approved', 'rejected'].includes(b.status) || !Number.isInteger(b.id)) throw new HttpError(400, 'invalid');
        if (!db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(b.status, b.id).changes) throw new HttpError(404, 'not_found');
        return { ok: true };
      }
      if (m === 'POST' && id === 'check') { await check(); return { checks }; }
      // Moving an existing site here (cloud/move.js). Jobs only go into an empty site, so nothing here is ever overwritten.
      if (m === 'POST' && id === 'restore') {
        const b = await body(req);
        if (!Array.isArray(b.jobs) || !Array.isArray(b.seen) || !b.jobs.length) throw new HttpError(400, 'invalid');
        if (db.prepare('SELECT 1 FROM jobs LIMIT 1').get()) throw new HttpError(409, 'not_empty');
        const cols = ['id', ...FIELDS, 'file_ext', 'status', 'is_sample', 'manage_key', 'created_at'];
        atomic(() => {
          const add = db.prepare(`INSERT INTO jobs (${cols.join()}) VALUES (${cols.map(() => '?').join()})`), addSeen = db.prepare('INSERT INTO seen (key, job_id) VALUES (?, ?)');
          for (const j of b.jobs) add.run(...cols.map(c => j[c] ?? null));
          for (const x of b.seen) addSeen.run(x.key, x.job_id);
        });
        return { jobs: b.jobs.length, seen: b.seen.length };
      }
      if (m === 'POST' && id === 'restore-file') {
        const b = await body(req), file = readFile(b), job = Number.isInteger(b.id) && getJob(b.id);
        if (!job || !file || job.file_ext !== file.ext) throw new HttpError(404, 'not_found');
        if (files.get(job.id, job.file_ext)) return { kept: true };
        files.put(job.id, file.ext, file.buf);
        return { added: true };
      }
      if (m === 'DELETE' && id === 'samples') return { removed: Number(db.prepare('DELETE FROM jobs WHERE is_sample = 1').run().changes) };
    }
    throw new HttpError(404, 'not_found');
  }

  // req is a standard Request with the visitor's address added as req.ip. Returns a standard Response.
  async function handle(req) {
    const headers = {
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'",
      ...(locked && { 'X-Robots-Tag': 'noindex, nofollow' }),
    };
    const send = (status, body, type, cache, more) => new Response(body, { status, headers: { ...headers, 'Content-Type': type, 'Cache-Control': cache, ...more } });
    const json = (status, data) => send(status, JSON.stringify(data), 'application/json; charset=utf-8', 'no-store');
    try {
      if (!allowed(req)) return send(401, 'This site is private.', 'text/plain; charset=utf-8', 'no-store', { 'WWW-Authenticate': 'Basic realm="Private site", charset="UTF-8"' });
      const url = new URL(req.url);
      if (url.pathname.startsWith('/api/')) {
        const out = await api(req, url);
        return out.stream ? send(200, out.stream, out.type, 'no-store') : json(200, out);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'method');
      let name = /^\/([\w-]+\.\w+)$/.exec(url.pathname)?.[1];
      let content = name && MIME[name.slice(name.lastIndexOf('.'))] ? await asset(name) : null;
      if (!content) content = await asset(name = 'index.html');
      return send(200, content, MIME[name.slice(name.lastIndexOf('.'))], 'no-cache');
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      return json(e.status ?? 500, { error: e.status ? e.message : 'server', fields: e.fields });
    }
  }
  return { handle, check };
}
