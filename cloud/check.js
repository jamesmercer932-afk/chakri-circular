// Checks the online site: node cloud/check.js https://your-site.workers.dev
// It only reads. Everything must be shut without the password, and work with it.
import fs from 'node:fs';

const site = process.argv[2]?.replace(/\/+$/, '');
if (!/^https?:\/\/[\w.:-]+$/.test(site ?? '')) { console.error('Usage: node cloud/check.js https://your-site.workers.dev'); process.exit(1); }
const { SITE_PASSWORD, ADMIN_KEY } = JSON.parse(fs.readFileSync(process.env.SECRETS_FILE ?? new URL('../data/cloud-secrets.json', import.meta.url), 'utf8'));
const login = { Authorization: 'Basic ' + Buffer.from('me:' + SITE_PASSWORD).toString('base64') };
let bad = 0;
const expect = (what, got, want) => { const ok = got === want; if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', what, ok ? '' : `got ${got}, expected ${want}`); };
const get = (p, headers) => fetch(site + p, { headers, redirect: 'manual' });

const names = fs.readdirSync(new URL('../public/', import.meta.url));
for (const p of ['/', '/admin', '/assistant', '/job/1', '/nothing', ...names.map(n => '/' + n), '/api/jobs', '/api/open', '/api/jobs/1', '/api/jobs/1/file', '/api/assistant', '/api/admin/jobs']) {
  const r = await get(p);
  expect('shut without password: ' + p, r.status + ' ' + await r.text(), '401 This site is private.');
}
expect('shut with a wrong password', (await get('/', { Authorization: 'Basic ' + btoa('me:wrong') })).status, 401);
for (const n of names) {
  const r = await get('/' + n, login);
  expect('same file with password: ' + n, r.status === 200 && Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync(new URL('../public/' + n, import.meta.url))), true);
}
expect('home page', (await get('/', login)).status, 200);
expect('admin list needs the admin key', (await get('/api/admin/jobs', login)).status, 403);
const admin = await (await get('/api/admin/jobs', { 'X-Admin-Key': ADMIN_KEY })).json();
const list = await (await get('/api/jobs', login)).json();
console.log(`Open jobs: ${list.total}. All jobs: ${admin.jobs.length}.`);
for (const c of admin.checks) console.log(`Checked ${c.name}: ${c.checkedAt ?? 'not yet'}${c.error ? ' - ' + c.error : ''}, ${c.added} added`);
if (bad) { console.error(bad + ' checks failed'); process.exitCode = 1; }
