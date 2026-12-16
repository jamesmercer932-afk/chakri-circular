// Bank, company, NGO and UN jobs, each read on the employer's own career site on 16 December 2026.
const modhumoti = {
  org: 'Modhumoti Bank PLC', org_type: 'bank', deadline: '2026-12-21', employment: 'full', education: 'bachelor',
  how_to_apply: 'Register and apply on the bank’s career portal by 21 December 2026.',
};
const brac = {
  org: 'BRAC', org_type: 'ngo', employment: 'full',
};
const bracApply = day => `Apply on BRAC’s career site by ${day} December 2026. BRAC does not charge any recruitment fee.`;
const undp = {
  org: 'UNDP Bangladesh', org_type: 'ngo', district: 'Dhaka', category: 'admin', employment: 'contract', education: 'ssc', deadline: '2026-12-23',
  how_to_apply: 'Apply on the UNDP careers portal. The closing time shown is on 23 December 2026, so apply a day early. UNDP does not charge any recruitment fee.',
};
const unicef = {
  org: 'UNICEF Bangladesh', org_type: 'ngo', district: "Cox's Bazar", employment: 'contract', education: 'bachelor',
};

export default [
  {
    ...modhumoti, title: 'Human Resources Officer (EO – FAVP)', category: 'admin', district: 'Dhaka', experience: 3,
    description: 'Handle disciplinary cases, grievances, HR compliance and audits, deal with regulators and employee court cases, and write HR policy. Based at Head Office.',
    requirements: 'Bachelor’s degree in any subject, with no third class or division.\nLLB (Hons) and LLM preferred.\n3 to 10 years’ experience in a bank.\nAge 28 or above.\nKnowledge of Bangladesh labour law and rules.\nFresh candidates and candidates with a break in service need not apply.',
    apply_url: 'https://career.modhumotibank.net/JobCircular/JobDetails?jobId=T6Y0m01e0qEZRy5Q2laMpA==',
  },
  {
    ...modhumoti, title: 'Head of Loan Recovery Division (AVP – SVP)', category: 'finance', district: 'All Bangladesh', vacancies: 1, experience: 10,
    description: 'Lead the bank’s loan recovery: set strategy to cut bad loans, supervise the recovery teams, oversee legal action and collateral, and report to senior management. The notice does not give a job location.',
    requirements: 'Bachelor’s degree in any subject, with no third class.\n10 to 16 years’ experience in a scheduled commercial bank, including at least 5 years leading loan recovery.',
    apply_url: 'https://career.modhumotibank.net/JobCircular/JobDetails?jobId=8EMAZ/3hqYJfuXyVujuBLg==',
  },
  {
    title: 'Senior Associate, Fund Management', org: 'IDLC Asset Management Limited', org_type: 'private', category: 'finance', district: 'Dhaka', employment: 'full', education: 'bachelor', deadline: '2026-12-19',
    description: 'Help manage investment portfolios, analyse the economy and capital market, and prepare reports for clients and management. Salary is negotiable.',
    requirements: 'Bachelor’s degree, preferably in Finance and Economics.\n1 to 2 years in investment research or portfolio management. Recent graduates are also encouraged to apply.\nStrong financial analysis, valuation and Excel skills.\nCFA Level I or above preferred.',
    how_to_apply: 'Apply on the IDLC career site by 19 December 2026.', apply_url: 'https://apps.idlc.com/career#/jobsDetails/2215',
  },
  {
    title: 'Sales and Business Development Coordinator (MENA)', org: 'Brain Station 23', org_type: 'private', category: 'sales', district: 'Dhaka', employment: 'full', vacancies: 1, education: 'bachelor', experience: 2, deadline: '2026-12-27',
    description: 'Be the Dhaka contact for the company’s Middle East and North Africa team: coordinate requests, help prepare proposals, research possible clients, keep the CRM up to date and run email campaigns. Permanent, on-site, Monday to Friday, 11 am to 8 pm.',
    requirements: 'Bachelor’s degree in any subject; BBA or MBA preferred.\n2 to 3 years in sales support, business development, presales or sales coordination.\nStrong spoken and written English.\nStrong MS Office skills and practical use of AI tools.',
    how_to_apply: 'Apply on the company’s career page by 27 December 2026.', apply_url: 'https://brainstation-23.easy.jobs/sales-and-business-development-coordinator-mena',
  },
  {
    title: 'Senior Field Assistant', org: 'icddr,b', org_type: 'ngo', circular_no: 'Internal#162/2026', category: 'health', district: 'Dhaka', employment: 'contract', vacancies: 100, education: 'hsc', experience: 3, salary_min: 33397, salary_max: 33397, deadline: '2026-12-24',
    description: 'Visit field sites for a vaccine and immunity study, get consent from participants, collect data and samples, and keep study records. Short-term contract of 6 months, which may be extended. Pay is consolidated, with festival bonuses and health insurance.',
    requirements: 'HSC or equivalent.\nAt least 3 years’ experience in a relevant field.\nBangladeshi nationals only.',
    how_to_apply: 'Apply on the icddr,b career site by 24 December 2026. The reference number says “Internal”, but the notice is listed under national opportunities and does not limit it to current staff. icddr,b does not charge any recruitment fee.',
    apply_url: 'https://career.icddrb.org/vacancy-preview/32320',
  },
  {
    ...brac, title: 'Officer, Sales (BRAC Fisheries)', category: 'sales', district: 'All Bangladesh', education: 'bachelor', experience: 1, deadline: '2026-12-31',
    description: 'Survey fish farmers, find new customers and markets, visit clients, support dealers and report on sales and competitors.',
    requirements: 'Bachelor’s or master’s in Fisheries, Zoology or any subject, with at least second division or class in all exams.\nAt least 1 year of experience.\nAge, education and experience may be relaxed for strong candidates.',
    how_to_apply: bracApply(31), apply_url: 'https://careers.brac.net/jobs/officer-sales-brac-fisheries-3231?bulk=false',
  },
  {
    ...brac, title: 'Junior Sector Specialist, PDS (BRAC Seed and Agro Enterprise)', category: 'agriculture', district: 'All Bangladesh', education: 'bachelor', deadline: '2026-12-26',
    description: 'Set up and supervise crop trials and demonstration plots with farmers, collect field data, give technical advice and survey the seed market. Salary is negotiable.',
    requirements: 'BSc (Hons) in Agriculture, Agronomy, Soil Science, Plant Breeding, Entomology, Plant Pathology, Seed Technology or a related subject, with CGPA 2.50 or second class in all exams.\nExperience in a similar field is preferred but not required.\nBangladeshi nationals only.',
    how_to_apply: bracApply(26), apply_url: 'https://careers.brac.net/jobs/junior-sector-specialist-pds-brac-seed-and-agro-enterprise-3226?bulk=false',
  },
  {
    ...brac, title: 'Machine Operator (Aarong Dairy)', category: 'technician', district: 'Gazipur', education: 'diploma', experience: 1, deadline: '2026-12-26',
    description: 'Set up, run and maintain milk packing machines at the factory in Gazipur Sadar, control packaging loss and breakdowns, and keep the floor clean and safe. Salary is negotiable.',
    requirements: 'Diploma in Electrical, Mechanical or Power, with CGPA 2.50 or second division in all exams.\nAt least 1 year of experience.\nMust work shifts, including nights.',
    how_to_apply: bracApply(26), apply_url: 'https://careers.brac.net/jobs/machine-operator-aarong-dairy-3224?bulk=false',
  },
  {
    ...brac, title: 'Sales Associate, Aarong (Inside Dhaka)', category: 'sales', district: 'Dhaka', education: 'see', deadline: '2026-12-24',
    description: 'Help customers at Aarong outlets in Dhaka, give product information, handle payments at the till and manage the back store.',
    requirements: 'Good communication and customer service skills.\nMust work morning and evening shifts.\nThe notice does not state education or experience.',
    how_to_apply: bracApply(24), apply_url: 'https://careers.brac.net/jobs/sales-associate-inside-dhaka-3056?bulk=true',
  },
  {
    ...brac, title: 'Office Assistant, Climate and Environmental Innovation Programme', category: 'admin', district: 'Dhaka', employment: 'contract', education: 'ssc', deadline: '2026-12-22',
    description: 'Run the day-to-day work of the Savar field office: visitors, files, letters, supplies, meetings and basic data entry. Project contract to 30 June 2027, which may be extended.',
    requirements: 'At least SSC.\n1 year of office or record-keeping experience preferred.\nBangladeshi nationals only.',
    how_to_apply: bracApply(22), apply_url: 'https://careers.brac.net/jobs/office-assistant-climate-and-environmental-innovation-programme-3233?bulk=false',
  },
  {
    ...undp, title: 'Project Support Assistant (NPSA-4)', circular_no: '38491',
    description: 'Administrative and finance support for a UNDP governance project. One-year contract.',
    requirements: 'Secondary education with at least 4 years of relevant experience, or a bachelor’s degree with 1 year.\nExperience in finance, accounting, administration or procurement.\nFluent English and Bangla.',
    apply_url: 'https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38491',
  },
  {
    ...undp, title: 'Project Assistant, Documentation & Reporting (NPSA-5)', circular_no: '38492',
    description: 'Documentation, reporting and meeting support for a UNDP governance project. One-year contract.',
    requirements: 'Secondary education with at least 5 years of relevant experience, or a bachelor’s degree with 2 years.\nExperience in reporting, documentation and knowledge management.\nFluent English and Bangla.',
    apply_url: 'https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38492',
  },
  {
    ...unicef, title: 'Education Officer, Early Childhood Education & Assessment (NO-1)', circular_no: '00139620', category: 'education', experience: 1, deadline: '2026-12-29',
    description: 'Plan, support and monitor early childhood education with government, partners and the Rohingya community. Temporary appointment of 364 days.',
    requirements: 'Bachelor’s degree in education, educational assessment, social sciences or a related field.\nAt least 1 year in education programme planning, management or research.\nFluent English and Bangla.',
    how_to_apply: 'Apply on the UNICEF careers site by 11:55 pm on 29 December 2026.',
    apply_url: 'https://jobs.unicef.org/jobs/education-officer-early-childhood-education-assessment-no-1-temporary-appointment-364-days-cox-s-bazaar-bangladesh-asia-and-pacific-region-eapr-00139620-bangladesh',
  },
  {
    ...unicef, title: 'Construction Engineer (NO-2)', circular_no: '00139638', category: 'engineering', experience: 2, deadline: '2026-12-22',
    description: 'Supervise and check the quality of building, repair and maintenance work for UNICEF facilities in the refugee camps and host community. Temporary appointment of 364 days.',
    requirements: 'Bachelor’s degree in Civil Engineering, Architecture, Construction Engineering or a related field.\nAt least 2 years of relevant experience.\nExperience in project monitoring, site supervision and quality assurance.\nGood English and Bangla.',
    how_to_apply: 'Apply on the UNICEF careers site by 11:55 pm on 22 December 2026.',
    apply_url: 'https://jobs.unicef.org/jobs/construction-engineer-no-2-ta-364-days-00139638-cox-s-bazaar-bangladesh-apr-bangladesh',
  },
];
