import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { bwdb, teletalk } from '../sources.js';
import { todayBD } from '../public/data.js';

async function start(t, opts) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-'));
  const { server, adminKey } = createApp({ dataDir, ...opts });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(async () => { server.closeAllConnections(); await new Promise(r => server.close(r)); fs.rmSync(dataDir, { recursive: true, force: true }); });
  const call = async (method, url, { body, headers } = {}) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method, headers, body: body && JSON.stringify(body) });
    const type = r.headers.get('content-type');
    return { status: r.status, type, data: type.includes('json') ? await r.json() : await r.text() };
  };
  return { call, admin: { 'x-admin-key': adminKey } };
}
const good = { title: 'Lab Technician', org: 'Test Clinic', org_type: 'private', category: 'health', district: 'Bogura', employment: 'full', education: 'diploma', description: 'Run blood tests', deadline: todayBD(), apply_email: 'hr@example.com', salary_min: '20000', salary_max: '25000' };

test('a circular is hidden until approved, and hidden again after an employer edit', async t => {
  const { call, admin } = await start(t, { seed: false });
  const { data: made } = await call('POST', '/api/jobs', { body: good });
  const url = '/api/jobs/' + made.id, owner = { 'x-manage-key': made.key };
  assert.equal(made.status, 'pending');
  assert.equal((await call('GET', url)).status, 404);
  assert.equal((await call('GET', '/api/jobs')).data.total, 0);
  assert.equal((await call('GET', '/api/jobs?ids=' + made.id)).data.total, 0);
  assert.equal((await call('GET', url, { headers: owner })).data.canEdit, true);
  assert.equal((await call('POST', '/api/admin/status', { headers: admin, body: { id: made.id, status: 'approved' } })).status, 200);
  const pub = await call('GET', url);
  assert.equal(pub.data.title, good.title);
  assert.ok(!('manage_key' in pub.data));
  assert.equal((await call('PUT', url, { body: good })).status, 403);
  assert.equal((await call('PUT', url, { headers: owner, body: { ...good, title: 'Changed' } })).data.status, 'pending');
  assert.equal((await call('GET', url)).status, 404);
  assert.equal((await call('DELETE', url, { headers: owner })).status, 200);
});

test('admin routes refuse a missing or wrong key', async t => {
  const { call } = await start(t);
  assert.equal((await call('GET', '/api/admin/jobs')).status, 403);
  assert.equal((await call('DELETE', '/api/admin/samples', { headers: { 'x-admin-key': 'nope' } })).status, 403);
});

test('bad input is reported field by field', async t => {
  const { call } = await start(t, { seed: false });
  const r = await call('POST', '/api/jobs', { body: { ...good, title: ' ', district: 'constructor', deadline: '2020-01-01', salary_max: '10', apply_url: 'javascript:alert(1)' } });
  assert.equal(r.status, 400);
  assert.deepEqual(r.data.fields, { title: 'required', district: 'required', salary_max: 'salary_order', apply_url: 'bad_url', deadline: 'past_date' });
  assert.equal((await call('POST', '/api/jobs', { body: { ...good, deadline: '2099-02-31' } })).data.fields.deadline, 'required');
});

test('search filters combine', async t => {
  const { call } = await start(t);
  const titles = async q => (await call('GET', '/api/jobs?' + new URLSearchParams(q))).data.jobs.map(j => j.title);
  assert.equal((await titles({})).length, 12);
  assert.deepEqual(await titles({ q: 'web javascript' }), ['Junior Web Developer']);
  assert.deepEqual(await titles({ q: 'গণিত' }), ['সহকারী শিক্ষক (গণিত)']);
  assert.deepEqual(await titles({ q: '%' }), []);
  for (const form of ['\u09AF\u09BC', '\u09DF']) assert.deepEqual(await titles({ q: 'বিদ্যাল' + form }), ['সহকারী শিক্ষক (গণিত)']);
  assert.equal((await titles({ org_type: 'govt' })).length, 2);
  assert.deepEqual((await titles({ place: 'Sylhet' })).sort(), ['Staff Nurse', 'Trainee Assistant Officer (Cash)']);
  assert.equal((await titles({ place: 'div:Chattogram' })).length, 4);
  assert.equal((await titles({ sort: 'deadline' }))[0], 'Staff Nurse');
  assert.equal((await titles({ ids: '1,3' })).length, 2);
});

test('uploads are checked by content and stay private until approved', async t => {
  const { call, admin } = await start(t, { seed: false });
  const file = s => ({ data: Buffer.from(s).toString('base64') });
  assert.equal((await call('POST', '/api/jobs', { body: { ...good, file: file('<script>') } })).data.fields.file, 'bad_file');
  const { data } = await call('POST', '/api/jobs', { body: { ...good, file: file('%PDF-1.4 x') } });
  const url = `/api/jobs/${data.id}/file`;
  assert.equal((await call('GET', url)).status, 404);
  await call('POST', '/api/admin/status', { headers: admin, body: { id: data.id, status: 'approved' } });
  assert.equal((await call('GET', url)).type, 'application/pdf');
});

test('posting is rate limited', async t => {
  const { call, admin } = await start(t, { seed: false, postLimit: 2 });
  const codes = [];
  for (let i = 0; i < 3; i++) codes.push((await call('POST', '/api/jobs', { body: good })).status);
  assert.deepEqual(codes, [200, 200, 429]);
  const byAdmin = await call('POST', '/api/jobs', { body: good, headers: admin });
  assert.equal(byAdmin.data.status, 'approved');
});

const card = (id, title, date, posts) => `<a href="https://jobs.bwdb.gov.bd/job-details?id=${id}&amp;job_circular_no=9"><h3><b>${title}</b></h3><h6><b>আবেদন ফী:</b> 50</h6><h6><b>ন্যূনতম যোগ্যতা:</b> মাধ্যমিক স্কুল সার্টিফিকেট</h6><h6><b> আবেদন দাখিলের শেষ তারিখ:</b> ${date}</h6><h6><b> নিয়োগযোগ্য আসন:</b> ${posts}</h6></a>`;
test('a watched page adds each new post once, follows deadline changes and never revives a deleted post', async t => {
  let page = '<b>Open Jobs</b>' + card(1, 'অফিস সহায়ক', '04-Jan-2099', 5);
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-'));
  const { server, adminKey, check } = createApp({ dataDir, seed: false, sources: [bwdb], fetchPage: async () => page });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(async () => { server.closeAllConnections(); await new Promise(r => server.close(r)); fs.rmSync(dataDir, { recursive: true, force: true }); });
  const base = 'http://127.0.0.1:' + server.address().port, headers = { 'x-admin-key': adminKey };
  const list = async () => (await (await fetch(base + '/api/jobs')).json()).jobs;
  await check(); await check();
  let jobs = await list();
  assert.equal(jobs.length, 1);
  assert.deepEqual([jobs[0].education, jobs[0].vacancies, jobs[0].deadline], ['ssc', 5, '2099-01-04']);
  page = '<b>Open Jobs</b>' + card(1, 'অফিস সহায়ক', '20-Jan-2099', 5) + card(2, 'হিসাব করণিক', '20-Jan-2099', 7).replaceAll('\u09AF\u09BC', '\u09DF');
  await check();
  jobs = await list();
  assert.deepEqual(jobs.map(j => j.deadline), ['2099-01-20', '2099-01-20']);
  await fetch(base + '/api/jobs/' + jobs[0].id, { method: 'DELETE', headers });
  await check();
  assert.equal((await list()).length, 1);
  page = '<h1>New design</h1>';
  await check();
  assert.match((await (await fetch(base + '/api/admin/jobs', { headers })).json()).checks[0].error, /layout/);
  assert.equal((await list()).length, 1);
});

test('the Teletalk list is added newest first without repeating posts entered by hand', async t => {
  const org = { name: 'Test Bureau(TB)' }, site = 'https://tb.teletalk.com.bd/';
  const post = (id, job_title, job_title_bn, vacancy, more) => ({ id, job_title, job_title_bn, vacancy, vacancy_not_specific: false, published_date: '2098-12-17T04:00:00.000Z', deadline_date: '2098-12-31T18:30:00.000Z', application_site: site, job_utilities_govtorganization: org, ...more });
  const page = JSON.stringify({ govtJobs: [post(4, 'Driver', 'গাড়িচালক', '01'), post(3, 'Accountant', 'হিসাবরক্ষক', '03'), post(2, 'Steno-typist', 'সাঁট মুদ্রাক্ষরিক', '03'), post(1, '', '', '2'), post(0, 'Old', 'পুরোনো', '1', { deadline_date: '2020-01-01T00:00:00.000Z' })] });
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-'));
  const { server, adminKey, check } = createApp({ dataDir, seed: false, sources: [teletalk], fetchPage: async () => page });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(async () => { server.closeAllConnections(); await new Promise(r => server.close(r)); fs.rmSync(dataDir, { recursive: true, force: true }); });
  const base = 'http://127.0.0.1:' + server.address().port, headers = { 'x-admin-key': adminKey };
  for (const title of ['Stenographer (সাঁট-মুদ্রাক্ষরিক)', 'Accounts (হিসাবরক্ষক)'])
    await fetch(base + '/api/jobs', { method: 'POST', headers, body: JSON.stringify({ ...good, title, vacancies: 3, deadline: '2099-01-01', apply_url: site }) });
  await check(); await check();
  const { jobs } = await (await fetch(base + '/api/jobs')).json();
  assert.equal(jobs.length, 3);
  assert.deepEqual([jobs[0].title, jobs[0].vacancies, jobs[0].deadline, jobs[0].education, jobs[0].category, jobs[0].org], ['Driver (গাড়িচালক)'.normalize('NFC'), 1, '2099-01-01', 'see', 'support', 'Test Bureau (TB)']);
  assert.equal((await (await fetch(base + '/api/admin/jobs', { headers })).json()).checks[0].error, '1 posts could not be read');
});

test('a private site opens nothing without the password', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jobs-'));
  fs.writeFileSync(path.join(dataDir, 'site-password.txt'), 'correct:horse\n');
  const { call, admin } = await start(t, { seed: true, locked: true, dataDir });
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const login = p => ({ authorization: 'Basic ' + Buffer.from('anyone:' + p).toString('base64') });
  const paths = ['/', '/admin', '/job/1', '/app.js', '/style.css', '/nothing', '/api/jobs', '/api/open', '/api/jobs/1', '/api/jobs/1/file', '/api/assistant', '/api/admin/jobs'];
  for (const p of paths) {
    const r = await call('GET', p);
    assert.equal(r.status, 401, p);
    assert.equal(r.data, 'This site is private.', p);
  }
  assert.equal((await call('POST', '/api/jobs', { body: good })).status, 401);
  assert.equal((await call('GET', '/api/jobs', { headers: login('wrong') })).status, 401);
  assert.equal((await call('GET', '/api/jobs', { headers: login('correct:horse') })).status, 200);
  assert.equal((await call('GET', '/', { headers: login('correct:horse') })).status, 200);
  assert.equal((await call('GET', '/api/admin/jobs', { headers: login('correct:horse') })).status, 403);
  assert.equal((await call('GET', '/api/admin/jobs', { headers: admin })).status, 200);
  for (let i = 0; i < 19; i++) await call('GET', '/', { headers: login('guess' + i) });
  assert.equal((await call('GET', '/', { headers: login('guess') })).status, 429);
  assert.equal((await call('GET', '/', { headers: login('correct:horse') })).status, 200);
});
