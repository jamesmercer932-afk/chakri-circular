// Reads a person's details out of free text or a CV, and compares them with the open circulars.
import { DISTRICTS, todayBD } from './data.js';

export const SUBJECTS = {
  cse: ['Computer Science / IT', 'কম্পিউটার বিজ্ঞান / আইটি'], eee: ['Electrical / Electronics', 'তড়িৎ / ইলেকট্রনিক্স'], civil: ['Civil / Architecture', 'সিভিল / স্থাপত্য'],
  mech: ['Mechanical / Industrial', 'মেকানিক্যাল / ইন্ডাস্ট্রিয়াল'], eng: ['Other engineering', 'অন্যান্য প্রকৌশল'],
  math: ['Mathematics', 'গণিত'], physics: ['Physics', 'পদার্থবিজ্ঞান'], chemistry: ['Chemistry', 'রসায়ন'], biology: ['Biology / Life science', 'জীববিজ্ঞান'], statistics: ['Statistics', 'পরিসংখ্যান'],
  agriculture: ['Agriculture / Fisheries / Veterinary', 'কৃষি / মৎস্য / ভেটেরিনারি'], medical: ['Medicine / Nursing / Pharmacy', 'চিকিৎসা / নার্সিং / ফার্মেসি'],
  business: ['Business / Accounting / Finance', 'ব্যবসায় শিক্ষা / হিসাববিজ্ঞান'], economics: ['Economics', 'অর্থনীতি'], law: ['Law', 'আইন'],
  english: ['English', 'ইংরেজি'], bangla: ['Bangla', 'বাংলা'], social: ['Social science / Arts', 'সমাজবিজ্ঞান / কলা'], islamic: ['Islamic studies', 'ইসলামিক স্টাডিজ'],
  education: ['Education', 'শিক্ষা'], other: ['Another subject', 'অন্য বিষয়'],
};
const WORDS = {
  cse: /computer (science|engineering|and data)|\bCSE\b|software|information (and communication )?technology|\bICT\b|\bIT\b|data science|কম্পিউটার বিজ্ঞান|আইসিটি/,
  eee: /electrical|electronic|\b(EEE|ECE|ETE)\b|telecom|telephone|ইলেকট্রিক্যাল|ইলেকট্রনিক/, civil: /\bcivil\b|architect|construction|সিভিল/,
  mech: /mechanical|mechatronic|industrial|\bIPE\b|naval|refrigeration|মেকানিক্যাল/, eng: /textile|petroleum|chemical engineering|leather|ceramic|টেক্সটাইল/,
  math: /mathemat|\bmaths?\b|গণিত/, physics: /physics|পদার্থ/, chemistry: /\bchemistry|রসায়ন/, biology: /biology|botany|zoology|biochem|microbio|genetic|life science|জীববিজ্ঞান|উদ্ভিদবিজ্ঞান|প্রাণিবিদ্যা/,
  statistics: /statistic|পরিসংখ্যান/, agriculture: /agricultur|agronom|soil|entomolog|plant|pathology|fisher|veterinary|animal husbandry|horticultur|কৃষি|মৎস্য/,
  medical: /\bMBBS\b|\bBDS\b|medicine|nursing|pharm|medical|public health|midwi|চিকিৎসা|নার্সিং|ফার্মেসি/,
  business: /account|financ|\b(BBA|MBA|BBS|MBS)\b|\b[BM]\.?\s?com\b|commerce|marketing|management|banking|business|হিসাববিজ্ঞান|ব্যবসায়|ব্যবস্থাপনা|মার্কেটিং|ফিন্যান্স|বাণিজ্য/,
  economics: /economics|অর্থনীতি/, law: /\bLL\.?\s?[BM]\b|\blaws?\b|আইন/, english: /\benglish\b|ইংরেজি/, bangla: /\b(bangla|bengali)\b(?!desh)|বাংলা(?!দেশ)/,
  social: /sociolog|social (work|science|welfare)|political|history|philosoph|anthropolog|public administration|international relations|development studies|psycholog|journalism|communications|সমাজ|ইতিহাস|রাষ্ট্রবিজ্ঞান|দর্শন/,
  islamic: /islamic|arabic|fazil|kamil|ইসলাম|আরবি/, education: /\beducation(al)?\b(?! (officer|board))|\bB\.?\s?Ed\b/,
};
// Upper-case abbreviations such as IT and BA must stay case-sensitive, or "it" and "ba" would match everywhere.
const insensitive = new Map();
const hit = (re, s) => {
  if (!insensitive.has(re)) insensitive.set(re, new RegExp(re.source.replace(/\\b\\?\(?[A-Z|]{2,}\)?\\b\|?/g, '').replace(/^\||\|$/g, '') || '$^', 'i'));
  return re.test(s) || insensitive.get(re).test(s);
};
const subjectsIn = s => Object.keys(WORDS).filter(k => hit(WORDS[k], s));
const ENG = ['cse', 'eee', 'civil', 'mech', 'eng'], SCIENCE = [...ENG, 'math', 'physics', 'chemistry', 'biology', 'statistics', 'agriculture', 'medical'];

export const RANK = { any: 0, class8: 1, ssc: 2, hsc: 3, diploma: 4, bachelor: 5, master: 6 };
const LEVELS = [
  ['master', /\b(M\.?\s?Sc|M\.?A|M\.?\s?Com|M\.?S\.?S|MBA|MBS|LL\.?\s?M|M\.?\s?Eng|M\.?\s?Phil|Ph\.?\s?D|M\.?\s?Pharm|M\.?\s?Ed)\b(?!\s*Word)|\bM\.?S\.? in\b/, /master'?s|master’s|master (of|degree|in)\b|post.?graduat(e|ion) (degree|in)|স্নাতকোত্তর|মাস্টার্স|\b(msc|mba|mcom|mss|llm)\b/i],
  ['bachelor', /\b(B\.?\s?Sc|B\.?A|B\.?\s?Com|B\.?S\.?S|BBA|BBS|LL\.?\s?B|B\.?\s?Eng|B\.?\s?Tech|B\.?\s?Pharm|B\.?\s?Ed|MBBS|BDS|BUP)\b/, /bachelor|honou?rs|\bgraduated? (in|from|of)\b|\bgraduate\b|\bfazil\b|স্নাতক(?!োত্তর)|অনার্স|ডিগ্রি পাস|\b(bsc|bba|bcom|bss|llb|mbbs|bds)\b/i],
  ['diploma', /$^/, /(?<!post.?graduate )diploma|ডিপ্লোমা/i],
  ['hsc', /\b(H\.?S\.?C)\b/, /higher secondary|\balim\b|\ba[- ]levels?\b|intermediate (pass|in)|\bhsc\b|উচ্চ মাধ্যমিক|এইচএসসি|এইচ\.?এস\.?সি/i],
  ['ssc', /\b(S\.?S\.?C)\b/, /secondary school|\bdakhil\b|\bo[- ]levels?\b|\bssc\b|(?<!উচ্চ )মাধ্যমিক|এসএসসি|এস\.?এস\.?সি/i],
  ['class8', /\bJ\.?S\.?C\b/, /class[- ](8|eight|viii)|\bjsc\b|অষ্টম/i],
];
const STUDYING = /pursuing|expected|on-?going|undergraduate|running|studying|student|(final|fourth|third|second|first|[1-4](st|nd|rd|th)) (year|semester)|appeared|অধ্যয়নরত|চলমান|পড়ছি|বর্ষ/i;
const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
const BN_MONTHS = [['জানুয়ারি', 'জানুয়ারী'], ['ফেব্রুয়ারি', 'ফেব্রুয়ারী'], ['মার্চ'], ['এপ্রিল'], ['মে'], ['জুন'], ['জুলাই'], ['আগস্ট'], ['সেপ্টেম্বর'], ['অক্টোবর'], ['নভেম্বর'], ['ডিসেম্বর']];
const BN_MONTH = new RegExp(`(?<=\\d\\s*)(?:${BN_MONTHS.flat().join('|')})(?=[\\s,]*\\d)`, 'g');
const month = s => MONTHS.split('|').indexOf(s.slice(0, 3).toLowerCase()) + 1;
const OLD_NAMES = { Jessore: 'Jashore', Comilla: 'Cumilla', Bogra: 'Bogura', Barisal: 'Barishal', Chittagong: 'Chattogram', "Cox’s Bazar": "Cox's Bazar", 'Coxs Bazar': "Cox's Bazar" };
export const districtIn = s => {
  for (const [old, now] of Object.entries(OLD_NAMES)) s = s.replace(new RegExp(old, 'gi'), now);
  const low = s.toLowerCase(); let best = null;
  for (const [en, bn] of Object.entries(DISTRICTS)) {
    if (en === 'All Bangladesh') continue;
    const at = Math.max(low.lastIndexOf(en.toLowerCase()), s.lastIndexOf([bn].flat().at(-1)));
    if (at >= 0 && (!best || at > best[1])) best = [en, at]; // an address ends with its district
  }
  return best?.[0] ?? null;
};

export const ageFrom = (date, today) => {
  const [y, m, d] = date.split('-').map(Number), [ty, tm, td] = today.split('-').map(Number), age = ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
  return age >= 14 && age <= 75 ? age : null;
};
function ageIn(s, today) {
  const near = /(?:date of birth|birth ?date|d\.?o\.?b\b\.?|born(?: on)?|জন্ম ?তারিখ|জন্ম)([\s\S]{0,60})/i.exec(s)?.[1] ?? '';
  let d = /(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(near), y, m, day;
  if (d) [, y, m, day] = d.map(Number);
  else if ((d = /(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{4})/.exec(near))) [, day, m, y] = d.map(Number);
  else if ((d = new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?[\\s,.-]*((?:${MONTHS})[a-z]*)[\\s,.-]*(\\d{4})`, 'i').exec(near))) { day = +d[1]; m = month(d[2]); y = +d[3]; }
  else if ((d = new RegExp(`((?:${MONTHS})[a-z]*)[\\s.]*(\\d{1,2})(?:st|nd|rd|th)?[\\s,.-]*(\\d{4})`, 'i').exec(near))) { m = month(d[1]); day = +d[2]; y = +d[3]; }
  let age = null;
  if (y) return ageFrom([y, m, day].join('-'), today);
  else { d = /\bage(?:d| is)?\s*[:=-]?\s*(\d{2})\b|\b(\d{2})\s*(?:years?|yrs?)[ -]old|\bi(?:['’]?m| am)\s+(?:a\s+)?(\d{2})\b(?!\s*(?:years?|yrs?) (?:of )?exp)|বয়স\s*[:=-]?\s*(\d{2})/i.exec(s); if (d) age = +(d[1] ?? d[2] ?? d[3] ?? d[4]); }
  return age >= 14 && age <= 75 ? age : null;
}

function experienceIn(s, today) {
  if (/\b(no|without|zero) (work |job |professional )?experience|\bfresher\b|fresh graduate|অভিজ্ঞতা (নেই|নাই)/i.test(s)) return 0;
  const said = [...s.matchAll(/(\d{1,2})(?:\.\d)?\s*\+?\s*(?:years?|yrs?|বছর(?:ের)?)\s*(?:of\s+)?(?:[a-z]+\s+){0,3}?(?:experience|অভিজ্ঞতা)|experience\s*[:(-]?\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)/gi)].map(m => +(m[1] ?? m[2])).filter(n => n <= 40);
  if (said.length) return Math.max(...said);
  // Otherwise add up the dates in the work history, counting overlaps once.
  const head = /^\W*(?:(?:work|job|professional|employment|working|career)\s+)?(?:experiences?|history|employment)\b[^\n]{0,20}$/im.exec(s);
  if (!head) return null;
  let part = s.slice(head.index + head[0].length);
  const end = /^\W*(education|academic|skills?|technical|training|projects?|references?|personal|certificat|languages?|achievement|awards?|extra|interests?|publications?)\b[^\n]{0,35}$/im.exec(part);
  if (end) part = part.slice(0, end.index);
  const when = `(?:((?:${MONTHS})[a-z]*)[\\s.,'’-]*|(\\d{1,2})/)?(\\d{4})`, [ty, tm] = today.split('-').map(Number), months = new Set();
  for (const m of part.matchAll(new RegExp(`${when}\\s*(?:-|–|—|to)\\s*(?:${when}|(present|now|current|till|continu|today|date))`, 'gi'))) {
    const a = +m[3] * 12 + (m[1] ? month(m[1]) : +(m[2] ?? 1)), b = m[7] ? ty * 12 + tm : +m[6] * 12 + (m[4] ? month(m[4]) : +(m[5] ?? 1));
    if (+m[3] > 1970 && b >= a && b - a < 600 && b <= ty * 12 + tm) for (let i = a; i < Math.max(b, a + 1); i++) months.add(i);
  }
  return months.size ? Math.floor(months.size / 12) : null;
}

export function understand(raw, today = todayBD()) {
  const s = raw.normalize('NFC').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/’/g, "'").replace(BN_MONTH, m => ' ' + MONTHS.split('|')[BN_MONTHS.findIndex(x => x.includes(m))] + ' ');
  const lines = s.split('\n').flatMap(l => (l.length > 200 ? l.split(/(?<=[.;।])\s/) : [l]));
  const p = { education: null, subject: null, age: ageIn(s, today), experience: experienceIn(s, today), district: null, driving: false, shorthand: false, studying: false };
  outer: for (const [level, abbr, word] of LEVELS) for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!abbr.test(l) && !word.test(l)) continue;
    const around = l + ' ' + (lines[i + 1] ?? '').slice(0, 80);
    if (RANK[level] > RANK.hsc && (STUDYING.test(around) || /\b(present|current)\b/i.test(l))) { p.studying = true; continue; }
    p.education = level;
    if (RANK[level] >= RANK.diploma) p.subject = subjectsIn(l)[0] ?? subjectsIn(around)[0] ?? null;
    break outer;
  }
  const home = /(?:permanent address|home district|স্থায়ী ঠিকানা|নিজ জেলা|বাড়ি|\bi(?:'m| am) from|(?<!(?:graduated?|degree|passed|completed|[bmhs]sc|diploma) )\bfrom)([^]{0,140})/i.exec(s);
  if (home) p.district = districtIn(home[1].split(/\n\s*(?:present|mailing|date|dob|phone|mobile|nationality|religion|gender|email|marital)/i)[0]);
  p.driving = /driving licen[cs]e|ড্রাইভিং লাইসেন্স/i.test(s) && !/no driving licen[cs]e/i.test(s);
  p.shorthand = /short-?hand|stenograph|সাঁটলিপি|সাঁট/i.test(s);
  return p;
}

// What this kind of post usually asks for, used only when a circular's own rule isn't on the site. First match wins.
const USUAL = [
  [/sub-?\s?assistant engineer/, 'diploma'],
  [/s[ho]+h?[ao]y[ao]k|sahayok|mlss|support staff/, 'ssc'],
  [/office assistant|typist.*accounts|junior statistical|assistant store|health assistant|work assistant/, 'hsc'],
  [/principal|teacher|lecturer|demonstrator|engineer|programmer|director|manager|officer|statistician|librarian|personal assistant|steno|satmudra|computer operator|researcher|superintendent|accountant|upper division|statistical assistant|head assistant|physician/, 'bachelor'],
  [/typist|data entry|nazir|cash|store|copyist|peshkar|draftsman|surveyor|postal operator|mail operator|telephone operator|compounder|photographer|accounts assistant|estimator|lab(oratory)? assistant|coding assistant|(certificate|library|bench|documentation) assistant|process server.*head/, 'hsc'],
  [/driver|cleaner|cook|baburchi|gardener|gate ?man|peon/, 'class8'],
  [/guard|attendant|postman|electrician|technician|technical operator|lascar|plumber|mechanic|chainman|packer|runner|mail carrier|fitter|welder|machineman|process server|rider|serviceman|fieldman/, 'ssc'],
];
const LOCAL = /\bdc office|deputy commissioner|\bdistric|civil surgeon|superintendent of police/i;

function subjectsFor(job, title, known) {
  if (known) {
    const line = (job.requirements ?? '').split('\n').find(l => /degree|bachelor|master|honours|diploma|bsc|llb/i.test(l)) ?? '';
    if (/any subject|prefer/i.test(line)) return [];
    return /science subject/i.test(line) ? SCIENCE : subjectsIn(line.replace(/computer (skills|training)/gi, ''));
  }
  if (/teacher|lecturer|demonstrator/.test(title)) return subjectsIn(job.title.replace(/general/i, '')).filter(x => x !== 'education').slice(0, 3);
  if (/engineer/.test(title)) { const s = subjectsIn(job.title).filter(x => ENG.includes(x)); return s.length ? s : ENG; }
  if (/programmer/.test(title)) return ['cse', 'eee'];
  if (/accounts officer|audit officer|accountant|manager \(accounts/.test(title)) return ['business'];
  if (/statistician/.test(title)) return ['statistics', 'math', 'economics'];
  if (/scientific officer/.test(title)) return ['agriculture', 'biology', ...subjectsIn(job.title)];
  return [];
}

// level: yes = meets every rule on the site, likely = fits what such posts usually ask, check = not enough information, no = does not fit.
export function judge(job, p) {
  const title = job.title.toLowerCase(), known = job.education !== 'see', notes = [], no = (...r) => ({ level: 'no', need: 0, notes: [r] });
  const need = known ? job.education : USUAL.find(([re]) => re.test(title))?.[1] ?? null, have = RANK[p.education];
  let level = known ? 'yes' : need ? 'likely' : 'check';
  const lower = l => { if (level !== 'check') level = l; };
  if (/only for retired/i.test(job.requirements ?? '')) return no('mRetired');
  if (need && have < RANK[need]) return no(known ? 'mEdu' : 'mEduUsual', ['edu', need]);
  if (p.age != null) {
    if (job.org_type === 'govt' && p.age < 18) return no('mYoung');
    if (job.age_max && p.age > job.age_max) return no('mAge', job.age_max);
    if (!job.age_max && job.org_type === 'govt' && p.age > 32) { lower('check'); notes.push(['mAge32']); }
  } else if (job.age_max) { lower('likely'); notes.push(['mAgeAsk', job.age_max]); }
  if (job.experience > 0) {
    if (p.experience == null) { lower('likely'); notes.push(['mExpAsk', job.experience]); } else if (p.experience < job.experience) return no('mExp', job.experience);
  } else if (known && job.experience == null && /\byears?\b|experience/i.test(job.requirements ?? '')) { lower('likely'); notes.push(['mExpRead']); }
  if (!p.driving && /driver|dispatch rider|despatch rider/.test(title)) return no('mDriving');
  if (!p.shorthand && /steno|satmudra/.test(title)) return no('mShorthand');
  const subjects = need && RANK[need] >= RANK.diploma ? [...new Set(subjectsFor(job, title, known))] : [];
  if (subjects.length) {
    if (!p.subject) { lower('likely'); notes.push(['mSubAsk', ['sub', subjects]]); } else if (!subjects.includes(p.subject)) return no(known ? 'mSub' : 'mSubUsual', ['sub', subjects]);
  }
  // A degree does not automatically replace a diploma, nor a diploma an HSC.
  if ((need === 'diploma' && have > RANK.diploma) || (need === 'hsc' && p.education === 'diploma')) { lower('likely'); notes.push(['mSwap', ['edu', need]]); }
  if (LOCAL.test(job.org)) { const d = districtIn(job.org); if (d && d !== p.district) { if (p.district) lower('check'); notes.push(['mLocal', ['place', d]]); } }
  if (!known) notes.unshift(need ? ['mUsual', ['edu', need]] : ['mUnknown']);
  return { level, need: need ? RANK[need] : 0, fit: subjects.includes(p.subject) ? 1 : 0, notes };
}

export function matchJobs(jobs, p) {
  const out = { yes: [], likely: [], check: [], no: [] };
  for (const job of jobs) { const r = judge(job, p); out[r.level].push({ job, ...r }); }
  // Posts closest to the person's own level first, then the ones closing soonest.
  for (const k of ['yes', 'likely', 'check']) out[k].sort((a, b) => b.fit - a.fit || b.need - a.need || a.job.deadline.localeCompare(b.job.deadline));
  return out;
}
