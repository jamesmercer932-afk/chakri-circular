// More government circulars, checked on 16 December 2026 against each employer's own notice.
// Left out: London counsellor post (Ministry of Shipping), open only to serving government officers.
import { group, typing } from './2026-12.js';

const dept = (name, bnName, grade, rows, requirements, more) => rows.map(([en, bn, n, note]) =>
  [`${name}, ${en} (${bnName}, ${bn})`, 'education', grade, n, 'master', requirements(en) + (note ? `\n${note}` : ''), more]);

export default [
  ...group({
    org: 'Bangladesh Inland Water Transport Authority (BIWTA)', org_type: 'govt', circular_no: '18.11.26.00.008.11.220.17(অংশ-২)/1638', deadline: '2027-01-20', age_max: 32, file: 'biwta-1638.pdf',
    apply_url: 'https://biwta.teletalk.com.bd/',
    description: 'Circular 02/2026 of 14 December 2026. Age is counted on 1 December 2026.',
    how_to_apply: 'Applications open at 10:00 am on 22 December 2026 and close at 5:00 pm on 20 January 2027. Pay the fee within 72 hours of applying: Tk 223 for posts 1 to 5, Tk 168 for posts 6 to 9, Tk 112 for posts 10 and 11, Tk 56 for posts 12 to 17 (Tk 56 for disadvantaged groups). The application page may not show this circular until 22 December.',
  }, [
    ['Assistant Director (HR) / Assistant Port & Transport Officer / Assistant Director (Naval Safety & Traffic) (সহকারী পরিচালক)', 'admin', 9, 6, 'master', 'Post 1.\nSecond-class honours with a second-class master’s, or a first-class master’s, in any subject.\nAge 21 to 32.'],
    ['Assistant Director, Marine Safety (সহকারী পরিচালক, মেরিন সেফটি)', 'engineering', 9, 1, 'bachelor', 'Post 2.\nFirst-class degree in marine engineering or naval architecture.\nPractical experience (years not stated).\nAge 21 to 32.', { experience: null }],
    ['Assistant Naval Architect & Project Officer (সহকারী নৌ-স্থপতি এবং প্রকল্প কর্মকর্তা)', 'engineering', 9, 2, 'bachelor', 'Post 3.\nDegree in naval architecture and marine engineering.\nAge 21 to 32.'],
    ['Medical Officer (চিকিৎসা কর্মকর্তা)', 'health', 9, 1, 'bachelor', 'Post 4.\nMBBS with BMDC registration.\nAge 21 to 32.'],
    ['Senior Instructor, Engine (ঊর্ধ্বতন প্রশিক্ষক, ইঞ্জিন)', 'technician', 10, 1, 'hsc', 'Post 5.\nHSC in science with a Class 3 Engine (FG) certificate; or HSC with Class 4 Engine (FG) and 10 years’ experience.\nAge 21 to 40.', { age_max: 40, experience: null }],
    ['Instructor, Engine (প্রশিক্ষক, ইঞ্জিন)', 'technician', 11, 1, 'hsc', 'Post 6.\nHSC with a Class 4 Engine (FG) certificate; or HSC with Class 5 (FG) and 5 years’ experience; or HSC with navy engine-room service as set out in the circular.\nAge 21 to 35 (serving BIWTA staff up to 40).', { age_max: 35, experience: null }],
    ['Instructor, Dredger (প্রশিক্ষক, ড্রেজার)', 'technician', 11, 1, 'hsc', 'Post 7.\nHSC with a first-class inland master or driver certificate.\nEight years as a leverman.\nAge 21 to 35 (serving BIWTA staff up to 40).', { age_max: 35, experience: 8 }],
    ['Assignment Officer / Assistant Purchase, Store, Coordination or Development Officer / Transport Inspector (সহকারী কর্মকর্তা)', 'admin', 11, 5, 'bachelor', 'Post 8.\nMaster’s degree; or a second-class bachelor’s degree with 2 years’ experience.\nAge 21 to 32.', { experience: null }],
    ['Master Pilot (মাস্টার পাইলট)', 'technician', 11, 2, 'see', 'Post 9.\nSecond-class inland master certificate with Karnaphuli endorsement.\nAge 25 to 45.', { age_max: 45, experience: null }],
    ['Driver (ড্রাইভার)', 'support', 16, 1, 'ssc', 'Post 10.\nSSC or equivalent.\nDriving licence and experience of at least 3 years by the closing date.\nAge 18 to 32.', { experience: 3 }],
    ['Demonstrator, Workshop (ডেমোনেস্ট্রেটর, ওয়ার্কশপ)', 'technician', 16, 1, 'hsc', 'Post 11.\nOne of: DEPTC one-year engine course with HSC and a first-class inland driver certificate; BIMT marine engine diploma; or HSC with 10 years as a navy LME.\nAge up to 32.', { experience: null }],
    ['Greaser (গ্রীজার)', 'technician', 17, 34, 'ssc', 'Post 12.\nSSC or equivalent.\nSome relevant experience.\nAge 18 to 32.', { experience: null }],
    ['Laskar (লস্কর)', 'support', 19, 18, 'ssc', 'Post 13.\nDEPTC one-year course; or SSC with good health.\nAge 18 to 32.'],
    ['Markman (মার্কম্যান)', 'support', 19, 21, 'ssc', 'Post 14.\nSSC or equivalent.\nGood health.\nAge 18 to 32.'],
    ['Cook / Bhandari (ভান্ডারী)', 'support', 19, 22, 'ssc', 'Post 15.\nSSC or equivalent.\nCooking knowledge and experience.\nAge 18 to 32.', { experience: null }],
    ['Cleaner / Topash (তোপাষ)', 'support', 20, 19, 'ssc', 'Post 16.\nSSC or equivalent.\nCleaning experience.\nAge 18 to 32.', { experience: null }],
    ['Gardener (মালী)', 'support', 20, 2, 'ssc', 'Post 17.\nSSC or equivalent.\nAge 18 to 32.'],
  ]),

  ...group({
    org: 'July Mass Uprising Directorate (জুলাই গণঅভ্যুত্থান অধিদপ্তর)', org_type: 'govt', circular_no: '48.04.0000.000.0001.11.0038.26-369', deadline: '2027-01-09', age_max: 32,
    apply_url: 'https://djmu.teletalk.com.bd/',
    description: 'The circular of 15 December 2026 says applications close on 20 January 2027, but the application page says 9 January 2027. The earlier date is used here. Age must be 18 to 32 on 1 December 2026. You can apply for only one post. Official notice: https://djmu.gov.bd/pages/notices',
    how_to_apply: 'Applications open at 10:00 am on 20 December 2026. Apply by 5:00 pm on 9 January 2027 to be safe. Fees: Tk 168 for grade 11, Tk 112 for grades 13 to 16, Tk 56 for grade 20 (Tk 56 for disadvantaged groups).',
  }, [
    ['Assistant Accounts Officer (সহকারী হিসাবরক্ষণ কর্মকর্তা)', 'finance', 11, 1, 'bachelor', 'Master’s or second-class honours degree in business or commerce.\nNo third division or class.\nComputer skills.'],
    ['Computer Operator (কম্পিউটার অপারেটর)', 'it', 13, 2, 'bachelor', `Honours degree in a science subject.\n${typing(30, 25)}\nMust pass an aptitude test.`],
    ['Upper Division Assistant (উচ্চমান সহকারী)', 'admin', 14, 2, 'bachelor', `Second-class bachelor’s degree.\n${typing(30, 25)}`],
    ['Office Assistant cum Computer Typist (অফিস সহকারী-কাম-কম্পিউটার মুদ্রাক্ষরিক)', 'admin', 16, 3, 'hsc', `HSC with second division.\n${typing(20, 20)}\nWord processing, email and fax.`],
    ['Driver (গাড়িচালক)', 'support', 16, 2, 'ssc', 'SSC or equivalent.\nValid light vehicle driving licence.'],
    ['Office Assistant / Office Sohayok (অফিস সহায়ক)', 'support', 20, 4, 'ssc', 'SSC or equivalent.'],
  ]),

  ...group({
    org: 'Bangladesh Police (বাংলাদেশ পুলিশ)', org_type: 'govt', deadline: '2026-12-26', age_max: 27,
    apply_url: 'https://police.teletalk.com.bd/',
    description: 'The notice does not say how many posts there are. Grade 10 pay starts after one year of training at Sardah. Official notice: https://www.police.gov.bd/en/recruitment_information',
    how_to_apply: 'Apply online by 11:59 pm on 26 December 2026. Fee: Tk 98 to apply, then Tk 223 after passing the physical test.',
  }, [
    ['Cadet Sub-Inspector, Unarmed (ক্যাডেট সাব-ইন্সপেক্টর, নিরস্ত্র)', 'other', 10, null, 'bachelor', 'Bachelor’s degree.\nComputer skills.\nAge 19 to 27 on 1 September 2026 (children of freedom fighters up to 32).\nUnmarried, and a Bangladeshi citizen by birth.\nHeight: men 5 ft 6 in, women 5 ft 4 in.\nMen’s chest: 32 in, 34 in expanded.\nVision 6/6.'],
  ]),

  ...group({
    org: 'Jagannath University (জগন্নাথ বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Dhaka', circular_no: 'জবি/প্রশা-১৩(২)/২০০৮/৯৭৪', deadline: '2027-01-03', age_max: 32,
    apply_url: 'https://www.hrm.erp.jnu.ac.bd/employee_online_application',
    description: 'Re-advertised on 10 December 2026. People who applied under the earlier notices named in the circular need not apply again. Official notice: https://jnu.ac.bd/newsite/noticeview/1',
    how_to_apply: 'Fill in the online form and pay Tk 300 by Nagad or Rocket. The printed form with 5 full sets must reach the Registrar by 4:00 pm on 3 January 2027.',
  }, [
    ['Seminar Assistant (সেমিনার সহকারী)', 'education', 16, 3, 'bachelor', 'Second-class bachelor’s degree.\nNo third class or division.\nOne-year diploma in library science.'],
    ['Office Assistant / Office Sohayok (অফিস সহায়ক)', 'support', 20, 15, 'ssc', 'SSC with second division.\nOne year of relevant experience.', { experience: 1 }],
  ]),
  ...group({
    org: 'Jagannath University (জগন্নাথ বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Dhaka', circular_no: 'জবি/প্রশা-১৩(২)/২০০৮/৯৭৩', deadline: '2027-01-03', age_max: 32, experience: 1,
    apply_url: 'https://www.hrm.erp.jnu.ac.bd/employee_online_application',
    description: 'Circular of 10 December 2026. Official notice: https://jnu.ac.bd/newsite/noticeview/1',
    how_to_apply: 'Fill in the online form and pay Tk 300 by Nagad or Rocket. The printed form with 5 full sets must reach the Registrar by 4:00 pm on 3 January 2027.',
  }, [
    ['Common Room Attendant (এ্যাটেনডেন্ট, কমনরুম)', 'support', 19, 1, 'ssc', 'SSC with second division.\nOne year of relevant experience.'],
    ['Cook (কুক)', 'support', 19, 2, 'ssc', 'SSC with second division.\nOne year of relevant experience.'],
    ['Assistant Cook (সহকারী কুক)', 'support', 19, 2, 'ssc', 'SSC with second division.\nOne year of relevant experience.'],
    ['Bus Helper (বাস হেল্পার)', 'support', 19, 1, 'ssc', 'SSC with second division.\nExperienced people get priority.', { experience: 0 }],
    ['Office Assistant / Office Sohayok, Institute of Modern Languages (অফিস সহায়ক)', 'support', 20, 1, 'ssc', 'SSC with second division.\nOne year of relevant experience.'],
  ]),
  ...group({
    org: 'Jagannath University (জগন্নাথ বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Dhaka', circular_no: 'জবি/প্রশা-১৩/২০০৮ (08/12/2026)', deadline: '2026-12-30',
    apply_url: 'https://www.job.jnu.ac.bd/',
    description: 'One post each for Chinese, Japanese and Spanish at the Institute of Modern Languages. The notice gives no age limit. Official notice: https://jnu.ac.bd/newsite/noticeview/1',
    how_to_apply: 'Fill in the online form and pay Tk 600 by Nagad or Rocket. The printed form with 8 full sets must reach the Registrar by 4:00 pm on 30 December 2026.',
  }, [
    ['Lecturer / Instructor: Chinese, Japanese, Spanish (প্রভাষক/ইন্সট্রাক্টর)', 'education', 9, 3, 'master', 'Honours and master’s in the language, first class or CGPA 3.50 in both.\nFirst division or GPA 4.25 in both SSC and HSC (3.50 for some 2001 to 2003 exams).'],
  ]),

  ...group({
    org: 'Comilla University (কুমিল্লা বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Cumilla', circular_no: 'কু.বি./রেজি./নিয়োগ বিজ্ঞাপন-৪৪৬/২০১২ (10/12/2026)', deadline: '2026-12-31',
    apply_url: 'https://cou.ac.bd/career-job',
    description: 'The notice gives no age limit for teachers. People who applied under the earlier notices named in the circular need not apply again.',
    how_to_apply: 'Apply by post on the university’s own form. 10 sets must reach the Registrar, Comilla University, Kotbari, Cumilla by 5:00 pm on 31 December 2026, with a Tk 200 Janata Bank draft or pay order (Tk 50 for disadvantaged groups).',
  }, [
    ...dept('Assistant Professor', 'সহকারী অধ্যাপক', 6, [['Physics', 'পদার্থবিজ্ঞান', 1], ['Computer Science & Engineering', 'সিএসই', 2]],
      s => `Four-year honours and a master’s in ${s}, CGPA 3.50 in both.\nFirst division or GPA 4.00 in both SSC and HSC.\nThree years as a university lecturer (two with an MPhil, one with a PhD).\nThree published papers, at least one as first author.`, { experience: 3 }),
    ...dept('Lecturer', 'প্রভাষক', 9, [
      ['Economics', 'অর্থনীতি', 2, 'One of the two posts is temporary.'], ['Public Administration', 'লোক প্রশাসন', 1, 'Temporary post.'],
      ['Archaeology', 'প্রত্নতত্ত্ব', 2, 'One of the two posts is temporary.'], ['Management Studies', 'ব্যবস্থাপনা শিক্ষা', 1, 'Temporary post.'],
      ['Marketing', 'মার্কেটিং', 3, 'One of the three posts is temporary.'], ['ICT', 'আইসিটি', 2, 'One of the two posts is temporary.']],
    s => `Four-year honours and a master’s in ${s}, CGPA 3.50 in both.\nFirst division or GPA 4.00 in both SSC and HSC.`),
    ...dept('Lecturer', 'প্রভাষক', 9, [['Chinese Language', 'চাইনিজ ভাষা', 1], ['Japanese Language', 'জাপানিজ ভাষা', 1], ['Arabic Language', 'আরবী ভাষা', 1]],
      s => `International Language Center.\nFour-year honours and a master’s in the subject (${s}), CGPA 3.50 in one and 3.25 in the other.\nFirst division in SSC and HSC, or GPA 4.00 in one and 3.50 in the other.`),
  ]),
  ...group({
    org: 'Comilla University (কুমিল্লা বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Cumilla', circular_no: 'কু.বি./রেজি./নিয়োগ বিজ্ঞাপন-৪৪৬/২০১২ (10/12/2026)', deadline: '2026-12-31', age_max: 32,
    apply_url: 'https://cou.ac.bd/career-job',
    description: 'Age is counted on 31 December 2026. People who applied under the earlier notices named in the circular need not apply again.',
    how_to_apply: 'Apply by post on the university’s own form. It must reach the Registrar, Comilla University, Kotbari, Cumilla by 5:00 pm on 31 December 2026. Send 10 sets, or 8 for the typist, gardener and Office Sohayok posts. Janata Bank draft or pay order: Tk 200; typist Tk 100; gardener and Office Sohayok Tk 50 (Tk 50 for disadvantaged groups).',
  }, [
    ['PS to Vice-Chancellor (পিএস টু ভিসি)', 'admin', 7, 1, 'master', 'Bachelor’s and master’s, at least second class at every level.\nFive years as Section Officer (grade 9) or equal.\nMicrosoft Office.', { age_max: 40, experience: 5 }],
    ['Public Relations Officer (জনসংযোগ কর্মকর্তা)', 'media', 7, 1, 'master', 'Bachelor’s and master’s in mass communication and journalism or a related subject, at least second class at every level.\nFive years as Information Officer (grade 9) or equal.\nMicrosoft Office.', { age_max: 40, experience: 5 }],
    ['Information Officer (ইনফরমেশন অফিসার)', 'media', 9, 1, 'master', 'Bachelor’s and master’s in mass communication and journalism or a related subject, at least second class at every level.\nMicrosoft Office.'],
    ['Estate Officer (এস্টেট অফিসার)', 'admin', 9, 1, 'master', 'Master’s degree, at least second class at every level.\nMicrosoft Office.'],
    ['Audit Officer (অডিট অফিসার)', 'finance', 9, 1, 'master', 'Master’s in commerce, at least second class at every level.\nExperience using Microsoft Office.'],
    ['Assistant Engineer, Electrical (সহকারী প্রকৌশলী, ইলেকট্রিক্যাল)', 'engineering', 9, 1, 'master', 'BSc Engineering and a master’s in the subject, at least second class at every level.\nMicrosoft Office.'],
    ['Development Officer / Procurement Officer (ডেভেলপমেন্ট অফিসার/প্রকিউরমেন্ট অফিসার)', 'admin', 9, 1, 'master', 'Master’s degree, at least second class at every level.\nMicrosoft Office.\nGovernment project, procurement or supply chain experience may get priority.'],
    ['Section Officer (সেকশন অফিসার)', 'admin', 9, 1, 'master', 'Master’s degree, at least second class at every level.\nMicrosoft Office.'],
    ['PA to Vice-Chancellor (পিএ টু ভিসি)', 'admin', 10, 1, 'master', 'Master’s degree, at least second class at every level.\nMicrosoft Office.'],
    ['PA to Treasurer (পিএ টু ট্রেজারার)', 'admin', 10, 1, 'master', 'Master’s degree, at least second class at every level.\nMicrosoft Office.'],
    ['Office Assistant cum Computer Typist, Language Center (অফিস সহকারী কাম কম্পিউটার টাইপিস্ট)', 'admin', 16, 1, 'hsc', `HSC or equivalent, at least second division at every level.\n${typing(40, 30)}`],
    ['Gardener (গার্ডেনার/মালী)', 'support', 19, 1, 'class8', 'Class 8 pass.\nGood health.'],
    ['Office Assistant / Office Sohayok, Language Center (অফিস সহায়ক)', 'support', 20, 1, 'ssc', 'SSC or equivalent with at least second division.'],
  ]),

  ...[
    ['10/2026', '2027-01-04', '4:00 pm on 4 January 2027', '', [
      ['Lecturer, Pharmacy (প্রভাষক, ফার্মেসী)', 'education', 9, 4, 'master', 'Four-year honours and a master’s in Pharmacy.']]],
    ['08/2026', '2026-12-22', '4:00 pm on 22 December 2026', 'Agronomy 2, Soil Science 2, Plant Pathology 2, Entomology 2, Genetics & Plant Breeding 1, Agricultural Chemistry 1, Biochemistry 1. People who applied under notice 06/2026 need not apply again. ', [
      ['Lecturer, Agronomy & Agricultural Extension (প্রভাষক, এগ্রোনমী এন্ড এগ্রিকালচারাল এক্সটেনশন)', 'education', 9, 11, 'master', 'Four-year BSc Ag (Honours) and a master’s in the subject of the post.']]],
    ['07/2026', '2026-12-21', '4:00 pm on 21 December 2026', 'People who applied under notices 06/2015, 15/2023 or 07/2025 need not apply again. ', [
      ['Lecturer, Political Science (প্রভাষক, রাষ্ট্রবিজ্ঞান)', 'education', 9, 2, 'master', 'Four-year honours and a master’s in Political Science.'],
      ['Assistant Professor or Lecturer, Political Science (সহকারী অধ্যাপক/প্রভাষক, রাষ্ট্রবিজ্ঞান)', 'education', null, 3, 'master', 'Four-year honours and a master’s in Political Science.\nAssistant Professor also needs a PhD, one year of university teaching, research or postdoctoral work, and three indexed papers (two as first or corresponding author).\nPay: Assistant Professor Tk 71,000 to 134,000, Lecturer Tk 44,000 to 105,900.', { salary_min: 44000, salary_max: 134000, experience: null }]]],
  ].flatMap(([no, deadline, by, note, posts]) => group({
    org: 'University of Rajshahi (রাজশাহী বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Rajshahi', circular_no: no, deadline, apply_url: 'https://job.ru.ac.bd/',
    description: `Permanent. ${note}The notice gives no age limit.`,
    how_to_apply: `Apply on the university’s job site, then get 6 printed sets to the Registrar by ${by}. The fee is shown on the job site.`,
  }, posts.map(([t, c, g, n, e, r, more]) => [t, c, g, n, e, `${r}\nCGPA 3.50 (or first class) in both degrees.\nPlaced 1st to 7th in both exams; relaxed in one if you came first in the other.`, more]))),
  ...group({
    org: 'University of Rajshahi (রাজশাহী বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Rajshahi', circular_no: '02/2026', deadline: '2026-12-30', apply_url: 'https://job.ru.ac.bd/',
    description: 'Permanent posts in the Engineering Office.',
    how_to_apply: 'Apply on the university’s job site, then send 6 colour copies of the form with your papers to the Registrar by 5:00 pm on 30 December 2026. Fee: Tk 1,500.',
  }, [
    ['Assistant Engineer, Civil (সহকারী প্রকৌশলী, সিভিল)', 'engineering', 9, 2, 'bachelor', 'Bachelor of Engineering (Civil).\nSanitary and plumbing experience is an advantage.\nAge up to 35.', { age_max: 35 }],
    ['Sub-Assistant Engineer, Civil (উপ-সহকারী প্রকৌশলী, সিভিল)', 'engineering', 10, 2, 'diploma', 'Diploma in civil engineering. Higher degrees in the field are also accepted.\nThe notice gives no age limit.'],
    ['Sub-Assistant Engineer, Electrical (উপ-সহকারী প্রকৌশলী, ইলেকট্রিক্যাল)', 'engineering', 10, 1, 'diploma', 'Diploma in electrical engineering. Higher degrees in the field are also accepted.\nThe notice gives no age limit.'],
  ]),

  ...[
    [384, '2026-12-17', '17 December 2026', 'Three permanent and two temporary posts.', ['Lecturer, Meteorology (প্রভাষক, আবহাওয়াবিজ্ঞান)', 'education', 9, 5, 'master', 'Bachelor’s and master’s in Meteorology, Geography and Environment, Disaster Science and Climate Resilience, Applied Mathematics, Chemistry, Physics or Atmospheric Chemistry.']],
    [387, '2026-12-24', '24 December 2026', 'Permanent.', ['Lecturer, Mass Communication & Journalism (প্রভাষক, গণযোগাযোগ ও সাংবাদিকতা)', 'education', 9, 3, 'master', 'Bachelor’s and master’s in Mass Communication and Journalism.']],
    [388, '2026-12-27', '27 December 2026', 'Temporary post.', ['Lecturer, Theatre & Performance Studies (প্রভাষক, থিয়েটার এন্ড পারফরম্যান্স স্টাডিজ)', 'education', 9, 1, 'master', 'Honours and master’s in Theatre and Performance Studies.']],
    [386, '2026-12-29', '29 December 2026', 'Permanent.', ['Lecturer, Sanskrit (প্রভাষক, সংস্কৃত)', 'education', 9, 1, 'master', 'Bachelor’s and master’s in Sanskrit.']],
  ].flatMap(([id, deadline, by, note, [t, c, g, n, e, r]]) => group({
    org: 'University of Dhaka (ঢাকা বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Dhaka', circular_no: `jobs.du.ac.bd/${id}`, deadline, apply_url: `https://jobs.du.ac.bd/job_details/${id}`,
    description: `${note} The notice gives no age limit.`,
    how_to_apply: `Apply on paper, on the form from the Registrar’s office. 8 copies must reach the Registrar by ${by}, with a Tk 750 pay order or bank draft. The notice gives no closing time. If you have a job, apply through your employer.`,
  }, [[t, c, g, n, e, `${r}\nFirst class or CGPA 3.50 in both degrees.\nFirst division or GPA 4.25 in both SSC and HSC.`]])),
  ...[
    [382, '2026-12-21', 'Permanent.', 'Apply on paper, on the Tk 50 form from the Registrar’s office. 8 copies must reach the Registrar (room 203) by 21 December 2026, with a Tk 750 pay order or bank draft. The notice gives no closing time.',
      ['Security Officer, Estate Office (সিকিউরিটি অফিসার)', 'support', 9, 1, 'master', 'Master’s degree, CGPA 3.00 of 4.\nSecond division or GPA 3.50 in SSC and HSC.\nSix months of computer training.\nAge up to 32.', { age_max: 32 }]],
    [385, '2026-12-22', 'The notice gives no age limit.', 'Apply on paper, on the Tk 50 form from the Registrar’s office. 8 copies must reach the Registrar (room 203) by 22 December 2026, with a Tk 1,000 pay order or bank draft. The notice gives no closing time.',
      ['Deputy Director, Students Counselling & Guidance (উপ-পরিচালক, ছাত্র-নির্দেশনা ও পরামর্শদান)', 'admin', 4, 1, 'master', 'Master’s degree, at least second class.\nNo third division or class.\n14 years as an officer in grade 9 or above (10 for internal candidates).\nOne-year computer diploma.', { experience: 14 }]],
    [389, '2027-02-14', 'Permanent. The notice gives no age limit.', 'Apply on paper, on the form from the Registrar’s office. 11 copies must reach the Director, Institute of Social Welfare and Research, by 14 February 2027, with a Tk 1,000 pay order or bank draft. The notice gives no closing time.',
      ['Professor, Institute of Social Welfare and Research (অধ্যাপক, সমাজকল্যাণ ও গবেষণা)', 'education', 3, 2, 'master', 'PhD in Social Welfare or Social Work.\n12 years of university teaching.\n12 research papers in indexed or quality journals with DOI.', { experience: 12 }]],
  ].flatMap(([id, deadline, description, how_to_apply, post]) => group({
    org: 'University of Dhaka (ঢাকা বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Dhaka', circular_no: `jobs.du.ac.bd/${id}`, deadline, apply_url: `https://jobs.du.ac.bd/job_details/${id}`, description, how_to_apply,
  }, [post])),

  ...group({
    org: 'Chattogram Veterinary and Animal Sciences University (CVASU)', org_type: 'govt', district: 'Chattogram', circular_no: 'সিভাসু/রেজি:/সংস্থাপন/নি.বি.-৫৮৩(পার্ট-১)/২০২৫/২৩৮৪', deadline: '2026-12-31', age_max: 32,
    apply_url: 'https://cvasu.ac.bd/job-list',
    description: 'For the International Language Center. Age must be 18 to 32 on 31 December 2026.',
    how_to_apply: 'Apply by post or courier only; hand delivery is not accepted. 3 sets must reach the Registrar, CVASU, Chattogram-4225 by 5:00 pm on 31 December 2026, with a Janata Bank draft or pay order: Tk 100 for the typist post, Tk 50 for Office Sohayok.',
  }, [
    ['Office Assistant cum Computer Typist (অফিস সহকারী কাম কম্পিউটার টাইপিস্ট)', 'admin', 16, 1, 'hsc', `HSC or equivalent, no third division.\nSix months of computer training from a government institution.\n${typing(30, 20)}`],
    ['Office Assistant / Office Sohayok (অফিস সহায়ক)', 'support', 20, 1, 'ssc', 'SSC or equivalent, no third division.'],
  ]),

  ...group({
    org: 'Meherpur University (মেহেরপুর বিশ্ববিদ্যালয়)', org_type: 'govt', district: 'Meherpur', circular_no: 'মেবি/রেজি/প্রশাসন/২০২৬/৩৩৭', deadline: '2027-01-13', age_max: 32,
    apply_url: 'https://www.mum.ac.bd/news-events-notices/6',
    description: 'Permanent. The notice gives only the grade; the pay shown is the national scale for that grade.',
    how_to_apply: 'Use the form on the university’s website. It must reach the Registrar, 4120 College Road, Meherpur Sadar, Meherpur-7100, by hand or post, during office hours by 13 January 2027. Teachers: 10 sets and Tk 1,000. Others: 5 sets, and Tk 700 for grade 9, Tk 600 for grade 10, Tk 500 for grades 16 to 20. Pay through Sonali Bank, as set out in the notice.',
  }, [
    ...dept('Associate Professor', 'সহযোগী অধ্যাপক', 4, [['Computer Science & Engineering', 'সিএসই', 1], ['English', 'ইংরেজি', 1]],
      s => `Four-year honours and a master’s in ${s}, CGPA 3.50 or first class in both.\n12 years of university teaching, 7 as Assistant Professor (9 and 6 with an MPhil, 7 and 4 with a PhD).\nSix published papers.\nNo third division or class.\nThe notice gives no age limit.`, { age_max: null, experience: 12 }),
    ...dept('Assistant Professor', 'সহকারী অধ্যাপক', 6, [['Computer Science & Engineering', 'সিএসই', 1], ['English', 'ইংরেজি', 1]],
      s => `Four-year honours and a master’s in ${s}, CGPA 3.50 or first class in both.\nThree years as a university lecturer (two with an MPhil, one with a PhD).\nThree published papers, at least one as first author.\nNo third division or class.\nThe notice gives no age limit.`, { age_max: null, experience: 3 }),
    ...dept('Lecturer', 'প্রভাষক', 9, [['Computer Science & Engineering', 'সিএসই', 2], ['English', 'ইংরেজি', 2]],
      s => `Four-year honours and a master’s in ${s}, CGPA 3.50 in both.\nNo third division or class.`),
    ['Section Officer (সেকশন অফিসার)', 'admin', 9, 1, 'master', 'Bachelor’s and master’s, at least second class or CGPA 2.50 at every level.\nMicrosoft Office.'],
    ['Accounts Officer (হিসাবরক্ষণ কর্মকর্তা)', 'finance', 9, 1, 'master', 'Bachelor’s and master’s in commerce or business administration, at least second class or CGPA 2.50 at every level.\nMicrosoft Office.'],
    ['Administrative Officer (প্রশাসনিক কর্মকর্তা)', 'admin', 10, 2, 'master', 'Bachelor’s and master’s, at least second class or CGPA 2.50 at every level.\nMicrosoft Office.'],
    ['Office Assistant cum Computer Typist (অফিস সহকারী কাম কম্পিউটার টাইপিস্ট)', 'admin', 16, 2, 'hsc', `HSC, at least second division or GPA 2.50 at every level.\n${typing(30, 20)}\nMicrosoft Office.`],
    ['Lab Attendant (ল্যাব এটেনডেন্ট)', 'technician', 18, 1, 'hsc', 'HSC in science or equivalent.\nTraining or trade course certificate in the subject.'],
    ['Office Assistant / Office Sohayok (অফিস সহায়ক)', 'support', 20, 3, 'ssc', 'SSC or equivalent.\nTraining certificate where it applies.'],
  ]),
];
