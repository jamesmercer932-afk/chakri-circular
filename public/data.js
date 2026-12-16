// Shared by the browser and the server. Each entry: key -> [English, Bangla].
export const DIVISIONS = {
  Dhaka: ['Dhaka', 'ঢাকা', { Dhaka: 'ঢাকা', Faridpur: 'ফরিদপুর', Gazipur: 'গাজীপুর', Gopalganj: 'গোপালগঞ্জ', Kishoreganj: 'কিশোরগঞ্জ', Madaripur: 'মাদারীপুর', Manikganj: 'মানিকগঞ্জ', Munshiganj: 'মুন্সিগঞ্জ', Narayanganj: 'নারায়ণগঞ্জ', Narsingdi: 'নরসিংদী', Rajbari: 'রাজবাড়ী', Shariatpur: 'শরীয়তপুর', Tangail: 'টাঙ্গাইল' }],
  Chattogram: ['Chattogram', 'চট্টগ্রাম', { Bandarban: 'বান্দরবান', Brahmanbaria: 'ব্রাহ্মণবাড়িয়া', Chandpur: 'চাঁদপুর', Chattogram: 'চট্টগ্রাম', "Cox's Bazar": 'কক্সবাজার', Cumilla: 'কুমিল্লা', Feni: 'ফেনী', Khagrachhari: 'খাগড়াছড়ি', Lakshmipur: 'লক্ষ্মীপুর', Noakhali: 'নোয়াখালী', Rangamati: 'রাঙ্গামাটি' }],
  Rajshahi: ['Rajshahi', 'রাজশাহী', { Bogura: 'বগুড়া', Chapainawabganj: 'চাঁপাইনবাবগঞ্জ', Joypurhat: 'জয়পুরহাট', Naogaon: 'নওগাঁ', Natore: 'নাটোর', Pabna: 'পাবনা', Rajshahi: 'রাজশাহী', Sirajganj: 'সিরাজগঞ্জ' }],
  Khulna: ['Khulna', 'খুলনা', { Bagerhat: 'বাগেরহাট', Chuadanga: 'চুয়াডাঙ্গা', Jashore: 'যশোর', Jhenaidah: 'ঝিনাইদহ', Khulna: 'খুলনা', Kushtia: 'কুষ্টিয়া', Magura: 'মাগুরা', Meherpur: 'মেহেরপুর', Narail: 'নড়াইল', Satkhira: 'সাতক্ষীরা' }],
  Barishal: ['Barishal', 'বরিশাল', { Barguna: 'বরগুনা', Barishal: 'বরিশাল', Bhola: 'ভোলা', Jhalokati: 'ঝালকাঠি', Patuakhali: 'পটুয়াখালী', Pirojpur: 'পিরোজপুর' }],
  Sylhet: ['Sylhet', 'সিলেট', { Habiganj: 'হবিগঞ্জ', Moulvibazar: 'মৌলভীবাজার', Sunamganj: 'সুনামগঞ্জ', Sylhet: 'সিলেট' }],
  Rangpur: ['Rangpur', 'রংপুর', { Dinajpur: 'দিনাজপুর', Gaibandha: 'গাইবান্ধা', Kurigram: 'কুড়িগ্রাম', Lalmonirhat: 'লালমনিরহাট', Nilphamari: 'নীলফামারী', Panchagarh: 'পঞ্চগড়', Rangpur: 'রংপুর', Thakurgaon: 'ঠাকুরগাঁও' }],
  Mymensingh: ['Mymensingh', 'ময়মনসিংহ', { Jamalpur: 'জামালপুর', Mymensingh: 'ময়মনসিংহ', Netrokona: 'নেত্রকোনা', Sherpur: 'শেরপুর' }],
};
export const DISTRICTS = { 'All Bangladesh': ['All Bangladesh', 'সমগ্র বাংলাদেশ'] };
export const DIVISION_OF = {};
for (const [div, [, , list]] of Object.entries(DIVISIONS))
  for (const [en, bn] of Object.entries(list)) { DISTRICTS[en] = [en, bn]; DIVISION_OF[en] = div; }

export const ORG_TYPES = {
  govt: ['Government', 'সরকারি'], private: ['Private company', 'বেসরকারি'],
  bank: ['Bank', 'ব্যাংক'], ngo: ['NGO', 'এনজিও'],
};
export const CATEGORIES = {
  engineering: ['Engineering', 'প্রকৌশল'], it: ['IT & Software', 'আইটি ও সফটওয়্যার'],
  finance: ['Banking & Accounts', 'ব্যাংকিং ও হিসাব'], education: ['Teaching & Education', 'শিক্ষকতা ও শিক্ষা'],
  health: ['Medical & Health', 'চিকিৎসা ও স্বাস্থ্য'], garments: ['Garments & Textile', 'গার্মেন্টস ও টেক্সটাইল'],
  sales: ['Sales & Marketing', 'সেলস ও মার্কেটিং'], admin: ['Admin & HR', 'প্রশাসন ও মানবসম্পদ'],
  development: ['Development & Field work', 'উন্নয়ন ও মাঠকর্ম'], service: ['Customer Service', 'গ্রাহক সেবা'],
  technician: ['Technician & Production', 'টেকনিশিয়ান ও উৎপাদন'], support: ['Driver, Security & Support', 'চালক, নিরাপত্তা ও সহায়ক'],
  media: ['Design & Media', 'ডিজাইন ও মিডিয়া'], agriculture: ['Agriculture', 'কৃষি'], other: ['Other', 'অন্যান্য'],
};
export const EMPLOYMENT = {
  full: ['Full time', 'পূর্ণকালীন'], part: ['Part time', 'খণ্ডকালীন'],
  contract: ['Contract', 'চুক্তিভিত্তিক'], intern: ['Internship', 'ইন্টার্নশিপ'],
};
export const EDUCATION = {
  see: ['See circular', 'বিজ্ঞপ্তি দেখুন'], any: ['Any', 'যেকোনো'], class8: ['Class 8 pass', 'অষ্টম শ্রেণি'], ssc: ['SSC or equivalent', 'এসএসসি বা সমমান'],
  hsc: ['HSC or equivalent', 'এইচএসসি বা সমমান'], diploma: ['Diploma', 'ডিপ্লোমা'],
  bachelor: ["Bachelor's", 'স্নাতক'], master: ["Master's", 'স্নাতকোত্তর'],
};
// "Today" is always the date in Bangladesh, wherever the server or visitor is.
export const todayBD = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
