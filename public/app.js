import { DIVISIONS, DISTRICTS, ORG_TYPES, CATEGORIES, EMPLOYMENT, EDUCATION, todayBD } from './data.js';
import { STR } from './i18n.js';
import { assistant } from './assistant.js';

const $ = (s, el = document) => el.querySelector(s);
const main = $('#main');
const store = {
  get(k, fallback) { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let lang = store.get('lang', 'en') === 'bn' ? 'bn' : 'en';
const L = () => (lang === 'bn' ? 1 : 0);
const t = (k, ...a) => (STR[k] ?? STR.err)[L()].replace(/\{(\d)\}/g, (_, i) => a[i]);
const name = (map, k) => map[k]?.[L()] ?? k ?? '';
const num = n => n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-IN');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

async function api(path, { method = 'GET', body, key, admin } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (key) headers['X-Manage-Key'] = key;
  if (admin) headers['X-Admin-Key'] = admin;
  const res = await fetch('/api' + path, { method, headers, body: body && JSON.stringify(body) });
  if (res.ok) return path.endsWith('/file') ? res.blob() : res.json();
  const data = await res.json().catch(() => ({}));
  throw Object.assign(new Error(data.error), { status: res.status, fields: data.fields });
}
const problem = e => (e.status === 429 ? t('rate_limited') : e.status === 404 ? t('notFound') : t('err'));

let toastTimer;
function toast(msg) {
  let el = $('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), 3000);
}
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); } catch { prompt(msg, text); }
}

/* Formatting */
const daysLeft = d => Math.round((Date.parse(d) - Date.parse(todayBD())) / 864e5);
const dateFmt = (d, o) => new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { timeZone: 'UTC', ...o }).format(new Date(d + 'T00:00:00Z'));
const leftText = d => { const n = daysLeft(d); return n < 0 ? t('closed') : n === 0 ? t('today') : n === 1 ? t('left1') : t('left', num(n)); };
const salary = j => {
  const { salary_min: a, salary_max: b } = j, tk = n => '৳' + num(n);
  if (a == null && b == null) return t('negotiable');
  return (a == null ? t('uptoSalary', tk(b)) : b == null ? t('fromSalary', tk(a)) : a === b ? tk(a) : `${tk(a)}–${num(b)}`) + t('month');
};
const postsText = n => (n === 1 ? t('post1') : t('posts', num(n)));
const expText = n => (n == null ? '' : n === 0 ? t('noExp') : n === 1 ? t('year1') : t('years', num(n)));

const deadlineTab = d => {
  const n = daysLeft(d);
  return `<div class="tab ${n < 0 ? 'over' : n <= 3 ? 'urgent' : ''}"><span>${t('applyBy')}</span><b>${dateFmt(d, { day: 'numeric' })}</b><span>${dateFmt(d, { month: 'short' })}</span><em>${leftText(d)}</em></div>`;
};
const options = (map, sel, first) => (first != null ? `<option value="">${first}</option>` : '') +
  Object.keys(map).map(k => `<option value="${esc(k)}" ${k === sel ? 'selected' : ''}>${esc(name(map, k))}</option>`).join('');
const placeOptions = (sel, withDivisions) => Object.entries(DIVISIONS).map(([d, v]) => `<optgroup label="${v[L()]}">` +
  (withDivisions ? `<option value="div:${d}" ${sel === 'div:' + d ? 'selected' : ''}>${t('wholeDiv', v[L()])}</option>` : '') +
  Object.entries(v[2]).map(([en, bn]) => `<option value="${esc(en)}" ${sel === en ? 'selected' : ''}>${esc(lang === 'bn' ? bn : en)}</option>`).join('') + '</optgroup>').join('');

/* Saved circulars live on this device only */
const savedIds = () => store.get('saved', []).filter(Number.isInteger);
const saveBtn = id => { const on = savedIds().includes(id); return `<button type="button" class="btn quiet save" data-save="${id}" aria-pressed="${on}">${t(on ? 'unsave' : 'save')}</button>`; };

const row = (j, why) => `<li class="row">
  ${deadlineTab(j.deadline)}
  <div class="row-body">
    <h3><a href="/job/${j.id}">${esc(j.title)}</a></h3>
    <p class="org">${esc(j.org)}</p>
    <p class="meta"><span>${esc(name(DISTRICTS, j.district))}</span><span>${name(ORG_TYPES, j.org_type)}</span><span>${name(EMPLOYMENT, j.employment)}</span>${j.vacancies ? `<span>${postsText(j.vacancies)}</span>` : ''}${j.is_sample ? `<span class="sample">${t('sample')}</span>` : ''}</p>
    <p class="pay">${salary(j)}</p>${why ? `
    <p class="why">${why}</p>` : ''}
  </div>
  ${saveBtn(j.id)}
</li>`;

/* Pages */
let run = 0; // ignores answers that arrive after the visitor has moved on
function home() {
  const q = new URLSearchParams(location.search), g = k => q.get(k) ?? '';
  const radio = (k, map) => `<fieldset><legend>${t(k === 'org_type' ? 'orgType' : 'employment')}</legend>` +
    [['', STR.all], ...Object.entries(map)].map(([v, l]) => `<label class="opt"><input type="radio" name="${k}" value="${v}" ${g(k) === v ? 'checked' : ''}>${l[L()]}</label>`).join('') + '</fieldset>';
  main.innerHTML = `<form id="search">
    <section class="hero"><div class="wrap">
      <h1>${t('headline')}</h1>
      <div class="bar">
        <label><span>${t('keyword')}</span><input type="search" name="q" maxlength="100" value="${esc(g('q'))}"></label>
        <label><span>${t('place')}</span><select name="place"><option value="">${t('anyPlace')}</option>${placeOptions(g('place'), true)}</select></label>
        <button class="btn main">${t('search')}</button>
      </div>
      <p class="cta"><a href="/assistant">${t('aCta')}</a></p>
    </div></section>
    <div class="wrap cols">
      <details class="rail" ${matchMedia('(min-width: 800px)').matches ? 'open' : ''}>
        <summary>${t('filters')}</summary>
        ${radio('org_type', ORG_TYPES)}
        <label class="field"><span>${t('category')}</span><select name="category">${options(CATEGORIES, g('category'), t('all'))}</select></label>
        ${radio('employment', EMPLOYMENT)}
        <label class="field"><span>${t('minSalary')}</span><select name="salary"><option value="">${t('any')}</option>${[15000, 25000, 40000, 60000, 100000].map(n => `<option value="${n}" ${g('salary') === String(n) ? 'selected' : ''}>৳${num(n)}</option>`).join('')}</select></label>
        <label class="opt"><input type="checkbox" name="fresher" value="1" ${g('fresher') ? 'checked' : ''}>${t('fresherOnly')}</label>
        <a class="clear" href="/">${t('clear')}</a>
      </details>
      <section>
        <div class="list-head"><p id="count" role="status"></p>
          <label>${t('sort')} <select name="sort">${[['', 'newest'], ['deadline', 'soonest'], ['salary', 'highest']].map(([v, k]) => `<option value="${v}" ${g('sort') === v ? 'selected' : ''}>${t(k)}</option>`).join('')}</select></label></div>
        <button type="button" class="btn main" id="fresh" hidden>${t('fresh')}</button>
        <div id="list"></div>
      </section>
    </div></form>`;
  const form = $('#search');
  let timer;
  const apply = () => {
    clearTimeout(timer);
    const p = new URLSearchParams([...new FormData(form)].filter(([, v]) => String(v).trim()));
    history.replaceState(null, '', p.size ? '/?' + p : '/');
    load(p);
  };
  $('#fresh').addEventListener('click', () => load(new URLSearchParams(location.search)));
  form.addEventListener('change', apply);
  form.addEventListener('input', e => { if (e.target.name === 'q') { clearTimeout(timer); timer = setTimeout(() => form.isConnected && apply(), 350); } });
  form.addEventListener('submit', e => { e.preventDefault(); apply(); });
  load(q);
}
let shown = '';
const stamp = r => r.total + ':' + r.jobs.map(j => j.id);
// Tell an open page about new circulars without moving what the visitor is reading.
setInterval(async () => {
  const me = run;
  if (document.hidden || !$('#search') || !shown) return;
  try {
    const r = await api('/jobs' + location.search);
    if (me === run && stamp(r) !== shown) $('#fresh').hidden = false;
  } catch {}
}, 60e3);
async function load(p) {
  const me = ++run, list = $('#list'), count = $('#count');
  $('#fresh').hidden = true; shown = '';
  try {
    const r = await api('/jobs?' + p);
    if (me !== run) return;
    shown = stamp(r);
    count.textContent = r.total === 1 ? t('count1') : t('count', num(r.total));
    const pages = Math.ceil(r.total / r.pageSize);
    const link = (n, k) => { const u = new URLSearchParams(p); u.set('page', n); return `<a class="btn quiet" href="/?${esc(u)}">${t(k)}</a>`; };
    list.innerHTML = r.jobs.length ? `<ul class="rows">${r.jobs.map(j => row(j)).join('')}</ul>` +
      (pages > 1 ? `<nav class="pager">${r.page > 1 ? link(r.page - 1, 'prev') : ''}<span>${t('page', num(r.page), num(pages))}</span>${r.page < pages ? link(r.page + 1, 'next') : ''}</nav>` : '')
      : `<p class="empty">${t('none')}</p>`;
  } catch (e) { if (me === run) { count.textContent = ''; list.innerHTML = `<p class="empty">${problem(e)}</p>`; } }
}

async function saved() {
  const me = ++run, ids = savedIds();
  main.innerHTML = `<div class="wrap page"><h1>${t('saved')}</h1><div id="list"></div></div>`;
  try {
    const r = ids.length ? await api('/jobs?sort=deadline&ids=' + ids) : { jobs: [] };
    if (me === run) $('#list').innerHTML = r.jobs.length ? `<ul class="rows">${r.jobs.map(j => row(j)).join('')}</ul>` : `<p class="empty">${t('noSaved')}</p>`;
  } catch (e) { if (me === run) $('#list').innerHTML = `<p class="empty">${problem(e)}</p>`; }
}

async function detail(id) {
  const me = ++run;
  main.innerHTML = '';
  const admin = sessionStorage.getItem('admin');
  let j, file;
  try {
    j = await api('/jobs/' + id, { admin });
    if (j.file_ext) file = j.status === 'approved' ? `/api/jobs/${id}/file` : URL.createObjectURL(await api(`/jobs/${id}/file`, { admin }));
  } catch (e) { if (me === run) main.innerHTML = `<div class="wrap page"><p class="empty">${problem(e)}</p><a href="/">${t('back')}</a></div>`; return; }
  if (me !== run) return;
  document.title = `${j.title} – ${j.org}`;
  const open = daysLeft(j.deadline) >= 0;
  const fact = (k, v) => (v ? `<div><dt>${t(k)}</dt><dd>${v}</dd></div>` : '');
  const sec = (k, v) => (v ? `<h2>${t(k)}</h2><p class="prose">${esc(v)}</p>` : '');
  main.innerHTML = `<article class="wrap page detail">
    <a class="back" href="/">← ${t('back')}</a>
    <header>${deadlineTab(j.deadline)}<div><h1>${esc(j.title)}</h1><p class="org">${esc(j.org)}</p>
      <p class="meta">${j.is_sample ? `<span class="sample">${t('sample')}</span>` : ''}${j.status !== 'approved' ? `<span class="sample">${t(j.status)}</span>` : ''}<span>${esc(name(DISTRICTS, j.district))}</span><span>${name(ORG_TYPES, j.org_type)}</span><span>${name(EMPLOYMENT, j.employment)}</span><span>${name(CATEGORIES, j.category)}</span></p></div></header>
    <div class="actions">
      ${open && j.apply_url ? `<a class="btn main" href="${esc(j.apply_url)}" target="_blank" rel="noopener noreferrer nofollow">${t('applySite')}</a>` : ''}
      ${open && j.apply_email ? `<a class="btn ${j.apply_url ? 'quiet' : 'main'}" href="mailto:${esc(j.apply_email)}?subject=${encodeURIComponent(j.title)}">${t('applyMail')}</a>` : ''}
      ${saveBtn(j.id)}<button class="btn quiet" data-share>${t('share')}</button><button class="btn quiet" data-print>${t('print')}</button>
    </div>
    <dl class="facts">${fact('salary', j.salary_min == null && j.salary_max == null ? '' : salary(j))}${fact('vacancies', j.vacancies && num(j.vacancies))}${fact('education', name(EDUCATION, j.education))}${fact('experience', expText(j.experience))}${fact('age', j.age_max && t('years', num(j.age_max)))}${fact('memo', esc(j.circular_no))}</dl>
    ${sec('details', j.description)}${sec('requirements', j.requirements)}
    <h2>${t('how')}</h2>${j.how_to_apply ? `<p class="prose">${esc(j.how_to_apply)}</p>` : ''}
    ${j.apply_email ? `<p>${esc(j.apply_email)}</p>` : ''}${j.apply_url ? `<p class="prose">${esc(j.apply_url)}</p>` : ''}
    <p class="safety"><b>${t('safety')}</b> ${t('safetyText')}</p>
    ${file ? `<h2>${t('original')}</h2>${j.file_ext === 'pdf' ? '' : `<img class="scan" src="${file}" alt="${t('original')}">`}<p><a href="${file}" target="_blank" rel="noopener">${t('openFile')}</a></p>` : ''}
  </article>`;
}

async function formPage(id) {
  const me = ++run, key = location.hash.slice(1), admin = sessionStorage.getItem('admin');
  let j = {};
  if (id) {
    main.innerHTML = '';
    try { j = await api('/jobs/' + id, { key, admin }); if (!j.canEdit) throw Object.assign(new Error(), { status: 404 }); }
    catch (e) { if (me === run) main.innerHTML = `<div class="wrap page"><p class="empty">${problem(e)}</p></div>`; return; }
    if (me !== run) return;
  }
  const wrap = (k, label, control, req, hint) => `<div class="field" data-field="${k}"><label for="f-${k}">${t(label)}${req ? '' : ` <i>(${t('optional')})</i>`}</label>${control}${hint ? `<small>${t(hint)}</small>` : ''}<p class="error" id="e-${k}"></p></div>`;
  const attrs = (k, req) => `id="f-${k}" name="${k}" aria-describedby="e-${k}" ${req ? 'required' : ''}`;
  const input = (k, label, o = {}) => wrap(k, label, `<input ${attrs(k, o.req)} type="${o.type ?? 'text'}" ${o.extra ?? ''} value="${esc(j[k])}">`, o.req, o.hint);
  const area = (k, label, o = {}) => wrap(k, label, `<textarea ${attrs(k, o.req)} rows="${o.rows ?? 4}" maxlength="${o.max}">${esc(j[k])}</textarea>`, o.req, o.hint);
  const select = (k, label, opts) => wrap(k, label, `<select ${attrs(k, true)}><option value="">${t('choose')}</option>${opts}</select>`, true);
  const n = (min, max) => ({ type: 'number', extra: `min="${min}" max="${max}" inputmode="numeric"` });
  main.innerHTML = `<div class="wrap page narrow"><h1>${t(id ? 'edit' : 'post')}</h1><p>${t(id ? 'editNote' : 'postIntro')}</p>
    <form id="post" novalidate>
      <section><h2>${t('sJob')}</h2><div class="grid">
        ${input('title', 'fTitle', { req: 1, extra: 'maxlength="150"' })}${input('org', 'fOrg', { req: 1, extra: 'maxlength="150"' })}
        ${select('org_type', 'orgType', options(ORG_TYPES, j.org_type))}${select('category', 'category', options(CATEGORIES, j.category))}
        ${select('district', 'place', `<option value="All Bangladesh" ${j.district === 'All Bangladesh' ? 'selected' : ''}>${name(DISTRICTS, 'All Bangladesh')}</option>` + placeOptions(j.district))}${select('employment', 'employment', options(EMPLOYMENT, j.employment))}
        ${input('salary_min', 'fMin', { ...n(0, 10000000), hint: 'fMinHint' })}${input('salary_max', 'fMax', n(0, 10000000))}
        ${input('vacancies', 'vacancies', n(1, 100000))}${input('circular_no', 'memo', { extra: 'maxlength="100"' })}
        </div>${area('description', 'fDesc', { req: 1, rows: 6, max: 8000 })}</section>
      <section><h2>${t('sWho')}</h2><div class="grid">
        ${select('education', 'education', options(EDUCATION, j.education))}${input('experience', 'fExp', n(0, 40))}${input('age_max', 'age', n(16, 80))}
        </div>${area('requirements', 'fReq', { max: 5000 })}</section>
      <section><h2>${t('sApply')}</h2><div class="grid">
        ${input('deadline', 'fDeadline', { req: 1, type: 'date', extra: `min="${todayBD()}"` })}<div></div>
        ${input('apply_url', 'fUrl', { type: 'url', extra: 'placeholder="https://" maxlength="500"' })}${input('apply_email', 'fMail', { type: 'email', extra: 'maxlength="200"' })}
        </div>${area('how_to_apply', 'fHow', { max: 3000, hint: 'fHowHint' })}
        ${wrap('file', 'fFile', `<input id="f-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" aria-describedby="e-file">`)}</section>
      <p class="error" id="form-error" role="alert"></p>
      <div class="actions"><button class="btn main">${t(id ? 'update' : 'submit')}</button>${id ? `<button type="button" class="btn danger" id="del">${t('remove')}</button>` : ''}</div>
    </form></div>`;
  const form = $('#post'), btn = $('.btn.main', form);
  const showErrors = fields => {
    form.querySelectorAll('[data-field]').forEach(el => {
      const code = fields[el.dataset.field], control = $('input,select,textarea', el);
      $('.error', el).textContent = code ? t(code) : '';
      code ? control.setAttribute('aria-invalid', 'true') : control.removeAttribute('aria-invalid');
    });
    $('[aria-invalid]', form)?.focus();
  };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(form));
    const f = $('#f-file').files[0];
    $('#form-error').textContent = '';
    if (f?.size > 5 * 1024 * 1024) return showErrors({ file: 'file_size' });
    btn.disabled = true; btn.textContent = t('sending');
    try {
      if (f) body.file = { data: await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1] ?? ''); r.onerror = no; r.readAsDataURL(f); }) };
      const r = await api(id ? '/jobs/' + id : '/jobs', { method: id ? 'PUT' : 'POST', body, key, admin });
      if (form.isConnected) done(r, r.key ?? key);
    } catch (err) {
      btn.disabled = false; btn.textContent = t(id ? 'update' : 'submit');
      if (err.fields) showErrors(err.fields);
      $('#form-error').textContent = err.fields ? t('fixFields') : problem(err);
    }
  });
  $('#del')?.addEventListener('click', async () => {
    if (!confirm(t('removeAsk', j.title))) return;
    try { await api('/jobs/' + id, { method: 'DELETE', key, admin }); toast(t('removed')); go('/'); } catch (e) { toast(problem(e)); }
  });
}
function done(r, key) {
  const link = key ? `${location.origin}/manage/${r.id}#${key}` : '';
  main.innerHTML = `<div class="wrap page narrow"><h1>${t('doneTitle')}</h1><p>${t(r.status === 'approved' ? 'doneLive' : 'donePending')}</p>
    ${link ? `<div class="keep"><p>${t('keep')}</p><code>${esc(link)}</code><button class="btn main" id="copy">${t('copyPrivate')}</button></div>` : ''}
    <div class="actions">${r.status === 'approved' ? `<a class="btn quiet" href="/job/${r.id}">${t('view')}</a>` : ''}<a class="btn quiet" href="/">${t('back')}</a></div></div>`;
  $('#copy')?.addEventListener('click', () => copy(link, t('copied')));
  // Reloading or switching language from here keeps the private link reachable.
  if (link) history.replaceState(null, '', link);
  scrollTo(0, 0);
}

async function adminPage() {
  const me = ++run, key = sessionStorage.getItem('admin');
  const login = msg => {
    main.innerHTML = `<form class="wrap page narrow" id="login"><h1>${t('admin')}</h1><div class="field"><label for="ak">${t('adminKey')}</label><input id="ak" type="password" required autocomplete="current-password"><small>${t('adminHint')}</small><p class="error" role="alert">${msg ?? ''}</p></div><button class="btn main">${t('open')}</button></form>`;
    $('#login').addEventListener('submit', e => { e.preventDefault(); sessionStorage.setItem('admin', $('#ak').value.trim()); adminPage(); });
  };
  if (!key) return login();
  let r;
  try { r = await api('/admin/jobs', { admin: key }); } catch (e) {
    if (me !== run) return;
    sessionStorage.removeItem('admin'); return login(e.status === 403 ? t('badKey') : problem(e));
  }
  if (me !== run) return;
  main.innerHTML = `<div class="wrap page"><h1>${t('admin')}</h1>
    <div class="actions">${r.jobs.some(j => j.is_sample) ? `<button class="btn quiet" data-samples>${t('removeSamples')}</button>` : ''}<button class="btn quiet" data-check>${t('checkNow')}</button><button class="btn quiet" data-out>${t('signOut')}</button></div>
    <h2>${t('watched')}</h2><ul class="watch">${r.checks.map(c => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a> ${c.error ? `<span class="error">${esc(c.error)}</span>` : c.checkedAt ? t('checked', new Date(c.checkedAt).toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-GB', { hour: 'numeric', minute: '2-digit' })) : t('notChecked')}</li>`).join('')}</ul>
    ${r.jobs.length ? `<ul class="rows">${r.jobs.map(j => `<li class="row admin-row"><div class="row-body"><h3><a href="/job/${j.id}">${esc(j.title)}</a></h3><p class="org">${esc(j.org)}</p><p class="meta"><span class="st ${j.status}">${t(j.status)}</span>${j.is_sample ? `<span class="sample">${t('sample')}</span>` : ''}<span>${leftText(j.deadline)}</span></p></div>
      <div class="actions">${j.status !== 'approved' ? `<button class="btn main" data-set="approved" data-id="${j.id}">${t('approve')}</button>` : ''}${j.status !== 'rejected' ? `<button class="btn quiet" data-set="rejected" data-id="${j.id}">${t('reject')}</button>` : ''}<a class="btn quiet" href="/manage/${j.id}">${t('edit')}</a></div></li>`).join('')}</ul>` : `<p class="empty">${t('noJobs')}</p>`}</div>`;
  $('.page', main).addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('out' in b.dataset) { sessionStorage.removeItem('admin'); return adminPage(); }
    b.disabled = true;
    try {
      if ('check' in b.dataset) await api('/admin/check', { method: 'POST', admin: key });
      else if ('samples' in b.dataset) await api('/admin/samples', { method: 'DELETE', admin: key });
      else await api('/admin/status', { method: 'POST', admin: key, body: { id: Number(b.dataset.id), status: b.dataset.set } });
      adminPage();
    } catch (err) { b.disabled = false; toast(problem(err)); }
  });
}

/* Shell and routing */
function route() {
  const p = location.pathname, m = p.match(/^\/(job|manage)\/(\d+)$/);
  document.documentElement.lang = lang;
  document.title = t('brand');
  const at = h => (p === h ? 'aria-current="page"' : '');
  $('#top').innerHTML = `<div class="wrap"><a class="brand" href="/"><img src="/icon.svg" alt="" width="28" height="28">${t('brand')}</a>
    <nav><a href="/" ${at('/')}>${t('find')}</a><a href="/assistant" ${at('/assistant')}>${t('aNav')}</a><a href="/saved" ${at('/saved')}>${t('saved')}</a><a href="/post" ${at('/post')}>${t('post')}</a><button id="lang" lang="${lang === 'en' ? 'bn' : 'en'}">${lang === 'en' ? 'বাংলা' : 'English'}</button></nav></div>`;
  $('#foot').innerHTML = `<div class="wrap"><p><b>${t('safety')}</b> ${t('safetyText')}</p><a href="/admin">${t('admin')}</a></div>`;
  if (m) m[1] === 'job' ? detail(m[2]) : formPage(m[2]);
  else if (p === '/post') formPage();
  else if (p === '/assistant') { const me = ++run; assistant(main, { t, name, num, esc, row, api, options, placeOptions, alive: () => me === run }); }
  else if (p === '/saved') saved();
  else if (p === '/admin') adminPage();
  else home();
}
function go(url) { history.pushState(null, '', url); route(); scrollTo(0, 0); main.focus({ preventScroll: true }); }

document.addEventListener('click', e => {
  const s = e.target.closest('[data-save]');
  if (s) {
    const id = Number(s.dataset.save), ids = savedIds(), on = !ids.includes(id);
    store.set('saved', on ? [...ids, id] : ids.filter(x => x !== id));
    s.setAttribute('aria-pressed', on); s.textContent = t(on ? 'unsave' : 'save');
    return;
  }
  if (e.target.closest('[data-share]')) return copy(location.origin + location.pathname, t('copied'));
  if (e.target.closest('[data-print]')) return print();
  if (e.target.closest('#lang')) {
    const form = location.pathname === '/post' && $('#post'), kept = form && Object.fromEntries(new FormData(form));
    lang = lang === 'en' ? 'bn' : 'en'; store.set('lang', lang); route();
    // Switching language must not wipe a half-written circular.
    if (kept) for (const [k, v] of Object.entries(kept)) $('#post').elements[k].value = v;
    return;
  }
  const a = e.target.closest('a[href]');
  if (!a || a.target || a.origin !== location.origin || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault(); go(a.href);
});
addEventListener('popstate', route);
route();
