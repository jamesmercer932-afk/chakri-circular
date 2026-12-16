// Adds a file of circulars to the running site: node import.js circulars/2026-12.js
// Safe to run again: posts already on the site and closed posts are skipped.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { todayBD } from './public/data.js';

const source = process.argv[2];
if (!source) { console.error('Usage: node import.js circulars/2026-12.js'); process.exit(1); }
const site = `http://127.0.0.1:${process.env.PORT || 3000}`;
const headers = { 'Content-Type': 'application/json', 'X-Admin-Key': fs.readFileSync(new URL('./data/admin-key.txt', import.meta.url), 'utf8').trim() };
const { default: circulars } = await import(pathToFileURL(path.resolve(source)));
const id = j => [j.org, j.circular_no, j.title].join('|').normalize('NFC');

const res = await fetch(site + '/api/admin/jobs', { headers });
if (!res.ok) throw new Error(`Could not read the site: ${res.status}`);
const have = new Set((await res.json()).jobs.map(id));
let added = 0, skipped = 0, failed = 0;
for (const { file, ...job } of circulars.toReversed()) { // the site lists newest first, so the top of the file ends up on top
  if (have.has(id(job)) || job.deadline < todayBD()) { skipped++; continue; }
  if (file) job.file = { data: fs.readFileSync(path.join(path.dirname(source), file)).toString('base64') };
  const r = await fetch(site + '/api/jobs', { method: 'POST', headers, body: JSON.stringify(job) });
  if (r.ok) added++; else { failed++; console.error('Failed:', job.title, await r.text()); }
}
console.log({ added, skipped, failed });
if (failed) process.exitCode = 1;
