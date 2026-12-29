import { longDate, rupees } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import type { First } from '../core/moneyNow.ts';
import type { Lang } from '../core/types.ts';
import { mr } from './words.ts';
import { inEvery } from './every.ts';

/** The four facts at the top of Home, and what is behind each of them. */
const en = {
  bank: 'In the bank',
  card: 'On your card',
  cards: 'On your cards',
  /** Under the bank's number: who said it and when. */
  told: (bank: string, when: string) => (bank ? `${bank}, ${when}` : `You said, ${when}`),
  worked: (when: string) => `Counted from ${when}`,
  banks: (n: number) => `${n} banks`,
  due: (n: number, when: string) => `${rupees(n)} due ${when}`,
  was: (n: number, when: string) => `${rupees(n)} was due ${when}`,
  paid: 'Bill is paid',
  month: 'Bought this month',
  add: 'Add it once',
  addNote: 'Then I keep count',
  free: 'Free to save',
  short: 'Short this month',
  needs: 'Add your balance to see what’s free',
  spend: 'Left to spend',
  over: 'Over your budgets',
  first: (month: string) => `To spend in ${month}`,
  today: 'today', yesterday: 'yesterday',
  sheet: {
    bank: 'in the bank', card: 'on your card', free: 'free to save', short: 'short this month',
    quiet: 'It doesn’t send a balance',
    ask: 'What does your bank app show now?', save: 'Save', fix: 'Correct it', put: 'Add',
    private: 'Read from your bank’s messages, on this phone only.',
    late: 'If you have paid it, this goes away when the bank says so.',
    kept: { card: 'Kept for your card', coming: 'Kept for what renews', budgets: 'Kept for your budgets', goal: (name: string) => `Kept for ${name}` },
    elsewhere: 'Turn off if it’s in another account',
    ifNothing: 'If nothing else comes up this month.',
    cut: 'Slowing one budget down is the quickest way back.',
    give: (n: number, name: string) => `Put ${rupees(n)} towards ${name}`, gave: (n: number, name: string) => `${rupees(n)} is for ${name} now`,
    gift: 'Free money', goal: 'Choose something to save for',
  },
  /** The page with every account on it. */
  page: {
    title: 'Your money', bank: 'Bank account', card: 'Credit card', none: 'No balance yet',
    next: 'Leaves next', bill: (bank: string) => `${/card/i.test(bank) ? bank : `${bank} card`} bill`, soon: ['Today', 'Tomorrow'] as [string, string], inDays: (n: number) => `In ${n} days`, late: 'Was due',
    then: 'After these you have', short: 'More needed for these', see: 'See what leaves', quiet: 'Nothing I know of leaves here in the next month.',
    lately: 'Paid lately', more: 'Show more',
    due: (n: number, when: string) => `${rupees(n)} is due ${when}`, was: (n: number, when: string) => `${rupees(n)} was due ${when}`,
    covers: 'Your bank covers it.', lacks: (n: number) => `Your bank needs ${rupees(n)} more by then.`,
    paying: 'If you pay', interest: 'Interest', all: 'All of it', nothing: 'None', least: (n: number) => `Only the ${rupees(n)} minimum`, about: (n: number) => `About ${rupees(n)}`,
    rate: 'At the usual 3.5% a month, plus tax.',
    paid: 'Your bill is paid', paidNote: 'Nothing to do until the next one.', noBill: 'I haven’t seen a bill for this card yet',
    onNext: 'Goes on the next bill', month: 'Bought this month', nothingYet: 'Nothing bought since the bill.',
    limit: 'Limit left', good: (p: number) => `${p}% used. Under 30% helps your credit score.`, high: (p: number) => `${p}% used. Over 30% can lower your credit score.`,
    owed: 'Owed in all', of: (i: number, n: number) => `${i} of ${n}`,
  },
  /** Answers to "how much is in my bank?" */
  said: {
    told: (bank: string, when: string) => (bank ? `${bank} said so on ${when}.` : `You told me on ${when}.`),
    worked: (bank: string, when: string) => `Counted from what ${bank || 'you'} said on ${when}, less what you paid since.`,
    due: (n: number, when: string) => `${rupees(n)} of it is due on ${when}.`, noBill: 'No bill is waiting to be paid.',
    noCard: 'I haven’t seen a card', noCardText: 'It appears here once your bank writes about one.',
    noBalance: 'I don’t know your balance yet', noBalanceText: 'Your bank hasn’t sent one. Add it once, and I’ll keep count.',
    kept: (goal?: string) => `This stays after your card bill, renewals${goal ? `, budgets and ${goal}` : ' and budgets'}.`,
    aside: (n: number) => `${rupees(n)} kept aside`, freeNow: (n: number) => `${rupees(n)} free`,
    open: 'Add it',
  },
  /** On Home, while a bill is close. `has` is what is in the bank, when that is known. */
  task: { title: (bill: string, when: string) => `${bill} is due ${when}`, body: (n: number, has?: number) => `${rupees(n)}${has === undefined ? ' in all' : has < n ? `, and your bank has ${rupees(has)}` : ', and your bank covers it'}.`, see: 'See the bill' },
  /** Why something new has to wait, though its budget has room: a title and the two amounts behind it. */
  needed: {
    bill: ['Your card bill comes first.', (n: number, has: number, when: string, late: boolean) => `${rupees(n)} ${late ? 'was' : 'is'} due on ${when}, and your bank has ${rupees(has)}.`],
    card: ['What’s on your card comes first.', (n: number, has: number) => `${rupees(n)} is on your card, and your bank has ${rupees(has)}.`],
    coming: ['What leaves this month comes first.', (n: number, has: number) => `${rupees(n)} still leaves your bank this month, and it has ${rupees(has)}.`],
    bank: ['Your bank doesn’t have that much.', (_: number, has: number) => `It has ${rupees(has)} now.`],
  } as Record<First['what'], [title: string, text: (n: number, has: number, when: string, late: boolean) => string]>,
  nudge: { title: (n: number, when: string) => `Card bill of ${rupees(n)}, due ${when}`, body: 'Pay all of it and no interest is added.' },
};
export type AccountCopy = typeof en;

const hi: AccountCopy = {
  bank: 'बैंक में', card: 'कार्ड पर', cards: 'कार्डों पर',
  told: (bank, when) => (bank ? `${bank}, ${when}` : `आपने बताया, ${when}`),
  worked: (when) => `${when} से हिसाब`,
  banks: (n) => `${n} बैंक`,
  due: (n, when) => `${when} तक ${rupees(n)}`,
  was: (n, when) => `${rupees(n)} ${when} तक थे`,
  paid: 'बिल भर दिया', month: 'इस महीने खरीदा',
  add: 'एक बार लिखें', addNote: 'आगे हिसाब मैं रखूँगी',
  free: 'बचा सकते हैं', short: 'इस महीने कम', needs: 'कितना बचेगा, देखने के लिए बैलेंस लिखें',
  spend: 'खर्च के लिए बाकी', over: 'बजट से ज़्यादा', first: (month) => `${month} में खर्च के लिए`,
  today: 'आज', yesterday: 'कल',
  sheet: {
    bank: 'बैंक में', card: 'कार्ड पर', free: 'बचा सकते हैं', short: 'इस महीने कम',
    quiet: 'यह बैलेंस नहीं भेजता',
    ask: 'बैंक ऐप अभी कितना दिखाता है?', save: 'सेव करें', fix: 'ठीक करें', put: 'जोड़ें',
    private: 'बैंक के मैसेज से, सिर्फ़ इसी फ़ोन पर पढ़ा।',
    late: 'भर दिया है तो बैंक का मैसेज आते ही यह हट जाएगा।',
    kept: { card: 'कार्ड के लिए अलग', coming: 'कटने वाले पेमेंट के लिए', budgets: 'आपके बजट के लिए', goal: (name) => `${name} के लिए` },
    elsewhere: 'पैसे दूसरे खाते में हैं तो बंद करें',
    ifNothing: 'अगर इस महीने और कोई खर्च न आए।',
    cut: 'किसी एक बजट पर ज़रा रुकना सबसे आसान रास्ता है।',
    give: (n, name) => `${rupees(n)} ${name} में डालें`, gave: (n, name) => `${rupees(n)} अब ${name} के लिए हैं`,
    gift: 'बचे हुए पैसे', goal: 'किसी चीज़ के लिए बचाना शुरू करें',
  },
  page: {
    title: 'आपके पैसे', bank: 'बैंक खाता', card: 'क्रेडिट कार्ड', none: 'बैलेंस अभी नहीं',
    next: 'आगे कटेंगे', bill: (bank) => `${/card/i.test(bank) ? bank : `${bank} कार्ड`} का बिल`, soon: ['आज', 'कल'], inDays: (n) => `${n} दिन में`, late: 'तारीख़ निकल गई',
    then: 'इनके बाद बचेंगे', short: 'इनके लिए और चाहिए', see: 'क्या कटेगा, देखें', quiet: 'अगले एक महीने में यहाँ से कुछ कटता नहीं दिखता।',
    lately: 'हाल के पेमेंट', more: 'और दिखाएँ',
    due: (n, when) => `${when} तक ${rupees(n)} भरने हैं`, was: (n, when) => `${when} तक ${rupees(n)} भरने थे`,
    covers: 'बैंक में इतने पैसे हैं।', lacks: (n) => `तब तक बैंक में ${rupees(n)} और चाहिए।`,
    paying: 'अगर भरें', interest: 'ब्याज', all: 'पूरा बिल', nothing: 'नहीं लगेगा', least: (n) => `सिर्फ़ मिनिमम ${rupees(n)}`, about: (n) => `करीब ${rupees(n)}`,
    rate: 'आम तौर पर 3.5% महीना, और उस पर टैक्स।',
    paid: 'बिल भर दिया है', paidNote: 'अगले बिल तक कुछ नहीं करना है।', noBill: 'इस कार्ड का बिल अभी नहीं दिखा',
    onNext: 'अगले बिल में आएगा', month: 'इस महीने खरीदा', nothingYet: 'बिल के बाद कुछ नहीं खरीदा।',
    limit: 'लिमिट बाकी', good: (p) => `${p}% इस्तेमाल। 30% से कम रहे तो क्रेडिट स्कोर अच्छा रहता है।`, high: (p) => `${p}% इस्तेमाल। 30% से ज़्यादा हो तो क्रेडिट स्कोर घट सकता है।`,
    owed: 'कुल बकाया', of: (i, n) => `${n} में से ${i}`,
  },
  said: {
    told: (bank, when) => (bank ? `${bank} ने ${when} को बताया था।` : `आपने ${when} को बताया था।`),
    worked: (bank, when) => `${bank ? `${bank} ने` : 'आपने'} ${when} को जो बताया, उसमें से बाद के पेमेंट घटाकर।`,
    due: (n, when) => `${when} तक इसमें से ${rupees(n)} भरने हैं।`, noBill: 'भरने के लिए कोई बिल नहीं है।',
    noCard: 'अभी कोई कार्ड नहीं दिखा', noCardText: 'बैंक कार्ड के बारे में लिखेगा, तो यहाँ दिखेगा।',
    noBalance: 'बैलेंस अभी पता नहीं', noBalanceText: 'बैंक ने अभी नहीं भेजा है। एक बार लिख दें, आगे हिसाब मैं रखूँगी।',
    kept: (goal) => `कार्ड, कटने वाले पेमेंट${goal ? `, बजट और ${goal}` : ' और बजट'} के पैसे अलग रखने के बाद।`,
    aside: (n) => `${rupees(n)} अलग रखे`, freeNow: (n) => `${rupees(n)} बचा सकते हैं`,
    open: 'लिखें',
  },
  task: { title: (bill, when) => `${bill} ${when} भरना है`, body: (n, has) => `${rupees(n)}${has === undefined ? '' : has < n ? `, और बैंक में ${rupees(has)} हैं` : ', बैंक में इतने हैं'}।`, see: 'बिल देखें' },
  needed: {
    bill: ['पहले कार्ड का बिल।', (n, has, when, late) => `${rupees(n)} ${when} तक भरने ${late ? 'थे' : 'हैं'}, और बैंक में ${rupees(has)} हैं।`],
    card: ['पहले कार्ड के पैसे।', (n, has) => `कार्ड पर ${rupees(n)} हैं, और बैंक में ${rupees(has)}।`],
    coming: ['पहले इस महीने के पेमेंट।', (n, has) => `इस महीने अभी ${rupees(n)} और कटेंगे, और बैंक में ${rupees(has)} हैं।`],
    bank: ['बैंक में इतने पैसे नहीं हैं।', (_, has) => `अभी ${rupees(has)} हैं।`],
  },
  nudge: { title: (n, when) => `कार्ड का बिल ${rupees(n)}, ${when} तक`, body: 'पूरा भरें, तो ब्याज नहीं लगेगा।' },
};

const mrCopy: AccountCopy = {
  bank: 'बँकेत', card: 'कार्डवर', cards: 'कार्डांवर',
  told: (bank, when) => (bank ? `${bank}, ${when}` : `तुम्ही सांगितलं, ${when}`),
  worked: (when) => `${mr(when, 'पासून')} हिशोब`,
  banks: (n) => `${n} बँका`,
  due: (n, when) => `${mr(when, 'पर्यंत')} ${rupees(n)}`,
  was: (n, when) => `${rupees(n)} ${mr(when, 'पर्यंत')} होते`,
  paid: 'बिल भरलं', month: 'या महिन्यात घेतलं',
  add: 'एकदा लिहा', addNote: 'पुढचा हिशोब मी ठेवेन',
  free: 'वाचवता येतील', short: 'या महिन्यात कमी', needs: 'किती वाचेल ते बघायला बॅलन्स लिहा',
  spend: 'खर्चासाठी बाकी', over: 'बजेटपेक्षा जास्त', first: (month) => `${mr(month, 'मध्ये')} खर्चासाठी`,
  today: 'आज', yesterday: 'काल',
  sheet: {
    bank: 'बँकेत', card: 'कार्डवर', free: 'वाचवता येतील', short: 'या महिन्यात कमी',
    quiet: 'ही बँक बॅलन्स पाठवत नाही',
    ask: 'बँक ॲप आता किती दाखवतं?', save: 'सेव्ह करा', fix: 'दुरुस्त करा', put: 'जोडा',
    private: 'बँकेच्या मेसेजमधून, फक्त याच फोनवर वाचलं.',
    late: 'भरलं असेल तर बँकेचा मेसेज आल्यावर हे निघून जाईल.',
    kept: { card: 'कार्डसाठी वेगळे', coming: 'कापल्या जाणाऱ्या पेमेंटसाठी', budgets: 'तुमच्या बजेटसाठी', goal: (name) => `${mr(name, 'साठी')}` },
    elsewhere: 'पैसे दुसऱ्या खात्यात असतील तर बंद करा',
    ifNothing: 'या महिन्यात आणखी खर्च आला नाही तर.',
    cut: 'एका बजेटवर जरा थांबणं हा सगळ्यात सोपा मार्ग आहे.',
    give: (n, name) => `${rupees(n)} ${mr(name, 'साठी')} ठेवा`, gave: (n, name) => `${rupees(n)} आता ${mr(name, 'साठी')} आहेत`,
    gift: 'उरलेले पैसे', goal: 'कशासाठी तरी बचत सुरू करा',
  },
  page: {
    title: 'तुमचे पैसे', bank: 'बँक खातं', card: 'क्रेडिट कार्ड', none: 'बॅलन्स अजून नाही',
    next: 'पुढे कापले जातील', bill: (bank) => (/card/i.test(bank) ? `${bank} चं बिल` : `${bank} कार्डचं बिल`), soon: ['आज', 'उद्या'], inDays: (n) => `${n} दिवसांत`, late: 'तारीख गेली',
    then: 'यानंतर उरतील', short: 'यांच्यासाठी आणखी हवेत', see: 'काय जाईल ते बघा', quiet: 'पुढच्या महिन्यात इथून काही कापलं जाईल असं दिसत नाही.',
    lately: 'अलीकडची पेमेंट्स', more: 'आणखी दाखवा',
    due: (n, when) => `${mr(when, 'पर्यंत')} ${rupees(n)} भरायचे आहेत`, was: (n, when) => `${mr(when, 'पर्यंत')} ${rupees(n)} भरायचे होते`,
    covers: 'बँकेत इतके पैसे आहेत.', lacks: (n) => `तोपर्यंत बँकेत आणखी ${rupees(n)} हवेत.`,
    paying: 'जर भरलं', interest: 'व्याज', all: 'पूर्ण बिल', nothing: 'लागणार नाही', least: (n) => `फक्त मिनिमम ${rupees(n)}`, about: (n) => `सुमारे ${rupees(n)}`,
    rate: 'साधारण 3.5% महिना, आणि त्यावर कर.',
    paid: 'बिल भरलं आहे', paidNote: 'पुढच्या बिलापर्यंत काही करायचं नाही.', noBill: 'या कार्डचं बिल अजून दिसलं नाही',
    onNext: 'पुढच्या बिलात येईल', month: 'या महिन्यात घेतलं', nothingYet: 'बिलानंतर काही घेतलं नाही.',
    limit: 'लिमिट बाकी', good: (p) => `${p}% वापरली. 30% पेक्षा कमी असेल तर क्रेडिट स्कोर चांगला राहतो.`, high: (p) => `${p}% वापरली. 30% पेक्षा जास्त असेल तर क्रेडिट स्कोर कमी होऊ शकतो.`,
    owed: 'एकूण बाकी', of: (i, n) => `${n} पैकी ${i}`,
  },
  said: {
    told: (bank, when) => (bank ? `${bank} ने ${mr(when, 'ला')} सांगितलं होतं.` : `तुम्ही ${mr(when, 'ला')} सांगितलं होतं.`),
    worked: (bank, when) => `${bank ? `${bank} ने` : 'तुम्ही'} ${mr(when, 'ला')} जे सांगितलं, त्यातून नंतरची पेमेंट्स वजा करून.`,
    due: (n, when) => `${mr(when, 'पर्यंत')} त्यातले ${rupees(n)} भरायचे आहेत.`, noBill: 'भरायचं कोणतंही बिल नाही.',
    noCard: 'अजून कार्ड दिसलं नाही', noCardText: 'बँकेने कार्डबद्दल लिहिलं की इथे दिसेल.',
    noBalance: 'बॅलन्स अजून माहीत नाही', noBalanceText: 'बँकेने अजून पाठवलेला नाही. एकदा लिहा, पुढचा हिशोब मी ठेवेन.',
    kept: (goal) => `कार्ड, कापली जाणारी पेमेंट्स${goal ? `, बजेट्स आणि ${goal}` : ' आणि बजेट्स'} यांचे पैसे वेगळे ठेवल्यावर.`,
    aside: (n) => `${rupees(n)} बाजूला ठेवले`, freeNow: (n) => `${rupees(n)} वाचवता येतील`,
    open: 'लिहा',
  },
  task: { title: (bill, when) => `${bill} ${when} भरायचं आहे`, body: (n, has) => `${rupees(n)}${has === undefined ? '' : has < n ? `, आणि बँकेत ${rupees(has)} आहेत` : ', बँकेत तेवढे आहेत'}.`, see: 'बिल बघा' },
  needed: {
    bill: ['आधी कार्डचं बिल.', (n, has, when, late) => `${rupees(n)} ${mr(when, 'पर्यंत')} भरायचे ${late ? 'होते' : 'आहेत'}, आणि बँकेत ${rupees(has)} आहेत.`],
    card: ['आधी कार्डचे पैसे.', (n, has) => `कार्डवर ${rupees(n)} आहेत, आणि बँकेत ${rupees(has)}.`],
    coming: ['आधी या महिन्याची पेमेंट्स.', (n, has) => `या महिन्यात अजून ${rupees(n)} जातील, आणि बँकेत ${rupees(has)} आहेत.`],
    bank: ['बँकेत तेवढे पैसे नाहीत.', (_, has) => `आता ${rupees(has)} आहेत.`],
  },
  nudge: { title: (n, when) => `कार्डचं बिल ${rupees(n)}, ${mr(when, 'पर्यंत')}`, body: 'पूर्ण भरलं तर व्याज लागत नाही.' },
};

export const accountCopy = inEvery<AccountCopy>('accountCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });

/** What comes first, in the person's language. The text names a balance, so it is never sent to be read aloud. */
export function firstWords(f: First, lang: Lang, now: Date): { title: string; text: string } {
  const [title, text] = accountCopy[lang].needed[f.what];
  return { title, text: text(f.amount, f.has, f.due ? longDate(new Date(`${f.due}T00:00:00`), lang) : '', !!f.due && f.due < dayKey(now)) };
}
