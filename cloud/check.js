// Checks the online site: node cloud/check.js https://your-site.workers.dev
// It only reads. Pages must open for anyone, and moderation must need the admin key.
import fs from 'node:fs';

const site = process.argv[2]?.replace(/\/+$/, '');
if (!/^https?:\/\/[\w.:-]+$/.test(site ?? '')) { console.error('Usage: node cloud/check.js https://your-site.workers.dev'); process.exit(1); }
const { ADMIN_KEY } = JSON.parse(fs.readFileSync(process.env.SECRETS_FILE ?? new URL('../data/cloud-secrets.json', import.meta.url), 'utf8'));
let bad = 0;
const expect = (what, got, want) => { const ok = got === want; if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', what, ok ? '' : `got ${got}, expected ${want}`); };
const get = (p, headers) => fetch(site + p, { headers, redirect: 'manual' });

const names = fs.readdirSync(new URL('../public/', import.meta.url));
for (const n of names) {
  const r = await get('/' + n);
  expect('same file: ' + n, r.status === 200 && Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync(new URL('../public/' + n, import.meta.url))), true);
}
for (const p of ['/', '/admin', '/assistant', '/api/jobs', '/api/open', '/api/assistant']) expect('opens: ' + p, (await get(p)).status, 200);
expect('admin list without key', (await get('/api/admin/jobs')).status, 403);
expect('admin list with wrong key', (await get('/api/admin/jobs', { 'X-Admin-Key': 'wrong' })).status, 403);
const admin = await (await get('/api/admin/jobs', { 'X-Admin-Key': ADMIN_KEY })).json();
const list = await (await get('/api/jobs')).json();
console.log(`Open jobs: ${list.total}. All jobs: ${admin.jobs.length}.`);
for (const c of admin.checks) console.log(`Checked ${c.name}: ${c.checkedAt ?? 'not yet'}${c.error ? ' - ' + c.error : ''}, ${c.added} added`);
if (bad) { console.error(bad + ' checks failed'); process.exitCode = 1; }
