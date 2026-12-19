// Copies every job and uploaded file from this computer to the online site: node cloud/move.js https://your-site.workers.dev
// Safe to run again after a break: jobs only go into an empty site, and files already there are kept.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const site = process.argv[2]?.replace(/\/+$/, '');
const local = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(site);
if (!local && !/^https:\/\/[\w.-]+$/.test(site ?? '')) { console.error('Usage: node cloud/move.js https://your-site.workers.dev'); process.exit(1); }
const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const { ADMIN_KEY } = JSON.parse(fs.readFileSync(process.env.SECRETS_FILE ?? path.join(data, 'cloud-secrets.json'), 'utf8'));
const send = async (route, body) => {
  const r = await fetch(`${site}/api/admin/${route}`, { method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': ADMIN_KEY }, body: JSON.stringify(body) });
  return { status: r.status, text: await r.text() };
};

const db = new DatabaseSync(path.join(data, 'jobs.db'), { readOnly: true });
const jobs = db.prepare('SELECT * FROM jobs').all(), seen = db.prepare('SELECT * FROM seen').all();
const moved = await send('restore', { jobs, seen });
if (moved.status === 200) console.log('Moved', moved.text);
else if (moved.status === 409) console.log('The site already has jobs, so only missing files will be sent.');
else { console.error('Stopped:', moved.status, moved.text.slice(0, 200)); process.exit(1); }

let added = 0, kept = 0, failed = 0;
for (const j of jobs.filter(j => j.file_ext)) {
  const file = path.join(data, 'uploads', `${j.id}.${j.file_ext}`);
  const r = fs.existsSync(file) ? await send('restore-file', { id: j.id, data: fs.readFileSync(file).toString('base64') }) : { status: 0, text: 'not on this computer' };
  if (r.status !== 200) { failed++; console.error('File', j.id, r.status, r.text.slice(0, 200)); }
  else if (JSON.parse(r.text).added) added++; else kept++;
}
console.log('Files:', { added, kept, failed });
if (failed) process.exitCode = 1;
