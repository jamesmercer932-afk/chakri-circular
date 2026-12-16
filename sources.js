// Official job pages the site checks by itself.
// Only add a source whose robots.txt or terms allow automated reading.
// Each source: { name, url, parse(text) -> [job] }. A job needs a stable `key`.
// parse() must throw when the page no longer looks as expected, so a redesign shows up as an error and not as "no jobs".

const text = html => html.replace(/<[^>]*>/g, ' ').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Bangla letters such as "য়" can be stored in two ways that look the same, so both sides are normalized before comparing.
const nfc = s => s.normalize('NFC');
const has = (s, words) => words.split('|').some(w => nfc(s).toLowerCase().includes(nfc(w)));
// First match wins. Education goes from the highest level down, because listings name every exam up to the one required.
const pick = (s, table, fallback) => table.find(([, words]) => has(s, words))?.[0] ?? fallback;
const education = s => pick(s, [['master', 'স্নাতকোত্তর'], ['bachelor', 'স্নাতক'], ['diploma', 'ডিপ্লোমা'], ['hsc', 'উচ্চ মাধ্যমিক'], ['ssc', 'মাধ্যমিক'], ['class8', 'জুনিয়র|অষ্টম']], 'see');
export const category = s => pick(s, [
  ['health', 'চিকিৎসক|নার্স|nurse|doctor|medical|pharmac|health|midwi|compounder|ward master'],
  ['education', 'শিক্ষক|প্রভাষক|teacher|lecturer|professor|instructor|principal|demonstrator'],
  ['finance', 'হিসাব|ক্যাশ|account|cashier|audit'],
  ['it', 'প্রোগ্রামার|কম্পিউটার অপারেটর|programmer|computer operator|data entry|network|software'],
  ['engineering', 'প্রকৌশলী|কার্য সহকারী|ওয়ার্ক এসিস্ট্যান্ট|সার্ভেয়ার|নক্সাবিদ|engineer|surveyor|draftsman|work assistant|estimator'],
  ['technician', 'টেকনিশিয়ান|technician|technical operator|electrician|mechanic|plumber|machineman|fitter|welder'],
  ['media', 'photographer|artist'],
  ['support', 'সহায়ক|গাড়িচালক|গাড়ি চালক|প্রহরী|sohayok|driver|guard|cleaner|cook|chainman|peon|gardener|packer|postman|runner|mail carrier|attendant|gate man|dispatch rider|lascar|baburchi|security'],
  ['admin', 'সহকারী|পরিচালক|মুদ্রাক্ষরিক|assistant|director|typist|steno|storekeeper|admin|secretary|postal operator|mail operator|stamp vendor|store keeper|store officer|personnel|procurement|copyist|peshkar|telephone operator'],
], 'other');

export const bwdb = {
  name: 'Bangladesh Water Development Board',
  url: 'https://jobs.bwdb.gov.bd/',
  parse(page) {
    const html = nfc(page);
    const start = html.indexOf('Open Jobs');
    if (start < 0) throw new Error('The page layout has changed');
    const cards = html.slice(start).match(/<a\s[^>]*job-details\?[\s\S]*?<\/a>/g) ?? [];
    return cards.map(card => {
      const after = label => text(card.match(new RegExp(`<b>\\s*${nfc(label)}\\s*:?\\s*</b>([\\s\\S]*?)</h6>`))?.[1] ?? '');
      const id = card.match(/job-details\?id=(\d+)/)?.[1];
      const title = text(card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] ?? '');
      const date = after('আবেদন দাখিলের শেষ তারিখ').match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
      const month = date ? MONTHS.indexOf(date[2].toLowerCase()) + 1 : 0;
      const level = after('ন্যূনতম যোগ্যতা'), fee = after('আবেদন ফী'), posts = after('নিয়োগযোগ্য আসন');
      if (!id || !title || !month || !level || !/^\d+$/.test(posts)) throw new Error('The page layout has changed');
      return {
        key: 'bwdb:' + id, title, org: 'Bangladesh Water Development Board (BWDB)', org_type: 'govt', category: category(title),
        district: 'All Bangladesh', employment: 'full', education: education(level), vacancies: posts,
        deadline: `${date[3]}-${String(month).padStart(2, '0')}-${date[1].padStart(2, '0')}`,
        description: 'Added automatically from the Board’s job listing. Pay, age limit and experience are not in the listing, so read the full circular on its site before applying.',
        requirements: level, how_to_apply: 'Apply on the Board’s job site.' + (fee ? ` Listed fee: Tk ${fee}.` : ''),
        apply_url: card.match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&'),
      };
    });
  },
};

// Teletalk's government job list: the one its own public job page loads. It has no pay, education or age.
// One request per check returns every open post, so nothing else is fetched. Turn off with TELETALK=0.
export const teletalk = {
  name: 'Teletalk government jobs',
  url: 'https://alljobs.teletalk.com.bd/api/v1/govt-jobs/list?skipLimit=YES',
  page: 'https://alljobs.teletalk.com.bd/jobs/government',
  needs: 'TELETALK',
  parse(page) {
    const list = JSON.parse(page).govtJobs;
    if (!Array.isArray(list)) throw new Error('The feed format has changed');
    const when = iso => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
    return list.map(j => {
      const org = j.job_utilities_govtorganization ?? {}, en = (j.job_title ?? '').trim(), bn = (j.job_title_bn ?? '').trim();
      const ends = new Date(j.deadline_date), starts = new Date(j.published_date);
      return {
        key: 'teletalk:' + j.id, title: en && bn && en !== bn && (en + bn).length < 145 ? `${en} (${bn})` : en || bn,
        org: (org.name ?? org.name_bn ?? '').replace(/\s*\(/, ' ('), org_type: /\bbank\b/i.test(org.name) ? 'bank' : 'govt', category: category(en + ' ' + bn),
        district: 'All Bangladesh', employment: 'full', education: 'see',
        vacancies: !j.vacancy_not_specific && Number(j.vacancy) > 0 ? Number(j.vacancy) : null,
        deadline: isNaN(ends) ? null : ends.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }),
        description: 'Added automatically from Teletalk’s government job list. Pay, education, age limit and job location are not in the list, so read the official circular before applying.',
        how_to_apply: (isNaN(starts) ? '' : `Applications open: ${when(starts)}. `) + (isNaN(ends) ? '' : `Applications close: ${when(ends)} (Bangladesh time).`) || 'See the official circular.',
        apply_url: /^https?:\/\//.test(j.application_site ?? '') ? j.application_site : '',
      };
    });
  },
};

export const SOURCES = [bwdb, teletalk];
