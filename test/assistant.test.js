import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { understand, judge, matchJobs } from '../public/match.js';
import { combine, isMoneyDemand } from '../public/assistant.js';
import { readCV } from '../public/cv.js';
import { createApp } from '../server.js';
import { createAI } from '../ai.js';

const day = '2026-12-16', got = (s, ...keys) => { const p = understand(s, day); return keys.map(k => p[k]); };

test('details are read from English and Bangla text', () => {
  assert.deepEqual(got('I’m 25, BSc in CSE, 2 years of experience, from Jessore', 'education', 'subject', 'age', 'experience', 'district'), ['bachelor', 'cse', 25, 2, 'Jashore']);
  assert.deepEqual(got('আমি অনার্স পাশ করেছি বাংলায়, বয়স ২৫, বাড়ি নড়াইল, কোনো অভিজ্ঞতা নেই', 'education', 'subject', 'age', 'experience', 'district'), ['bachelor', 'bangla', 25, 0, 'Narail']);
  assert.deepEqual(got('mba in finance', 'education', 'subject'), ['master', 'business']);
  assert.deepEqual(got('hsc pass 19 years old fresher', 'education', 'age', 'experience'), ['hsc', 19, 0]);
  assert.deepEqual(got('জন্ম তারিখ: ০৫ জুন ২০০১, এসএসসি পাস', 'education', 'age'), ['ssc', 25]);
  assert.deepEqual(got('Date of Birth: 17/12/2000', 'age'), [25]);
  assert.deepEqual(got('I graduated from Dhaka College with BA', 'education', 'district'), ['bachelor', null]);
  assert.deepEqual(got('It was useful. I ma good at MS Word.', 'education', 'subject'), [null, null]);
});
test('an unfinished degree is not counted', () => {
  assert.deepEqual(got('Education\nBSc in EEE, 3rd year\nHSC, 2022\nSSC, 2020', 'education', 'studying'), ['hsc', true]);
});
test('work history dates are added up without counting overlaps twice', () => {
  assert.deepEqual(got('Work Experience\nA: Jan 2020 - Dec 2022\nB: Jun 2021 - Dec 2022\nEducation\nBSc 2012 - 2019', 'experience'), [2]);
  assert.deepEqual(got('Work Experience\nA: Jan 2020 to present\nEducation\nBSc', 'experience'), [6]);
});
test('the model only fills gaps and never overrides exact wording', () => {
  const ai = { education: 'bachelor', subject: 'law', birth_date: '1990-01-01', age: null, experience: 0, district: 'Comilla', driving: true, shorthand: null };
  const p = combine(understand('MBA in Finance', day), ai, day);
  assert.deepEqual([p.education, p.subject, p.age, p.experience, p.district, p.driving], ['master', 'business', 36, null, 'Cumilla', true]);
  assert.equal(combine(understand('3rd year BSc student', day), ai, day).education, null);
});

const base = { title: 'Officer', org: 'X', org_type: 'govt', education: 'bachelor', age_max: 32, experience: 0, requirements: '', deadline: '2099-01-01' };
const me = { education: 'bachelor', subject: 'cse', age: 25, experience: 0, district: 'Dhaka', driving: false, shorthand: false };
test('jobs are sorted by whether the person can apply', () => {
  const level = (job, p) => judge({ ...base, ...job }, { ...me, ...p }).level;
  assert.equal(level({}), 'yes');
  assert.equal(level({}, { age: 32 }), 'yes');
  assert.equal(level({}, { age: 33 }), 'no');
  assert.equal(level({}, { age: null }), 'likely');
  assert.equal(level({ education: 'master' }), 'no');
  assert.equal(level({ experience: 3 }), 'no');
  assert.equal(level({ experience: 3 }, { experience: 3 }), 'yes');
  assert.equal(level({ requirements: 'Bachelor’s degree in Civil Engineering.' }), 'no');
  assert.equal(level({ requirements: 'Bachelor’s degree in any subject.' }), 'yes');
  assert.equal(level({ education: 'see', age_max: null, title: 'Office Sohayok' }), 'likely');
  assert.equal(level({ education: 'see', age_max: null, title: 'Office Sohayok' }, { education: 'class8' }), 'no');
  assert.equal(level({ education: 'see', age_max: null, title: 'Something new' }), 'check');
  assert.equal(level({ education: 'see', age_max: null, title: 'Driver' }), 'no');
  assert.equal(level({ education: 'see', age_max: null, title: 'Driver' }, { driving: true }), 'likely');
  assert.equal(level({ education: 'see', age_max: null, title: 'Cashier', org: 'Narail Distric (DCNARAIL)' }), 'check');
  const r = matchJobs([base, { ...base, education: 'master' }], me);
  assert.deepEqual([r.yes.length, r.no.length], [1, 1]);
});

const file = (name, data) => new File([data], name);
test('text is read from PDF and Word files, and unreadable files are named', async () => {
  const z = zlib.deflateSync(Buffer.from('BT /F1 12 Tf 50 700 Td [(BSc in C) 20 (SE, Example University)] TJ 0 -20 Td (Date of Birth: 12 March 1998) Tj ET'));
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/Contents 4 0 R/Resources<</Font<</F1<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>>>>>>>endobj\n4 0 obj<</Filter/FlateDecode/Length ' + z.length + '>>stream\n'), z, Buffer.from('\nendstream endobj\n%%EOF')]);
  assert.match(await readCV(file('cv.pdf', pdf)), /^BSc in CSE, Example University\nDate of Birth: 12 March 1998$/);
  const xml = zlib.deflateRawSync(Buffer.from('<w:p><w:r><w:t>Diploma in Civil &amp; Survey work at Example Institute</w:t></w:r></w:p><w:p><w:t>Second line here</w:t></w:p>')), n = Buffer.from('word/document.xml');
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50); local.writeUInt16LE(8, 8); local.writeUInt32LE(xml.length, 18); local.writeUInt16LE(n.length, 26);
  const dir = Buffer.alloc(46); dir.writeUInt32LE(0x02014b50); dir.writeUInt16LE(8, 10); dir.writeUInt32LE(xml.length, 20); dir.writeUInt16LE(n.length, 28);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 10); end.writeUInt32LE(30 + n.length + xml.length, 16);
  assert.match(await readCV(file('cv.docx', Buffer.concat([local, n, xml, dir, n, end]))), /^Diploma in Civil & Survey work at Example Institute\nSecond line here$/);
  await assert.rejects(readCV(file('a.png', Buffer.from('\x89PNG1234', 'latin1'))), /cv_scan/);
  await assert.rejects(readCV(file('a.doc', Buffer.from('\xd0\xcf\x11\xe0', 'latin1'))), /cv_type/);
  await assert.rejects(readCV(file('a.pdf', pdf.subarray(0, 120))), /cv_scan/);
});

test('the server passes text to the model, keeps only known values, and works without one', async t => {
  let content = JSON.stringify({ education: 'wizard', subject: 'law', birth_date: 'soon', age: 400, experience_years: 2.5, home_district: 'Bogra', driving_licence: 'yes', shorthand: false, question: 'fee' });
  const model = http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(q.url.endsWith('/models') ? { data: [{ id: 'm' }] } : { choices: [{ message: { content } }] })); });
  await new Promise(r => model.listen(0, '127.0.0.1', r));
  const start = async ai => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-')), { server } = createApp({ dataDir, seed: false, ai });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    t.after(async () => { server.closeAllConnections(); await new Promise(r => server.close(r)); fs.rmSync(dataDir, { recursive: true, force: true }); });
    return 'http://127.0.0.1:' + server.address().port + '/api/assistant';
  };
  t.after(() => { model.closeAllConnections(); model.close(); });
  const url = await start(createAI({ url: `http://127.0.0.1:${model.address().port}/v1`, model: 'm' })), post = (u, b) => fetch(u, { method: 'POST', body: JSON.stringify(b) });
  assert.deepEqual(await (await fetch(url)).json(), { ready: true, model: 'm', local: true, host: '127.0.0.1' });
  assert.deepEqual(await (await post(url, { text: 'hello' })).json(), { education: null, subject: 'law', birth_date: null, age: null, experience: 2, district: 'Bogra', driving: null, shorthand: false, question: 'fee' });
  assert.equal((await post(url, {})).status, 400);
  content = 'not json';
  assert.equal((await post(url, { text: 'hello' })).status, 502);
  const off = await start(null);
  assert.equal((await (await fetch(off)).json()).ready, false);
  assert.equal((await post(off, { text: 'hello' })).status, 503);
});

test('demands for money are always recognised', () => {
  for (const s of ['একজন চাকরির জন্য ৫০০০০ টাকা চাইছে, দেব?', 'Someone wants 50,000 taka for the job', 'he is asking me for money', 'should I pay 20000 to get the job?', 'ঘুষ ছাড়া চাকরি হয়?']) assert.ok(isMoneyDemand(s), s);
  for (const s of ['আবেদন ফি কত টাকা?', 'I want a bank job', 'what does the job pay?']) assert.ok(!isMoneyDemand(s), s);
});
