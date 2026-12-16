// The job assistant page: a chat that collects a person's details, and the list of jobs that fit them.
import { DISTRICTS, EDUCATION, todayBD } from './data.js';
import { SUBJECTS, RANK, understand, matchJobs, districtIn, ageFrom } from './match.js';
import { readCV } from './cv.js';

const EMPTY = { education: null, subject: null, age: null, experience: null, district: null, driving: false, shorthand: false };
// Kept in memory only, so closing the page forgets the person.
const me = { log: [], p: { ...EMPTY }, asked: null, skipped: new Set(), shown: {}, jobs: null, ai: null, busy: false };
const reset = () => Object.assign(me, { log: [], p: { ...EMPTY }, asked: null, skipped: new Set(), shown: {}, tally: null });
const hidePrivate = s => s.replace(/\S+@\S+/g, '').replace(/(?:\+?88[\s-]?)?0\s?1[3-9](?:[\s-]?\d){8}/g, '').replace(/\d{9,}/g, '');
const ASK = { education: 'highest education', subject: 'degree subject', age: 'age', experience: 'years of work experience', district: 'home district' };
const nextQuestion = () => Object.keys(ASK).find(k => me.p[k] == null && !me.skipped.has(k) && (k !== 'subject' || RANK[me.p.education] >= RANK.diploma)) ?? null;

// Someone demanding money for a job must always get the warning, so this does not depend on the model.
export const isMoneyDemand = s => /ঘুষ|টাকা\s*(চা|দাবি|লাগবে|দিলে|নিচ্ছে|নিয়ে)|bribe|(ask|want|demand|need)(s|ed|ing)?( me)?( for| to pay)?[^.?\n]{0,20}(money|taka|tk|৳|bdt)|pay[^.?\n]{0,40}(to get|for) (a |the |this )?job/i.test(s.normalize('NFC'));

// Exact wording found by the rules wins. The model fills in what they missed.
export function combine(rules, ai, today = todayBD()) {
  const out = { ...rules };
  if (!ai) return out;
  if (!out.education && !rules.studying) out.education = ai.education;
  if (!out.subject && RANK[out.education] >= RANK.diploma) out.subject = ai.subject;
  out.age ??= (ai.birth_date && ageFrom(ai.birth_date, today)) || (ai.age >= 14 ? ai.age : null);
  if (out.experience == null && ai.experience > 0) out.experience = ai.experience; // small models say 0 when they mean "not stated"
  out.district ??= ai.district ? districtIn(ai.district) : null;
  out.driving ||= ai.driving === true; out.shorthand ||= ai.shorthand === true;
  return out;
}

export async function assistant(main, { t, name, num, esc, row, api, options, placeOptions, alive }) {
  const $ = s => main.querySelector(s);
  main.innerHTML = `<div class="wrap page assist"><h1>${t('aTitle')}</h1><p>${t('aIntro')}</p>
    <section class="chat" aria-label="${t('aTitle')}"><div id="log" role="log" tabindex="0"></div>
      <div id="quick"></div>
      <form id="say"><label class="btn quiet" for="cv">${t('aUpload')}</label><input id="cv" type="file" accept=".pdf,.docx,.txt">
        <input name="text" maxlength="4000" autocomplete="off" aria-label="${t('aType')}" placeholder="${t('aType')}"><button class="btn main">${t('aSend')}</button></form>
      <p class="fine" id="privacy"></p></section>
    <form id="about" hidden><h2>${t('aAbout')}</h2><p class="fine">${t('aAboutNote')}</p><div class="grid3">
      <label class="field"><span>${t('aEdu')}</span><select name="education">${options(Object.fromEntries(Object.entries(EDUCATION).filter(([k]) => RANK[k] > 0)), '', t('choose'))}</select></label>
      <label class="field"><span>${t('aSubject')}</span><select name="subject">${options(SUBJECTS, '', t('aUnknown'))}</select></label>
      <label class="field"><span>${t('aAge')}</span><input type="number" name="age" min="14" max="75" inputmode="numeric"></label>
      <label class="field"><span>${t('aExp')}</span><input type="number" name="experience" min="0" max="50" inputmode="numeric"></label>
      <label class="field"><span>${t('aHome')}</span><select name="district"><option value="">${t('aUnknown')}</option>${placeOptions('')}</select></label>
      <div><label class="opt"><input type="checkbox" name="driving">${t('aDriving')}</label><label class="opt"><input type="checkbox" name="shorthand">${t('aShort')}</label></div>
    </div><button type="button" class="btn quiet" id="again">${t('aReset')}</button></form>
    <div id="fit" aria-live="polite"></div></div>`;
  const log = $('#log'), about = $('#about'), say = $('#say');

  const detail = v => (Array.isArray(v) ? (v[0] === 'edu' ? name(EDUCATION, v[1]) : v[0] === 'place' ? name(DISTRICTS, v[1]) : v[1].slice(0, 4).map(k => name(SUBJECTS, k)).join(', ') + (v[1].length > 4 ? '…' : '')) : num(v));
  const note = ([k, ...a]) => esc(t(k, ...a.map(detail)));
  function drawLog() {
    const bubble = m => `<p class="msg ${m.me ? 'mine' : ''}">${esc(m.me ? m.text : t(m.k, ...(m.a ?? []).map(x => (typeof x === 'number' ? num(x) : x))))}</p>`;
    log.innerHTML = [{ k: 'aHello' }, ...me.log].map(bubble).join('') + (me.busy ? `<p class="msg wait">${t(me.busy)}</p>` : '');
    log.scrollTop = log.scrollHeight;
    $('#quick').innerHTML = me.busy || !me.asked ? '' : (me.asked === 'education' ? Object.keys(RANK).filter(k => RANK[k]).map(k => `<button type="button" class="btn quiet" data-edu="${k}">${name(EDUCATION, k)}</button>`).join('') : me.asked === 'experience' ? `<button type="button" class="btn quiet" data-none>${t('aNoExp')}</button>` : '') +
      (me.asked === 'education' ? '' : `<button type="button" class="btn quiet" data-skip>${t('aSkip')}</button>`);
    for (const el of say.elements) el.disabled = !!me.busy;
  }
  function drawForm() {
    about.hidden = !me.log.length;
    for (const [k, v] of Object.entries(me.p)) { const el = about.elements[k]; if (el) el.type === 'checkbox' ? (el.checked = !!v) : (el.value = v ?? ''); }
  }
  async function drawFit() {
    const box = $('#fit');
    if (!me.p.education) { box.innerHTML = ''; return null; }
    try { me.jobs ??= (await api('/open')).jobs; } catch { box.innerHTML = `<p class="empty">${t('err')}</p>`; return null; }
    if (!alive()) return null;
    const r = matchJobs(me.jobs, me.p);
    const part = k => {
      const list = r[k], n = me.shown[k] ?? (k === 'no' ? 0 : 10);
      if (!list.length) return '';
      const rows = list.slice(0, n).map(x => row(x.job, x.notes.map(note).join(' '))).join('');
      return `<section><h2>${t('aG_' + k, num(list.length))}</h2><p class="fine">${t('aN_' + k)}</p>${rows ? `<ul class="rows">${rows}</ul>` : ''}${list.length > n ? `<button type="button" class="btn quiet more" data-more="${k}">${t(n ? 'aMore' : 'aShowNo', num(list.length - n))}</button>` : ''}</section>`;
    };
    box.innerHTML = ['yes', 'likely', 'check', 'no'].map(part).join('');
    return r;
  }
  async function finish(question) {
    if (question) me.log.push({ k: 'q_' + question });
    me.busy = false;
    const r = await drawFit();
    if (!alive()) return;
    const tally = r && [r.yes.length, r.likely.length].join();
    if (r && tally !== me.tally) me.log.push(r.yes.length + r.likely.length ? { k: 'aFound', a: [r.yes.length, r.likely.length] } : { k: 'aNone' });
    me.tally = tally;
    me.asked = nextQuestion();
    me.log.push({ k: me.asked ? 'aAsk_' + me.asked : 'aDone' });
    drawLog(); drawForm();
  }
  const keep = p => { for (const [k, v] of Object.entries(p)) if (k in EMPTY && v != null && v !== false) me.p[k] = v; if (!(RANK[me.p.education] >= RANK.diploma)) me.p.subject = null; };

  async function hear(text, isCV) {
    const bare = /^\D{0,12}(\d{1,2})\D{0,12}$/.exec(text.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d))), n = bare && Number(bare[1]);
    if (!isCV && n !== null && ((me.asked === 'age' && n >= 14 && n <= 75) || (me.asked === 'experience' && n <= 50))) { me.p[me.asked] = n; return finish(); }
    if (!isCV && isMoneyDemand(text)) return finish('payment_scam');
    const rules = understand(text);
    if (!isCV && me.asked === 'district') rules.district ??= districtIn(text);
    // A short reply that fully answers the question needs no model.
    if (!isCV && text.length < 40 && me.asked && rules[me.asked] != null) { keep(rules); return finish(); }
    let ai = null;
    if (me.ai?.ready) {
      me.busy = isCV ? 'aReading' : 'aThinking'; drawLog();
      try { ai = await api('/assistant', { method: 'POST', body: { text: hidePrivate(text), asked: isCV ? null : ASK[me.asked] } }); } catch { me.log.push({ k: 'aModelOff' }); }
    }
    const before = JSON.stringify(me.p), got = combine(rules, ai);
    keep(got);
    if (got.studying) me.log.push({ k: 'aStudying' });
    if (JSON.stringify(me.p) === before && !ai?.question && !got.studying) me.log.push({ k: 'aMissed' });
    if (alive()) await finish(ai?.question); else me.busy = false;
  }

  say.addEventListener('submit', e => {
    e.preventDefault();
    const text = say.elements.text.value.trim();
    if (!text || me.busy) return;
    say.elements.text.value = ''; me.log.push({ me: true, text });
    hear(text, text.length > 600).then(() => alive() && say.elements.text.focus());
  });
  $('#cv').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f || me.busy) return;
    me.log.push({ me: true, text: f.name });
    me.busy = 'aReading'; drawLog();
    try {
      if (f.size > 10 * 1024 * 1024) throw new Error('cv_big');
      const text = await readCV(f);
      me.p = { ...EMPTY }; me.skipped.clear(); me.shown = {}; me.tally = null; // a new CV replaces the old details
      await hear(text, true);
    } catch (err) {
      me.busy = false; me.log.push({ k: ['cv_scan', 'cv_locked', 'cv_type', 'cv_big'].includes(err.message) ? err.message : 'cv_bad' });
      me.asked = nextQuestion(); if (me.asked) me.log.push({ k: 'aAsk_' + me.asked });
      if (alive()) { drawLog(); drawForm(); }
    }
  });
  $('#quick').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    me.log.push({ me: true, text: b.textContent });
    if (b.dataset.edu) keep({ education: b.dataset.edu }); else if ('none' in b.dataset) me.p.experience = 0; else me.skipped.add(me.asked);
    finish();
  });
  about.addEventListener('change', e => {
    const el = e.target;
    if (el.type === 'number' && !el.checkValidity()) return el.reportValidity();
    me.p[el.name] = el.type === 'checkbox' ? el.checked : el.value === '' ? null : el.type === 'number' ? Math.floor(Number(el.value)) : el.value;
    me.shown = {}; me.asked = nextQuestion(); drawLog(); drawFit();
  });
  about.addEventListener('submit', e => e.preventDefault());
  $('#again').addEventListener('click', () => { reset(); drawLog(); drawForm(); drawFit(); say.elements.text.focus(); });
  $('#fit').addEventListener('click', e => { const k = e.target.dataset.more; if (k) { me.shown[k] = (me.shown[k] ?? (k === 'no' ? 0 : 10)) + 30; drawFit(); } });

  me.jobs = null; // fetch fresh circulars on every visit
  drawLog(); drawForm(); drawFit();
  try { me.ai = await api('/assistant'); } catch { me.ai = null; }
  if (alive()) $('#privacy').textContent = me.ai?.ready ? t(me.ai.local ? 'aPrivLocal' : 'aPrivRemote', me.ai.model, me.ai.host) : t('aPrivOff');
}
