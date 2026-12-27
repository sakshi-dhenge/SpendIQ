import { rupees } from '../core/format.ts';
import type { Category, Lang } from '../core/types.ts';
import { categoryWords, mr, type CategoryWords } from './words.ts';

type Copy = {
  budget: (cat: string) => string;
  daysToGo: (n: number) => string;
  over: string;
  /** "₹140 for today". */
  forToday: (amount: string) => string;
  /** The same words alone, beside the large amount. */
  today: string;
  /** "₹840 for 6 days". */
  forDays: (n: number, days: number) => string;
  notToday: string;
  buying: string;
  listening: string;
  /** Marks the built-in voice, so nobody mistakes it for their own. */
  sampleVoice: string;
  ask: string;
  thinking: string;
  cancel: string;
  done: string;
  type: string;
  /** Shown above the text box when the microphone couldn't help. */
  micOff: string;
  missed: string;
  speakAgain: string;
  whichBudget: string;
  typeHint: string;
  howMuch: string;
  /** The first block of the days. */
  todayLabel: string;
  /** What the purchase is, in days of this budget. */
  daysOf: (days: number, w: CategoryWords) => string;
  moreThanToday: (share: number) => string;
  overBy: (n: number, w: CategoryWords) => string;
  question: string;
  planned: string;
  felt: string;
  /** What each coming day would have, against what it has now. */
  perDayTill: (n: number, lastDay: number, was?: number) => string;
  leftAfter: (n: number) => string;
  yourCall: string;
  worthIt: string;
  closer: (goal: string, by: { days: number; done: boolean; amount: number }) => [string, string, string];
  /** After a skip. The money is in one place, and they choose which. */
  where: string;
  sooner: (days: number, amount: number) => string;
  /** What a budget still has, in the same words whichever place the money goes to. */
  stays: (left: number, w: CategoryWords) => string;
  /** The day after they closed the shop without buying: what waiting is worth. */
  tomorrow: (n: number) => string;
  upFrom: (n: number) => string;
  /** On a day with money set aside for something. */
  setAside: string;
  /** The same in the bubble, where there is little room. */
  aside: string;
  enjoyPlan: string;
  itsPlanned: (n: number) => string;
  overPlan: (n: number) => string;
  goesBack: (n: number, w: CategoryWords) => string;
  /** Instead of buying a treat now. */
  saveFor: (day: string) => string;
  dayIs: (day: string) => string;
  fromMonth: (month: string) => string;
  skip: (n: number) => string;
  skipIt: string;
  wait: string;
  buyIt: string;
  fits: string;
  leftToday: (n: number) => string;
  /** "₹9,750 of ₹22,500". */
  goalHolds: (n: number, target: number) => string;
  goalDone: (goal: string) => string;
  nearer: (n: number, goal: string) => string;
  /** After a skip with no goal to move. Without `w` that budget is already over, so nothing stays in it. */
  kept: (n: number, w?: CategoryWords) => string;
  simulated: string;
  undo: string;
  stay: string;
  leaveApp: string;
  enjoy: string;
  onPlan: (perDay: number) => string;
  stillToday: (n: number) => string;
  askAt: (time: string) => string;
  onList: string;
  /** The learned habit, said when it matters: as they are about to order. */
  lateHabit: string;
  nowOver: (cat: string, n: number) => string;
  coverFrom: (cat: string) => string;
  covered: (cat: string) => string;
  /** What the coach says aloud. Amounts are in words a voice reads well. */
  spoken: (a: { item: string; fits: boolean; days: number; overBy: number; leftToday: number }) => string;
};

/** Translates the built-in names, in the form that goes in front of "budget". A name the user typed is left alone. */
export const nameIn = (lang: Lang, k: Category) => categoryWords(lang, k).owner;

const half = (n: number) => n % 1 !== 0;
const enDays = (n: number) => `${Math.floor(n) || ''}${half(n) ? '½' : ''} ${n > 1 ? 'days' : 'day'}`;
const hiDays = (n: number) => (n === 1.5 ? 'डेढ़ दिन' : n === 2.5 ? 'ढाई दिन' : `${half(n) ? 'साढ़े ' : ''}${Math.floor(n)} दिन`);
/** The form that goes before what the days are of. */
const mrDays = (n: number) => (n === 1 ? '1 दिवसाचे' : n === 1.5 ? 'दीड दिवसाचे' : n === 2.5 ? 'अडीच दिवसांचे' : `${half(n) ? 'साडे ' : ''}${Math.floor(n)} दिवसांचे`);
const nth = (n: number) => `${n}${n === 31 ? 'st' : 'th'}`;

export const momentCopy: Record<Lang, Copy> = {
  'en-IN': {
    budget: (x) => `${x} budget`,
    daysToGo: (n) => (n === 1 ? 'Last day' : `${n} days to go`),
    over: 'over',
    forToday: (x) => `${x} for today`,
    today: 'for today',
    forDays: (n, d) => (d === 1 ? 'Last day of the month' : `${rupees(n)} for ${d} days`),
    notToday: 'Not today',
    buying: 'I’m buying',
    listening: 'Listening',
    sampleVoice: 'Sample voice',
    ask: 'What are you buying, and for how much?',
    thinking: 'One second',
    cancel: 'Cancel',
    done: 'Done',
    type: 'Type instead',
    micOff: 'The microphone is off, so type it here.',
    missed: 'I didn’t catch that. Say it again or type it.',
    speakAgain: 'Say it',
    whichBudget: 'Which budget is this from?',
    typeHint: 'Biryani, 500',
    howMuch: 'How much is it?',
    todayLabel: 'Today',
    daysOf: (n, w) => `That’s ${enDays(n)} of ${w.inline === 'groceries' ? 'grocery' : w.inline} money.`,
    moreThanToday: (n) => `That’s more than today’s ${rupees(n)}.`,
    overBy: (n, w) => `That’s ${rupees(n)} over your ${w.budgetOf}.`,
    question: 'Planned, or just felt like it?',
    planned: 'Planned',
    felt: 'Just felt like it',
    perDayTill: (n, d, was) => `${rupees(n)} a day till the ${nth(d)}${was ? `, not ${rupees(was)}` : ''}.`,
    leftAfter: (n) => `Leaves ${rupees(n)} for the month.`,
    yourCall: 'You planned this one, so it’s your call.',
    worthIt: 'You usually find this worth it, so it’s your call.',
    closer: (g, { days, done, amount }) => done ? [`Skip it, and ${g} can be `, 'fully saved', '.'] : days ? [`Skip it, and ${g} can come `, `${days} ${days === 1 ? 'day' : 'days'} closer`, '.'] : [`Skip it, and ${g} can be `, `${rupees(amount)} closer`, '.'],
    where: 'Where should it go?',
    sooner: (days, n) => (days ? `${days} ${days === 1 ? 'day' : 'days'} sooner.` : `${rupees(n)} closer.`),
    stays: (n, w) => `${rupees(n)} stays ${w.for}.`,
    tomorrow: (n) => `Tomorrow has ${rupees(n)}.`,
    upFrom: (n) => `Up from ${rupees(n)}, because today’s money is still here.`,
    setAside: 'set aside for today',
    aside: 'set aside',
    enjoyPlan: 'You planned this, so enjoy it.',
    itsPlanned: (n) => `It’s planned. ${rupees(n)} is set aside.`,
    overPlan: (n) => `${rupees(n)} more than you set aside.`,
    goesBack: (n, w) => `${rupees(n)} goes back to ${w.inline}.`,
    saveFor: (d) => `Save it for ${d}`,
    dayIs: (d) => `${d} it is.`,
    fromMonth: (m) => `It comes out of ${m}’s money.`,
    skip: (n) => `Skip it, keep ${rupees(n)}`,
    skipIt: 'Skip it',
    wait: 'Ask me tomorrow',
    buyIt: 'Buy it',
    fits: 'Fits today.',
    leftToday: (n) => (n > 0 ? `${rupees(n)} left for today after this.` : 'This uses up today’s amount.'),
    goalHolds: (n, t) => `${rupees(n)} of ${rupees(t)}`,
    goalDone: (g) => `${g} is fully saved.`,
    nearer: (n, g) => `${rupees(n)} closer to ${g}.`,
    kept: (n, w) => (w ? `${rupees(n)} stays in your ${w.budgetOf}.` : `${rupees(n)} not spent.`),
    simulated: 'Simulated. No real money moved.',
    undo: 'Undo',
    stay: 'Stay here',
    leaveApp: 'Leave the app',
    enjoy: 'Enjoy it.',
    onPlan: (n) => `${rupees(n)} a day from tomorrow keeps you on plan.`,
    stillToday: (n) => (n > 0 ? `You still have ${rupees(n)} for today.` : 'That was today’s amount. Tomorrow starts fresh.'),
    askAt: (x) => `I’ll ask you tomorrow at ${x}.`,
    onList: 'It’s on your list till then.',
    lateHabit: 'Most of your food money goes after 8 pm.',
    nowOver: (x, n) => `${x} is ${rupees(n)} over now.`,
    coverFrom: (x) => `Cover it from ${x}`,
    covered: (x) => `${x} covers it. Your month is on plan.`,
    spoken: (a) =>
      a.fits
        ? `${a.item} fits today.${a.leftToday > 0 ? ` You’ll have ${a.leftToday} rupees left for today.` : ''}`
        : `${a.overBy > 0 ? `That’s ${a.overBy} rupees over your budget.` : a.days > 1 ? `That’s ${Math.floor(a.days)}${half(a.days) ? ' and a half' : ''} days of money.` : 'That’s more than today’s amount.'} Did you plan it, or did you just feel like it?`,
  },
  'hi-IN': {
    budget: (x) => `${x} का बजट`,
    daysToGo: (n) => (n === 1 ? 'आख़िरी दिन' : `${n} दिन बाकी`),
    over: 'ज़्यादा',
    forToday: (x) => `आज के लिए ${x}`,
    today: 'आज के लिए',
    forDays: (n, d) => (d === 1 ? 'महीने का आख़िरी दिन' : `${d} दिन के लिए ${rupees(n)}`),
    notToday: 'आज नहीं',
    buying: 'कुछ लेना है',
    listening: 'सुन रहे हैं',
    sampleVoice: 'नमूना आवाज़',
    ask: 'क्या ले रहे हैं, और कितने का?',
    thinking: 'एक सेकंड',
    cancel: 'रहने दें',
    done: 'हो गया',
    type: 'लिखकर बताएँ',
    micOff: 'माइक बंद है, यहाँ लिख दें।',
    missed: 'ठीक से सुन नहीं पाए। फिर से बोलें या लिख दें।',
    speakAgain: 'बोलकर बताएँ',
    whichBudget: 'यह किस बजट से है?',
    typeHint: 'बिरयानी, 500',
    howMuch: 'कितने का है?',
    todayLabel: 'आज',
    daysOf: (n, w) => `यह ${hiDays(n)} के ${w.owner} का पैसा है।`,
    moreThanToday: (n) => `यह आज के ${rupees(n)} से ज़्यादा है।`,
    overBy: (n, w) => `यह ${w.budgetOf} से ${rupees(n)} ज़्यादा है।`,
    question: 'पहले से सोचा था, या अभी मन हुआ?',
    planned: 'पहले से सोचा था',
    felt: 'अभी मन हुआ',
    perDayTill: (n, d, was) => (was ? `${d} तक रोज़ ${rupees(was)} नहीं, ${rupees(n)} बचेंगे।` : `${d} तक रोज़ ${rupees(n)} बचेंगे।`),
    leftAfter: (n) => `इसके बाद महीने के लिए ${rupees(n)} बचेंगे।`,
    yourCall: 'यह पहले से तय था, तो जैसा आप चाहें।',
    worthIt: 'यह आपको अक्सर पैसा वसूल लगता है, तो जैसा आप चाहें।',
    closer: (g, { days, done, amount }) => done ? [`छोड़ दें तो ${g} के `, 'पूरे पैसे जुड़ जाएँगे', '।'] : [`छोड़ दें तो ${g} `, days ? `${days} दिन और पास` : `${rupees(amount)} और पास`, '।'],
    where: 'इसे कहाँ रखें?',
    sooner: (days, n) => (days ? `${days} दिन पहले।` : `${rupees(n)} और पास।`),
    stays: (n, w) => `${w.for} ${rupees(n)} रहेंगे।`,
    tomorrow: (n) => `कल के लिए ${rupees(n)} होंगे।`,
    upFrom: (n) => `आज के ${rupees(n)} बच गए, इसलिए।`,
    setAside: 'आज के लिए अलग रखे हैं',
    aside: 'अलग रखे हैं',
    enjoyPlan: 'यह पहले से तय था, तो मज़ा लीजिए।',
    itsPlanned: (n) => `यह पहले से तय है। ${rupees(n)} अलग रखे हैं।`,
    overPlan: (n) => `जितना अलग रखा था, उससे ${rupees(n)} ज़्यादा।`,
    goesBack: (n, w) => `${rupees(n)} ${w.budgetOf} में लौट जाएँगे।`,
    saveFor: (d) => `${d} के लिए रखें`,
    dayIs: (d) => `${d} पक्का।`,
    fromMonth: (m) => `यह ${m} के पैसों से जाएगा।`,
    skip: (n) => `छोड़ें, ${rupees(n)} बचाएँ`,
    skipIt: 'छोड़ दें',
    wait: 'कल पूछना',
    buyIt: 'ले लेते हैं',
    fits: 'आज के बजट में है।',
    leftToday: (n) => (n > 0 ? `इसके बाद आज के लिए ${rupees(n)} बचेंगे।` : 'इससे आज का हिस्सा पूरा हो जाएगा।'),
    goalHolds: (n, t) => `${rupees(t)} में से ${rupees(n)}`,
    goalDone: (g) => `${g} के पूरे पैसे जुड़ गए।`,
    nearer: (n, g) => `${g} ${rupees(n)} और पास।`,
    kept: (n, w) => (w ? `${rupees(n)} ${w.budgetOf} में ही रहे।` : `${rupees(n)} खर्च नहीं हुए।`),
    simulated: 'सिर्फ़ हिसाब में। असली पैसे नहीं हिले।',
    undo: 'वापस लें',
    stay: 'यहीं रहें',
    leaveApp: 'ऐप से बाहर जाएँ',
    enjoy: 'मज़े लीजिए।',
    onPlan: (n) => `कल से रोज़ ${rupees(n)} तक ठीक रहेगा।`,
    stillToday: (n) => (n > 0 ? `आज के लिए अब भी ${rupees(n)} हैं।` : 'आज का हिस्सा पूरा हुआ। कल फिर से शुरू।'),
    askAt: (x) => `कल ${x} बजे फिर पूछेंगे।`,
    onList: 'तब तक यह आपकी लिस्ट में है।',
    lateHabit: 'खाने का ज़्यादातर खर्च रात 8 के बाद होता है।',
    nowOver: (x, n) => `${x} का बजट ${rupees(n)} ज़्यादा हो गया।`,
    coverFrom: (x) => `${x} के बजट से लें`,
    covered: (x) => `${x} के बजट से पूरा हो गया। महीना प्लान पर है।`,
    spoken: (a) =>
      a.fits
        ? `${a.item} आज के बजट में है।${a.leftToday > 0 ? ` इसके बाद आज के लिए ${a.leftToday} रुपये बचेंगे।` : ''}`
        : `${a.overBy > 0 ? `यह बजट से ${a.overBy} रुपये ज़्यादा है।` : a.days > 1 ? `यह ${hiDays(a.days)} का पैसा है।` : 'यह आज के हिस्से से ज़्यादा है।'} पहले से सोचा था, या अभी मन हुआ?`,
  },
  'mr-IN': {
    budget: (x) => `${x} बजेट`,
    daysToGo: (n) => (n === 1 ? 'शेवटचा दिवस' : `${n} दिवस बाकी`),
    over: 'जास्त',
    forToday: (x) => `आजसाठी ${x}`,
    today: 'आजसाठी',
    forDays: (n, d) => (d === 1 ? 'महिन्याचा शेवटचा दिवस' : `${d} दिवसांसाठी ${rupees(n)}`),
    notToday: 'आज नको',
    buying: 'घ्यायचं आहे',
    listening: 'ऐकत आहे',
    sampleVoice: 'नमुना आवाज',
    ask: 'काय घेताय, आणि कितीला?',
    thinking: 'एक सेकंद',
    cancel: 'राहू द्या',
    done: 'झालं',
    type: 'टाइप करा',
    micOff: 'माइक बंद आहे, इथे टाइप करा.',
    missed: 'नीट ऐकू आलं नाही. पुन्हा बोला किंवा टाइप करा.',
    speakAgain: 'बोलून सांगा',
    whichBudget: 'हे कोणत्या बजेटमधून?',
    typeHint: 'बिर्याणी, 500',
    howMuch: 'कितीला आहे?',
    todayLabel: 'आज',
    daysOf: (n, w) => `हे ${mrDays(n)} ${mr(w.for, 'चे')} पैसे आहेत.`,
    moreThanToday: (n) => `हे आजच्या ${rupees(n)} पेक्षा जास्त आहे.`,
    overBy: (n, w) => `हे ${w.budgetOf}पेक्षा ${rupees(n)} जास्त आहे.`,
    question: 'आधीच ठरवलं होतं, की आत्ता मन झालं?',
    planned: 'आधीच ठरवलं होतं',
    felt: 'आत्ता मन झालं',
    perDayTill: (n, d, was) => (was ? `${d} पर्यंत रोज ${rupees(was)} नाही, ${rupees(n)} उरतील.` : `${d} पर्यंत रोज ${rupees(n)} उरतील.`),
    leftAfter: (n) => `यानंतर महिन्यासाठी ${rupees(n)} उरतील.`,
    yourCall: 'हे आधीच ठरलं होतं, त्यामुळे तुमची इच्छा.',
    worthIt: 'हे तुम्हाला सहसा पैसा वसूल वाटतं, त्यामुळे तुमची इच्छा.',
    closer: (g, { days, done, amount }) => done ? [`सोडून दिलं तर ${mr(g, 'साठी')} `, 'पूर्ण रक्कम जमा होईल', '.'] : [`सोडून दिलं तर ${g} `, days ? `${days} दिवस जवळ` : `${rupees(amount)} जवळ`, '.'],
    where: 'हे कुठे ठेवायचे?',
    sooner: (days, n) => (days ? `${days} दिवस आधी.` : `${rupees(n)} आणखी जवळ.`),
    stays: (n, w) => `${w.for} ${rupees(n)} राहतील.`,
    tomorrow: (n) => `उद्यासाठी ${rupees(n)} असतील.`,
    upFrom: (n) => `आजचे ${rupees(n)} वाचले, म्हणून.`,
    setAside: 'आजसाठी वेगळे ठेवले आहेत',
    aside: 'वेगळे ठेवले',
    enjoyPlan: 'हे आधीच ठरलं होतं, तेव्हा मजा करा.',
    itsPlanned: (n) => `हे आधीच ठरलं आहे. ${rupees(n)} वेगळे ठेवले आहेत.`,
    overPlan: (n) => `वेगळे ठेवले त्यापेक्षा ${rupees(n)} जास्त.`,
    goesBack: (n, w) => `${rupees(n)} ${w.budgetOf}मध्ये परत जातील.`,
    saveFor: (d) => `${mr(d, 'साठी')} ठेवा`,
    dayIs: (d) => `${d} पक्का.`,
    fromMonth: (m) => `हे ${mr(m, 'च्या')} पैशांतून जाईल.`,
    skip: (n) => `सोडा, ${rupees(n)} वाचवा`,
    skipIt: 'सोडून द्या',
    wait: 'उद्या विचारा',
    buyIt: 'घेऊया',
    fits: 'आजच्या बजेटमध्ये बसतं.',
    leftToday: (n) => (n > 0 ? `यानंतर आजसाठी ${rupees(n)} उरतील.` : 'यात आजचा वाटा संपेल.'),
    goalHolds: (n, t) => `${rupees(t)} पैकी ${rupees(n)}`,
    goalDone: (g) => `${mr(g, 'साठी')} पूर्ण रक्कम जमा झाली.`,
    nearer: (n, g) => `${g} ${rupees(n)} जवळ.`,
    kept: (n, w) => (w ? `${rupees(n)} ${w.budgetOf}मध्येच राहिले.` : `${rupees(n)} खर्च झाले नाहीत.`),
    simulated: 'फक्त हिशोबात. खरे पैसे हलले नाहीत.',
    undo: 'रद्द करा',
    stay: 'इथेच राहा',
    leaveApp: 'ॲपमधून बाहेर पडा',
    enjoy: 'मजा करा.',
    onPlan: (n) => `उद्यापासून रोज ${rupees(n)} पर्यंत ठीक आहे.`,
    stillToday: (n) => (n > 0 ? `आजसाठी अजून ${rupees(n)} आहेत.` : 'आजचा वाटा संपला. उद्या नवी सुरुवात.'),
    askAt: (x) => `उद्या ${x} वाजता पुन्हा विचारू.`,
    onList: 'तोपर्यंत हे तुमच्या यादीत आहे.',
    lateHabit: 'खाण्याचा बराचसा खर्च रात्री 8 नंतर होतो.',
    nowOver: (x, n) => `${x} बजेट ${rupees(n)} जास्त झालं.`,
    coverFrom: (x) => `${x} बजेट वापरा`,
    covered: (x) => `${x} बजेट वापरलं. महिना प्लॅनवर आहे.`,
    spoken: (a) =>
      a.fits
        ? `${a.item} आजच्या बजेटमध्ये बसतं.${a.leftToday > 0 ? ` यानंतर आजसाठी ${a.leftToday} रुपये उरतील.` : ''}`
        : `${a.overBy > 0 ? `हे बजेटपेक्षा ${a.overBy} रुपये जास्त आहे.` : a.days > 1 ? `हे ${mrDays(a.days)} पैसे आहेत.` : 'हे आजच्या वाट्यापेक्षा जास्त आहे.'} आधीच ठरवलं होतं, की आत्ता मन झालं?`,
  },
};
