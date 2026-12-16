// Real circulars, checked on 16 December 2026 against the employer's own notice.
// Pay is the National Pay Scale 2026 range for the post's grade.
const PAY = { 3: [113000, 148800], 4: [100000, 142400], 6: [71000, 134000], 7: [58000, 126800], 9: [44000, 105900], 10: [32000, 77300], 11: [25000, 60500], 13: [24000, 58000], 14: [23500, 56800], 15: [22800, 55200], 16: [21900, 52900], 17: [21400, 51900], 18: [21000, 50900], 19: [20500, 49600], 20: [20000, 48400] };

export const group = (shared, posts) => posts.map(([title, category, grade, vacancies, education, requirements, more]) => ({
  district: 'All Bangladesh', employment: 'full', experience: 0, ...shared,
  title, category, vacancies, education, requirements,
  salary_min: PAY[grade]?.[0], salary_max: PAY[grade]?.[1],
  description: `${grade ? `Grade ${grade}, National Pay Scale 2026. ` : ''}${shared.description}`, ...more,
}));
export const typing = (en, bn) => `Typing speed per minute: English ${en} words, Bangla ${bn} words.`;

export default [
  ...group({
    org: 'Bangladesh Bank', org_type: 'bank', circular_no: '90/2026', deadline: '2026-12-27', age_max: 32, file: 'bangladesh-bank-90-2026.pdf',
    apply_url: 'https://erecruitment.bb.org.bd/onlineapp/joblist.php',
    description: 'The number of posts may change. Selection is by preliminary, written and oral tests.',
    how_to_apply: 'Apply online from 30 November to 27 December 2026. The fee is Tk 200, paid by Bangla QR. Pay and verify the payment by 11:59 pm on 30 December 2026, or the application is cancelled.',
  }, [
    ['Assistant Director (সহকারী পরিচালক)', 'finance', 9, 150, 'bachelor', 'Four-year bachelor’s degree, or a master’s with at least four years of combined study.\nFirst division or class in at least two exams from SSC onwards.\nNo third division or class at any level.\nAge 21 to 32 on 1 November 2026.'],
  ]),

  ...group({
    org: 'Directorate under the Prime Minister’s Office (NDR)', org_type: 'govt', circular_no: 'ডিজি-১৭৪০/২৬', deadline: '2026-12-23', age_max: 32, file: 'ndr-1740-26.pdf',
    apply_url: 'https://ndr.teletalk.com.bd/',
    description: 'The circular says only that this is a directorate under the Prime Minister’s Office. Age must be 18 to 32 on 1 November 2026. The number of posts may change.',
    how_to_apply: 'Apply online by 8:00 pm on 23 December 2026, then pay the fee by Teletalk prepaid SMS within 72 hours. Fees before VAT and charges: Tk 200 for grades 9 and 10, Tk 100 for grades 13 to 16, Tk 50 for grades 17 to 20.',
  }, [
    ['Assistant Director (সহকারী পরিচালক)', 'admin', 9, 158, 'bachelor', 'First-class master’s degree, or at least a second-class honours degree.\nComputer skills.'],
    ['Telephone Engineer (টেলিফোন ইঞ্জিনিয়ার)', 'engineering', 9, 1, 'bachelor', 'Bachelor’s in Telecommunication or Electrical and Electronic Engineering.'],
    ['Assistant Programmer (সহকারী প্রোগ্রামার)', 'it', 9, 1, 'bachelor', 'At least a second-class honours degree in Computer Science, CSE, EEE or ICT.'],
    ['Field Officer (ফিল্ড অফিসার)', 'other', 10, 93, 'bachelor', 'Second-class bachelor’s degree.\nComputer skills.\nHeight: men 5 ft 3 in, women 5 ft.\nChest: 30 to 32 in expanded.'],
    ['Computer Operator (কম্পিউটার অপারেটর)', 'it', 13, 4, 'bachelor', 'Honours degree or equivalent in a science subject.'],
    ['Stenographer cum Computer Operator (সাঁটলিপিকার-কাম-কম্পিউটার অপারেটর)', 'admin', 13, 3, 'bachelor', `At least a second-class bachelor’s degree.\nShorthand per minute: English 80 words, Bangla 50 words.\n${typing(30, 25)}`],
    ['Accountant cum Cashier (অ্যাকাউন্ট্যান্ট কাম-ক্যাশিয়ার)', 'finance', 13, 7, 'bachelor', 'Second-class bachelor’s degree in commerce.\nComputer skills.'],
    ['Computer Technician (কম্পিউটার টেকনিশিয়ান)', 'technician', 14, 1, 'hsc', 'HSC or equivalent.\nTwo-year trade course certificate in the subject.\nComputer skills.'],
    ['Photographer (ফটোগ্রাফার)', 'media', 14, 2, 'hsc', 'HSC or equivalent.\nTrained in photography and different cameras.\nExperience with darkroom work, chemicals and running a photo laboratory.\nComputer skills.', { experience: null }],
    ['Steno-typist cum Computer Operator (সাঁটমুদ্রাক্ষরিক-কাম-কম্পিউটার অপারেটর)', 'admin', 14, 20, 'bachelor', `At least a second-class bachelor’s degree.\nShorthand per minute: English 70 words, Bangla 45 words.\n${typing(30, 25)}`],
    ['Wireless Operator (ওয়্যারলেস অপারেটর)', 'technician', 15, 23, 'hsc', 'HSC or equivalent.\nBasic knowledge of electrical and radio equipment.\nSend and receive Morse at 20 words per minute.\nRules are relaxed for trained former armed forces or police members.'],
    ['Office Assistant cum Computer Typist (অফিস সহকারী-কাম-কম্পিউটার মুদ্রাক্ষরিক)', 'admin', 16, 54, 'hsc', `HSC with at least second division.\n${typing(20, 20)}\nWord processing, email and fax.`],
    ['Driver (গাড়িচালক)', 'support', 16, 12, 'class8', 'JSC or equivalent.\nValid light vehicle driving licence.\nExperienced drivers get priority.'],
    ['Field Staff (ফিল্ড স্টাফ)', 'other', 17, 288, 'ssc', 'SSC or equivalent.\nHeight: men 5 ft 4 in, women 5 ft.\nChest: 31 to 33 in expanded.'],
    ['Despatch Rider (ডেসপ্যাচ রাইডার)', 'support', 18, 2, 'hsc', 'HSC with at least second division.\nBRTA motorcycle licence.\nComputer skills.'],
    ['Darkroom Assistant (ডার্করুম অ্যাসিস্ট্যান্ট)', 'media', 18, 1, 'ssc', 'SSC or equivalent.\nThree years in a photo laboratory darkroom.\nPractical knowledge of cameras and printing.\nComputer skills.', { experience: 3 }],
    ['Office Assistant / Office Sohayok (অফিস সহায়ক)', 'support', 20, 76, 'ssc', 'SSC or equivalent.'],
  ]),

  ...group({
    org: 'Bangladesh Competition Commission', org_type: 'govt', circular_no: '26.12.0000.104.11.020.26-498', deadline: '2027-01-05', age_max: 32, file: 'ccb-498.pdf',
    apply_url: 'https://ccb.teletalk.com.bd/',
    description: 'Permanent post. Candidates from all districts can apply. Age must be 18 to 32 on 5 January 2027.',
    how_to_apply: 'Apply online by 5:00 pm on 5 January 2027, then pay Tk 223 by Teletalk prepaid SMS within 72 hours (Tk 56 for ethnic minority, disabled and third-gender candidates).',
  }, [
    ['Assistant Director (সহকারী পরিচালক)', 'admin', 9, 2, 'master', 'Degree in economics, law or a commerce subject.\nFirst-class master’s, or second-class honours with a second-class master’s.\nNo third class or division at any level.'],
    ['Assistant Director, Research (সহকারী পরিচালক, গবেষণা)', 'admin', 9, 1, 'master', 'Degree in economics, law, statistics or a commerce subject.\nFirst-class master’s, or second-class honours with a second-class master’s.\nNo third class or division at any level.\nIT and computer skills.'],
  ]),

  ...group({
    org: 'Bangladesh Competition Commission', org_type: 'govt', circular_no: '26.12.0000.104.018.002.23(2nd)-460', deadline: '2026-12-21', age_max: 32, file: 'ccb-460.pdf',
    apply_url: 'https://ccb.teletalk.com.bd/',
    description: 'Age must be 18 to 32 on 21 December 2026. The number of posts may change.',
    how_to_apply: 'Apply online by 5:00 pm on 21 December 2026, then pay Tk 112 by Teletalk prepaid SMS within 72 hours (Tk 56 for ethnic minority, disabled and third-gender candidates).',
  }, [
    ['Personal Assistant (ব্যক্তিগত সহকারি)', 'admin', 14, 6, 'bachelor', `Bachelor’s degree or equivalent.\n${typing(30, 25)}\nIT and computer skills.`],
    ['Office Assistant cum Computer Typist (অফিস সহকারী কাম-কম্পিউটার মুদ্রাক্ষরিক)', 'admin', 16, 4, 'hsc', `HSC with at least second division.\n${typing(20, 20)}\nWord processing, email and fax.`],
  ]),

  ...group({
    org: 'Anti-Corruption Commission (দুর্নীতি দমন কমিশন)', org_type: 'govt', circular_no: '04.01.0000.104.99.009.26.50117', deadline: '2026-12-31', age_max: 32, file: 'acc-50117.pdf',
    apply_url: 'https://acc.teletalk.com.bd/',
    description: 'The post is filled on a temporary basis. Age must be 18 to 32 on 1 December 2026. You can apply for only one post in this circular.',
    how_to_apply: 'Apply online by 5:00 pm on 31 December 2026, then pay by Teletalk prepaid SMS within 72 hours: Tk 168 for grade 11 posts, Tk 112 for the others (Tk 56 for ethnic minority, disabled and third-gender candidates).',
  }, [
    ['Assistant Inspector (সহকারী পরিদর্শক)', 'admin', 11, 15, 'bachelor', 'Second-class bachelor’s degree or equivalent.'],
    ['Accountant (হিসাবরক্ষক)', 'finance', 11, 3, 'bachelor', 'Second-class bachelor’s degree in commerce.'],
    ['Stenographer cum Computer Operator (সাঁটলিপিকার-কাম-কম্পিউটার অপারেটর)', 'admin', 13, 3, 'bachelor', `Bachelor’s degree and computer training.\nShorthand per minute: English 80 words, Bangla 50 words.\n${typing(30, 25)}`],
    ['Steno-typist cum Computer Operator (সাঁটমুদ্রাক্ষরিক-কাম-কম্পিউটার অপারেটর)', 'admin', 14, 17, 'bachelor', `Bachelor’s degree and computer training.\nShorthand per minute: English 70 words, Bangla 45 words.\n${typing(30, 25)}`],
    ['Data Entry / Control Operator (ডাটা এন্ট্রি/কন্ট্রোল অপারেটর)', 'it', 16, 120, 'hsc', `HSC or equivalent.\n${typing(20, 20)}\nMust pass a Standard Aptitude Test.`],
    ['Cashier (ক্যাশিয়ার)', 'finance', 16, 1, 'hsc', 'HSC in commerce with second division.'],
  ]),

  ...group({
    org: 'Bangladesh Export Processing Zones Authority (BEPZA)', org_type: 'govt', circular_no: '03.06.2616.307.11.011.26.2558', deadline: '2026-12-24', age_max: 32, file: 'bepza-2558.pdf',
    apply_url: 'https://bepza.teletalk.com.bd/',
    description: 'You can apply for only one post in this circular; applying for more cancels all your applications. The number of posts may change.',
    how_to_apply: 'Apply online by 5:00 pm on 24 December 2026, then pay by Teletalk prepaid SMS within 72 hours: Tk 223 for Security Officer, Tk 56 for the other posts.',
  }, [
    ['Security Officer (নিরাপত্তা কর্মকর্তা)', 'support', 9, 3, 'bachelor', 'Only for retired armed forces members: army warrant officer ranks, or equivalent navy or air force rank.\nBachelor’s degree.\nAge up to 55 on 1 November 2026.', { age_max: 55, experience: null }],
    ['Security Guard (নিরাপত্তা প্রহরী)', 'support', 20, 200, 'ssc', 'Civilians: SSC pass, age 18 to 32 on 1 November 2026.\nRetired armed forces: five years’ service as soldier, lance corporal or equal rank, age up to 35.\nMen: 5 ft 3 in, 50 kg, chest 30 in (32 in expanded).\nWomen: 5 ft, 45 kg, chest 28 in (30 in expanded).'],
    ['Office Assistant / Office Sohayok (অফিস সহায়ক)', 'support', 20, 129, 'class8', 'Class 8 pass.\nAge 18 to 32 on 1 November 2026.'],
  ]),

  // Only BWDB's job listing could be read, so pay and age limit are left out.
  ...group({
    org: 'Bangladesh Water Development Board (BWDB)', org_type: 'govt', circular_no: 'নং-১১৯৭', deadline: '2027-01-04', experience: null,
    apply_url: 'https://jobs.bwdb.gov.bd/',
    description: 'Pay, age limit and experience are not given here because only the Board’s job listing was checked. Read the full circular on its site before applying.',
  }, [
    ['Assistant Director, Admin (সহকারী পরিচালক, প্রশাসন)', 'admin', null, 30, 'master', 'The listing asks for SSC, HSC, bachelor’s and master’s, or equivalents.', { how_to_apply: 'Apply on the Board’s job site by 4 January 2027. Listed fee: Tk 200.' }],
    ['Work Assistant (কার্য সহকারী)', 'engineering', null, 468, 'hsc', 'SSC and HSC or equivalent.', { how_to_apply: 'Apply on the Board’s job site by 4 January 2027. Listed fee: Tk 100.' }],
    ['Accounts Clerk (হিসাব করণিক)', 'finance', null, 97, 'hsc', 'SSC and HSC or equivalent.', { how_to_apply: 'Apply on the Board’s job site by 4 January 2027. Listed fee: Tk 100.' }],
    ['Office Assistant / Office Sohayok (অফিস সহায়ক)', 'support', null, 284, 'ssc', 'SSC or equivalent.', { how_to_apply: 'Apply on the Board’s job site by 4 January 2027. Listed fee: Tk 50.' }],
  ]),
];
