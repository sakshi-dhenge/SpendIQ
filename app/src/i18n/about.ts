import type { BillKind, Fact, Question } from '../core/about.ts';
import { longDate, rupees } from '../core/format.ts';
import type { Category, Lang } from '../core/types.ts';
import { coachCopy } from './coach.ts';
import { categoryWords } from './words.ts';

/** What the coach asks, why it asks, and how each fact reads on the "What I know about you" page. */
type Line = { title: string; why: string };
type AboutCopy = {
  ask: {
    goal: Line; goalWhy: Line; payday: Line; bill: Line; shoeSize: Line; card: Line; quiet: Line;
    pack: (item: string) => Line; splits: (category: string) => Line; worth: (item: string) => Line;
  };
  bills: Record<BillKind, string>;
  fact: {
    goal: (name: string, amount?: string, by?: string) => string;
    goalWhy: (why: string) => string;
    payday: (day: number) => string;
    lastDay: string;
    pay: (amount: string) => string;
    bill: (what: string, amount: string, day?: number) => string;
    quiet: (from: string, to: string) => string;
    hour: (h: number) => string;
    shoeSize: (n: string) => string;
    pack: (item: string, size: string) => string;
    units: { g: string; ml: string; pc: string; kg: string; l: string };
    card: (bank: string, kind: 'credit' | 'debit') => string;
    worth: (item: string, yes: boolean) => string;
    splits: (category: string, n: number) => string;
    afterPayday: (percent: number) => string;
    small: (amount: string) => string;
    skipper: (category: Category | undefined) => string;
  };
  from: {
    said: (date: string) => string;
    chose: (date: string) => string;
    corrected: (date: string) => string;
    answers: (n: number, of: number, yes: boolean) => string;
    payments: (n: number, of: number) => string;
  };
};

export const nth = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
const hour12 = (h: number) => h % 12 || 12;

const en: AboutCopy = {
  ask: {
    goal: { title: 'What are you saving for?', why: 'I’ll show what each purchase does to it.' },
    goalWhy: { title: 'Who or what is this for?', why: 'It helps me remind you why you started.' },
    payday: { title: 'When does your salary come?', why: 'So I know how long this money has to last.' },
    bill: { title: 'What has to be paid every month?', why: 'So I never count your rent as money to spend.' },
    shoeSize: { title: 'What’s your shoe size?', why: 'I’ll only show pairs you can buy.' },
    card: { title: 'Which bank cards do you use?', why: 'Bank names are enough. I’ll look for offers that work for you.' },
    quiet: { title: 'When should I stay quiet?', why: 'I won’t send anything in those hours.' },
    pack: (x) => ({ title: `Which pack of ${x} do you usually buy?`, why: 'So I compare the same thing in every shop.' }),
    splits: (x) => ({ title: `Is this all yours, or do you share ${x}?`, why: 'If you share, I’ll count only your part.' }),
    worth: (x) => ({ title: `${x}: worth it?`, why: 'I’ll learn what to leave alone.' }),
  },
  bills: { rent: 'Rent', emi: 'EMI', family: 'Money for home', sip: 'SIP', insurance: 'Insurance' },
  fact: {
    goal: (name, amount, by) => `You’re saving${amount ? ` ${amount}` : ''} for ${name}${by ? `, by ${by}` : ''}`,
    goalWhy: (why) => `Your goal, in your words: “${why}”`,
    payday: (d) => `Your salary comes on the ${nth(d)}`,
    lastDay: 'Your salary comes on the last working day',
    pay: (n) => `You take home ${n} a month`,
    bill: (what, n, d) => `${what}: ${n} a month${d ? `, on the ${nth(d)}` : ''}`,
    quiet: (a, b) => `I stay quiet from ${a} to ${b}`,
    hour: (h) => `${hour12(h)} ${h < 12 ? 'am' : 'pm'}`,
    shoeSize: (n) => `Your shoe size is ${n}`,
    pack: (item, size) => `You usually buy ${item} in ${size}`,
    units: { g: 'g', ml: 'ml', pc: 'pieces', kg: 'kg', l: 'litre' },
    card: (bank, kind) => `You have ${/^([AEFHILMNORSX][A-Z]+|[aeio].*)$/.test(bank) || /^[AEIO]/.test(bank) ? 'an' : 'a'} ${bank} ${kind} card`,
    worth: (item, yes) => (yes ? `${item} is worth it to you` : `${item} usually isn’t worth it to you`),
    splits: (category, n) => (n === 1 ? `You buy ${category} just for yourself` : `${n} of you share ${category}`),
    afterPayday: (p) => `${p}% of your spending is in the week after payday`,
    small: (n) => `Payments under ₹200 added up to ${n} in 30 days`,
    skipper: (c) => coachCopy['en-IN'].traits.skipper(c && categoryWords('en-IN', c)),
  },
  from: {
    said: (d) => `You told me on ${d}`,
    chose: (d) => `You chose this on ${d}`,
    corrected: (d) => `You corrected this on ${d}`,
    answers: (n, of, yes) => `You said ${yes ? 'yes' : 'no'} ${n} times out of ${of}`,
    payments: (n, of) => `I noticed this from ${n} of ${of} payments`,
  },
};

const hi: AboutCopy = {
  ask: {
    goal: { title: 'किस चीज़ के लिए बचाना है?', why: 'हर खर्च से उस पर क्या असर होगा, यह दिखाऊँगी।' },
    goalWhy: { title: 'यह किसके लिए है, या किसके साथ?', why: 'ज़रूरत पड़ने पर याद दिलाऊँगी कि शुरुआत क्यों की थी।' },
    payday: { title: 'सैलरी किस तारीख को आती है?', why: 'इससे पता चलेगा कि पैसे कितने दिन चलाने हैं।' },
    bill: { title: 'हर महीने क्या-क्या देना ही होता है?', why: 'ताकि किराए के पैसे कभी खर्च के लिए न गिने जाएँ।' },
    shoeSize: { title: 'आपके जूते का साइज़ क्या है?', why: 'वही जूते दिखाऊँगी जो आपके साइज़ में मिल रहे हों।' },
    card: { title: 'आपके पास किन बैंकों के कार्ड हैं?', why: 'सिर्फ़ बैंक का नाम काफ़ी है। आपके काम के ऑफ़र ढूँढूँगी।' },
    quiet: { title: 'किस समय चुप रहूँ?', why: 'उन घंटों में कोई मैसेज नहीं आएगा।' },
    pack: (x) => ({ title: `${x} का कौन सा पैक आता है?`, why: 'ताकि हर दुकान में एक ही चीज़ का दाम मिलाऊँ।' }),
    splits: (x) => ({ title: `${x} का यह खर्च सिर्फ़ आपका है, या मिलकर किया?`, why: 'मिलकर किया हो तो सिर्फ़ आपका हिस्सा गिनूँगी।' }),
    worth: (x) => ({ title: `${x}: पैसे वसूल हुए?`, why: 'इससे पता चलेगा कि किस खर्च पर टोकना नहीं है।' }),
  },
  bills: { rent: 'किराया', emi: 'किस्त', family: 'घर के लिए', sip: 'निवेश की किस्त', insurance: 'बीमा' },
  fact: {
    goal: (name, amount, by) => `${name} के लिए ${amount ? `${amount} ` : ''}बचाना है${by ? `, ${by} तक` : ''}`,
    goalWhy: (why) => `लक्ष्य, आपके शब्दों में: “${why}”`,
    payday: (d) => `सैलरी ${d} तारीख को आती है`,
    lastDay: 'सैलरी महीने के आख़िरी कामकाजी दिन आती है',
    pay: (n) => `हर महीने हाथ में ${n} आते हैं`,
    bill: (what, n, d) => `${what}: हर महीने ${n}${d ? `, ${d} तारीख को` : ''}`,
    quiet: (a, b) => `${a} से ${b} तक कोई मैसेज नहीं`,
    hour: (h) => `${h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'} ${hour12(h)} बजे`,
    shoeSize: (n) => `जूते का साइज़ ${n} है`,
    pack: (item, size) => `${item} का ${size} वाला पैक आता है`,
    units: { g: 'ग्राम', ml: 'मिली', pc: 'पीस', kg: 'किलो', l: 'लीटर' },
    card: (bank, kind) => `${bank} का ${kind === 'credit' ? 'क्रेडिट' : 'डेबिट'} कार्ड है`,
    worth: (item, yes) => (yes ? `${item} आपके लिए पैसे वसूल है` : `${item} से अक्सर पैसे वसूल नहीं होते`),
    splits: (category, n) => (n === 1 ? `${category} का खर्च सिर्फ़ आपका है` : `${category} का खर्च ${n} लोगों में बँटता है`),
    afterPayday: (p) => `${p}% खर्च सैलरी के बाद वाले हफ़्ते में होता है`,
    small: (n) => `30 दिन में ₹200 से छोटे पेमेंट मिलकर ${n} हुए`,
    skipper: (c) => coachCopy['hi-IN'].traits.skipper(c && categoryWords('hi-IN', c)),
  },
  from: {
    said: (d) => `${d} को आपने बताया`,
    chose: (d) => `${d} को आपने चुना`,
    corrected: (d) => `${d} को आपने सुधारा`,
    answers: (n, of, yes) => `${of} में से ${n} बार आपने ${yes ? 'हाँ' : 'ना'} कहा`,
    payments: (n, of) => `${of} पेमेंट में से ${n} से पता चला`,
  },
};

const mr: AboutCopy = {
  ask: {
    goal: { title: 'कशासाठी पैसे साठवायचे आहेत?', why: 'प्रत्येक खर्चाचा त्यावर काय परिणाम होतो ते दाखवेन.' },
    goalWhy: { title: 'हे कोणासाठी आहे, किंवा कोणासोबत?', why: 'सुरुवात का केली होती, ते योग्य वेळी आठवण करून देईन.' },
    payday: { title: 'पगार कोणत्या तारखेला येतो?', why: 'म्हणजे पैसे किती दिवस पुरवायचे ते कळेल.' },
    bill: { title: 'दर महिन्याला काय काय द्यावंच लागतं?', why: 'म्हणजे भाड्याचे पैसे कधीच खर्चासाठी धरले जाणार नाहीत.' },
    shoeSize: { title: 'तुमच्या बुटांचा साइझ काय आहे?', why: 'तुमच्या साइझमध्ये मिळणारेच बूट दाखवेन.' },
    card: { title: 'तुमच्याकडे कोणत्या बँकांची कार्डं आहेत?', why: 'फक्त बँकेचं नाव पुरेसं आहे. तुमच्या उपयोगाच्या ऑफर शोधेन.' },
    quiet: { title: 'कोणत्या वेळी शांत राहायचं?', why: 'त्या वेळेत एकही मेसेज येणार नाही.' },
    pack: (x) => ({ title: `${x}: नेहमी कोणता पॅक घेता?`, why: 'म्हणजे प्रत्येक दुकानात त्याच वस्तूची किंमत तपासता येईल.' }),
    splits: (x) => ({ title: `${x}: सगळं तुमचं, की मिळून घेता?`, why: 'मिळून घेत असाल तर फक्त तुमचा वाटा धरेन.' }),
    worth: (x) => ({ title: `${x}: पैसे वसूल झाले का?`, why: 'म्हणजे कोणत्या खर्चाला अडवायचं नाही ते कळेल.' }),
  },
  bills: { rent: 'भाडं', emi: 'कर्जाचा हप्ता', family: 'घरासाठी', sip: 'गुंतवणुकीचा हप्ता', insurance: 'विमा' },
  fact: {
    goal: (name, amount, by) => `ध्येय: ${name}${amount ? `, ${amount}` : ''}${by ? `, ${by} पर्यंत` : ''}`,
    goalWhy: (why) => `ध्येय, तुमच्या शब्दांत: “${why}”`,
    payday: (d) => `पगार ${d} तारखेला येतो`,
    lastDay: 'पगार महिन्याच्या शेवटच्या कामाच्या दिवशी येतो',
    pay: (n) => `दर महिन्याला हातात ${n} येतात`,
    bill: (what, n, d) => `${what}: दर महिन्याला ${n}${d ? `, ${d} तारखेला` : ''}`,
    quiet: (a, b) => `${a} ते ${b} एकही मेसेज नाही`,
    hour: (h) => `${h < 4 ? 'रात्री' : h < 12 ? 'सकाळी' : h < 16 ? 'दुपारी' : h < 20 ? 'संध्याकाळी' : 'रात्री'} ${hour12(h)}`,
    shoeSize: (n) => `बुटांचा साइझ ${n} आहे`,
    pack: (item, size) => `${item}: नेहमी ${size}चा पॅक घेता`,
    units: { g: 'ग्रॅम', ml: 'मिली', pc: 'नग', kg: 'किलो', l: 'लिटर' },
    card: (bank, kind) => `${bank} चं ${kind === 'credit' ? 'क्रेडिट' : 'डेबिट'} कार्ड आहे`,
    worth: (item, yes) => (yes ? `${item}: तुमच्यासाठी पैसे वसूल` : `${item}: बहुतेक वेळा पैसे वसूल वाटत नाहीत`),
    splits: (category, n) => (n === 1 ? `${category}: हा खर्च फक्त तुमचा आहे` : `${category}: हा खर्च ${n} जणांत वाटला जातो`),
    afterPayday: (p) => `${p}% खर्च पगारानंतरच्या आठवड्यात होतो`,
    small: (n) => `30 दिवसांत ₹200 पेक्षा लहान पेमेंट्स मिळून ${n} झाली`,
    skipper: (c) => coachCopy['mr-IN'].traits.skipper(c && categoryWords('mr-IN', c)),
  },
  from: {
    said: (d) => `${d} रोजी तुम्ही सांगितलं`,
    chose: (d) => `${d} रोजी तुम्ही निवडलं`,
    corrected: (d) => `${d} रोजी तुम्ही दुरुस्त केलं`,
    answers: (n, of, yes) => `${of} पैकी ${n} वेळा तुम्ही ${yes ? 'हो' : 'नाही'} म्हणालात`,
    payments: (n, of) => `${of} पैकी ${n} ${n === 1 ? 'पेमेंटवरून' : 'पेमेंट्सवरून'} कळलं`,
  },
};

export const aboutCopy: Record<Lang, AboutCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };

/** Adds the year once a date is far enough away to be mistaken for this year's. */
export const goalDate = (by: string, from: Date, lang: Lang) => {
  const d = new Date(`${by}T00:00:00`);
  return `${longDate(d, lang)}${d.getTime() - from.getTime() > 300 * 86_400_000 ? ` ${d.getFullYear()}` : ''}`;
};

const nameOf = (lang: Lang, id: string, categories: Category[]) => {
  const c = categories.find((k) => k.id === id);
  return c ? categoryWords(lang, c)[lang === 'hi-IN' ? 'owner' : 'inline'] : id;
};

export function questionLine(q: Question, lang: Lang, categories: Category[]): Line {
  const t = aboutCopy[lang].ask;
  const about = q.subject ?? '';
  switch (q.key) {
    case 'pack': case 'worth': return t[q.key](about);
    case 'splits': return t.splits(nameOf(lang, about, categories));
    case 'pay': case 'habit': throw new Error(`${q.key} is never asked`);
    default: return t[q.key];
  }
}

/** One fact as a sentence about the person. Counts and amounts only, never a judgement of who they are. */
export function factLine(f: Fact, lang: Lang, categories: Category[]): string {
  const t = aboutCopy[lang].fact;
  switch (f.key) {
    case 'goal': return t.goal(f.value.name, f.value.amount && rupees(f.value.amount) || undefined, f.value.by && goalDate(f.value.by, new Date(f.at), lang));
    case 'goalWhy': return t.goalWhy(f.value);
    case 'payday': return f.value === 'last' ? t.lastDay : t.payday(f.value);
    case 'pay': return t.pay(rupees(f.value));
    case 'bill': return t.bill(aboutCopy[lang].bills[f.subject as BillKind] ?? f.subject, rupees(f.value.amount), f.value.day);
    case 'quiet': return t.quiet(t.hour(f.value.from), t.hour(f.value.to));
    case 'shoeSize': return t.shoeSize(f.value);
    case 'pack': {
      const { amount, unit } = f.value;
      const big = unit !== 'pc' && amount >= 1000;
      return t.pack(f.subject, `${big ? amount / 1000 : amount} ${t.units[big ? (unit === 'g' ? 'kg' : 'l') : unit]}`);
    }
    case 'card': return t.card(f.subject, f.value);
    case 'worth': return t.worth(f.subject, f.value === 'yes');
    case 'splits': return t.splits(nameOf(lang, f.subject, categories), f.value);
    case 'habit': {
      const traits = coachCopy[lang].traits;
      if (f.subject === 'late_orders') return (f.value.share ?? 0) > 0.5 ? traits.mostlyLate : traits.late;
      if (f.subject === 'weekend_shopper') return traits.weekend;
      if (f.subject === 'after_payday') return t.afterPayday(Math.round((f.value.share ?? 0) * 100));
      if (f.subject === 'small_spends') return t.small(rupees(f.value.amount ?? 0));
      return t.skipper(categories.find((c) => c.id === f.value.categoryId));
    }
  }
}

/** Where a fact came from, shown under it. */
export function sourceLine(f: Fact, lang: Lang): string {
  const t = aboutCopy[lang].from;
  const on = longDate(new Date(f.at), lang);
  if (f.from !== 'noticed') return f.corrected ? t.corrected(on) : t[f.from](on);
  const [n, of] = [f.events ?? 0, f.outOf ?? f.events ?? 0];
  if (f.key === 'worth') return t.answers(n, of, f.value === 'yes');
  const traits = coachCopy[lang].traits;
  // Most of the money can sit in a few payments, so late orders show rupees as well as the count.
  if (f.key === 'habit' && f.subject === 'late_orders' && f.value.amount && f.value.share) return traits.lateWhy(f.value.amount, Math.round(f.value.amount / f.value.share), n, of);
  if (f.subject === 'weekend_shopper') return traits.weekendWhy(n, of);
  if (f.subject === 'good_at_skipping') return traits.skipperWhy(n, of);
  return t.payments(n, of);
}
