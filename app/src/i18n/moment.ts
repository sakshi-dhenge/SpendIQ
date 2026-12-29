import { rupees } from '../core/format.ts';
import type { Category, Lang } from '../core/types.ts';
import { categoryWords, mr, type CategoryWords } from './words.ts';

type Copy = {
  budget: (cat: string) => string;
  daysToGo: (n: number) => string;
  over: string;
  /** "₹4,160 spent", where the budget's name is already beside it. */
  spent: (n: number) => string;
  /** "₹4,160 spent on food". */
  spentOn: (n: number, w: CategoryWords) => string;
  /** The line under it once opened: what is left or over, and of how much. */
  leftOf: (n: number, limit: number) => string;
  overOf: (n: number, limit: number) => string;
  noLimit: string;
  /** On the widget, under their own words: "₹840 left for food". */
  leftFor: (n: number, w: CategoryWords) => string;
  /** What the open app took of it. */
  partAt: (amount: string, app: string) => string;
  /** The words alone, beside the large amount. */
  thisMonth: string;
  monthTitle: (n: number, w: CategoryWords) => string;
  spentAndPlanned: (n: number, planned: number, w: CategoryWords) => string;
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
  overBy: (n: number, w: CategoryWords) => string;
  question: string;
  planned: string;
  felt: string;
  yourCall: string;
  worthIt: string;
  closer: (goal: string, by: { days: number; done: boolean; amount: number }) => [string, string, string];
  /** After a skip. The money is in one place, and they choose which. */
  where: string;
  sooner: (days: number, amount: number) => string;
  /** What a budget still has, in the same words whichever place the money goes to. */
  stays: (left: number, w: CategoryWords) => string;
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
  askAt: (time: string) => string;
  onList: string;
  /** The learned habit, said when it matters: as they are about to order. */
  lateHabit: string;
  nowOver: (n: number, w: CategoryWords) => string;
  coverFrom: (n: number, cat: string) => string;
  /** What the budget would have once this is bought. In a title, an amount never wraps away from its word. */
  leaves: (n: number, w: CategoryWords) => string;
  /** The same against what it has now. */
  notWas: (n: number, was: number, w: CategoryWords) => string;
  fits: string;
  leftAfter: (n: number, w: CategoryWords) => string;
  /** Once they have decided: what the budget has now. */
  leftNow: (n: number, w: CategoryWords) => string;
  /** What the coach says aloud. Amounts are in words a voice reads well. */
  spoken: (a: { item: string; fits: boolean; overBy: number; left: number }, w: CategoryWords) => string;
};

/** Translates the built-in names, in the form that goes in front of "budget". A name the user typed is left alone. */
export const nameIn = (lang: Lang, k: Category) => categoryWords(lang, k).owner;


export const momentCopy: Record<Lang, Copy> = {
  'en-IN': {
    budget: (x) => `${x} budget`,
    daysToGo: (n) => (n === 1 ? 'Last day' : `${n} days to go`),
    over: 'over',
    spent: (n) => `${rupees(n)} spent`,
    spentOn: (n, w) => `${rupees(n)} spent ${w.on}`,
    leftOf: (n, limit) => `${rupees(n)} left of your ${rupees(limit)} budget`,
    overOf: (n, limit) => `${rupees(n)} over your ${rupees(limit)} budget`,
    noLimit: 'No budget set for this',
    leftFor: (n, w) => `${rupees(n)} left ${w.for}`,
    partAt: (n, app) => `${n} on ${app}`,
    thisMonth: 'left this month',
    monthTitle: (n, w) => `${w.name}: ${rupees(n)} spent this month`,
    spentAndPlanned: (n, planned, w) => `${w.name}: ${rupees(n)} spent, ${rupees(planned)} planned`,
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
    overBy: (n, w) => `That’s ${rupees(n)} over your ${w.budgetOf}.`,
    question: 'Planned, or just felt like it?',
    planned: 'Planned',
    felt: 'Just felt like it',
    yourCall: 'You planned this one, so it’s your call.',
    worthIt: 'You usually find this worth it, so it’s your call.',
    closer: (g, { days, done, amount }) => done ? [`Skip it, and ${g} can be `, 'fully saved', '.'] : days ? [`Skip it, and ${g} can come `, `${days} ${days === 1 ? 'day' : 'days'} closer`, '.'] : [`Skip it, and ${g} can be `, `${rupees(amount)} closer`, '.'],
    where: 'Where should it go?',
    sooner: (days, n) => (days ? `${days} ${days === 1 ? 'day' : 'days'} sooner.` : `${rupees(n)} closer.`),
    stays: (n, w) => `${rupees(n)} stays ${w.for}.`,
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
    goalHolds: (n, t) => `${rupees(n)} of ${rupees(t)}`,
    goalDone: (g) => `${g} is fully saved.`,
    nearer: (n, g) => `${rupees(n)} closer to ${g}.`,
    kept: (n, w) => (w ? `${rupees(n)} stays in your ${w.budgetOf}.` : `${rupees(n)} not spent.`),
    simulated: 'Simulated. No real money moved.',
    undo: 'Undo',
    stay: 'Stay here',
    leaveApp: 'Leave the app',
    enjoy: 'Enjoy it.',
    askAt: (x) => `I’ll ask you tomorrow at ${x.replace(' ', '\u00a0')}.`,
    onList: 'It’s on your list till then.',
    lateHabit: 'Most of your food money goes after 8 pm.',
    nowOver: (n, w) => `${w.name} is ${rupees(n)} over now.`,
    coverFrom: (n, x) => `Move ${rupees(n)} from ${x}`,
    leaves: (n, w) => (n > 0 ? `This leaves ${rupees(n)} ${w.for}.` : `This uses up your ${w.budgetOf}.`),
    notWas: (n, was, w) => (n > 0 ? `${w.name} goes from ${rupees(was)} to\u00a0${rupees(n)}.` : `This uses up your ${w.budgetOf}.`),
    fits: 'That fits your month.',
    leftAfter: (n, w) => (n > 0 ? `${rupees(n)} left ${w.for} after this.` : `This uses up your ${w.budgetOf}.`),
    leftNow: (n, w) => (n > 0 ? `${rupees(n)} left ${w.for} this month.` : `Your ${w.budgetOf} is used up.`),
    spoken: ({ item, fits, overBy, left }, w) =>
      fits
        ? `${item} fits your month. ${left > 0 ? `You’ll have ${left} rupees left ${w.for}.` : `That uses up your ${w.budgetOf}.`}`
        : `${overBy > 0 ? `That’s ${overBy} rupees over your ${w.budgetOf}.` : left > 0 ? `That leaves ${left} rupees ${w.for}.` : `That uses up your ${w.budgetOf}.`} Did you plan it, or did you just feel like it?`,
  },
  'hi-IN': {
    budget: (x) => `${x} का बजट`,
    daysToGo: (n) => (n === 1 ? 'आख़िरी दिन' : `${n} दिन बाकी`),
    over: 'ज़्यादा',
    spent: (n) => `${rupees(n)} खर्च`,
    spentOn: (n, w) => `${w.on} ${rupees(n)} खर्च`,
    leftOf: (n, limit) => `${rupees(limit)} के बजट में से ${rupees(n)} बाकी`,
    overOf: (n, limit) => `${rupees(limit)} के बजट से ${rupees(n)} ज़्यादा`,
    noLimit: 'इसका बजट तय नहीं है',
    leftFor: (n, w) => `${w.for} ${rupees(n)} बाकी`,
    partAt: (n, app) => `${app} पर ${n}`,
    thisMonth: 'इस महीने बाकी',
    monthTitle: (n, w) => `${w.name}: इस महीने ${rupees(n)} खर्च`,
    spentAndPlanned: (n, planned, w) => `${w.name}: ${rupees(n)} खर्च, ${rupees(planned)} पहले से तय`,
    notToday: 'आज नहीं',
    buying: 'कुछ लेना है',
    listening: 'सुन रही हूँ',
    sampleVoice: 'नमूना आवाज़',
    ask: 'क्या लेना है, और कितने का?',
    thinking: 'एक सेकंड',
    cancel: 'रहने दें',
    done: 'हो गया',
    type: 'लिखकर बताएँ',
    micOff: 'माइक बंद है, यहाँ लिख दें।',
    missed: 'ठीक से सुन नहीं पाई। फिर से बोलें या लिख दें।',
    speakAgain: 'बोलकर बताएँ',
    whichBudget: 'यह किस बजट से है?',
    typeHint: 'बिरयानी, 500',
    howMuch: 'कितने का है?',
    overBy: (n, w) => `यह ${w.budgetOf} से ${rupees(n)} ज़्यादा है।`,
    question: 'पहले से सोचा था, या अभी मन हुआ?',
    planned: 'पहले से सोचा था',
    felt: 'अभी मन हुआ',
    yourCall: 'यह पहले से तय था, तो जैसा आप चाहें।',
    worthIt: 'यह आपको अक्सर पैसा वसूल लगता है, तो जैसा आप चाहें।',
    closer: (g, { days, done, amount }) => done ? [`छोड़ दें तो ${g} के `, 'पूरे पैसे जुड़ जाएँगे', '।'] : [`छोड़ दें तो ${g} `, days ? `${days} दिन और पास` : `${rupees(amount)} और पास`, '।'],
    where: 'इसे कहाँ रखें?',
    sooner: (days, n) => (days ? `${days} दिन पहले।` : `${rupees(n)} और पास।`),
    stays: (n, w) => `${w.for} ${rupees(n)} रहेंगे।`,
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
    goalHolds: (n, t) => `${rupees(t)} में से ${rupees(n)}`,
    goalDone: (g) => `${g} के पूरे पैसे जुड़ गए।`,
    nearer: (n, g) => `${g} ${rupees(n)} और पास।`,
    kept: (n, w) => (w ? `${rupees(n)} ${w.budgetOf} में ही रहे।` : `${rupees(n)} खर्च नहीं हुए।`),
    simulated: 'सिर्फ़ हिसाब में। असली पैसे नहीं हिले।',
    undo: 'वापस लें',
    stay: 'यहीं रहें',
    leaveApp: 'ऐप से बाहर जाएँ',
    enjoy: 'मज़े लीजिए।',
    askAt: (x) => `कल ${x} बजे फिर पूछूँगी।`,
    onList: 'तब तक यह आपकी लिस्ट में है।',
    lateHabit: 'खाने का ज़्यादातर खर्च रात 8 के बाद होता है।',
    nowOver: (n, w) => `${w.budget} ${rupees(n)} ज़्यादा हो गया।`,
    coverFrom: (n, x) => `${x} के बजट से ${rupees(n)} लें`,
    leaves: (n, w) => (n > 0 ? `इसके बाद ${w.for} ${rupees(n)}\u00a0बचेंगे।` : `इससे ${w.budget} ख़त्म हो जाएगा।`),
    notWas: (n, was, w) => (n > 0 ? `${w.for} ${rupees(was)} की जगह ${rupees(n)}\u00a0बचेंगे।` : `इससे ${w.budget} ख़त्म हो जाएगा।`),
    fits: 'यह इस महीने के बजट में है।',
    leftAfter: (n, w) => (n > 0 ? `इसके बाद ${w.for} ${rupees(n)} बचेंगे।` : `इससे ${w.budget} ख़त्म हो जाएगा।`),
    leftNow: (n, w) => (n > 0 ? `इस महीने ${w.for} ${rupees(n)} बाकी हैं।` : `${w.budget} ख़त्म हो गया।`),
    spoken: ({ item, fits, overBy, left }, w) =>
      fits
        ? `${item} इस महीने के बजट में है। ${left > 0 ? `इसके बाद ${w.for} ${left} रुपये बचेंगे।` : `इससे ${w.budget} ख़त्म हो जाएगा।`}`
        : `${overBy > 0 ? `यह ${w.budgetOf} से ${overBy} रुपये ज़्यादा है।` : left > 0 ? `इसके बाद ${w.for} ${left} रुपये बचेंगे।` : `इससे ${w.budget} ख़त्म हो जाएगा।`} पहले से सोचा था, या अभी मन हुआ?`,
  },
  'mr-IN': {
    budget: (x) => `${x} बजेट`,
    daysToGo: (n) => (n === 1 ? 'शेवटचा दिवस' : `${n} दिवस बाकी`),
    over: 'जास्त',
    spent: (n) => `${rupees(n)} खर्च`,
    spentOn: (n, w) => `${w.on} ${rupees(n)} खर्च`,
    leftOf: (n, limit) => `${rupees(limit)} च्या बजेटमधले ${rupees(n)} बाकी`,
    overOf: (n, limit) => `${rupees(limit)} च्या बजेटपेक्षा ${rupees(n)} जास्त`,
    noLimit: 'याचं बजेट ठरलेलं नाही',
    leftFor: (n, w) => `${w.for} ${rupees(n)} बाकी`,
    partAt: (n, app) => `${app} वर ${n}`,
    thisMonth: 'या महिन्यात बाकी',
    monthTitle: (n, w) => `${w.name}: या महिन्यात ${rupees(n)} खर्च`,
    spentAndPlanned: (n, planned, w) => `${w.name}: ${rupees(n)} खर्च, ${rupees(planned)} आधीच ठरलेले`,
    notToday: 'आज नको',
    buying: 'घ्यायचं आहे',
    listening: 'ऐकते आहे',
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
    overBy: (n, w) => `हे ${w.budgetOf}पेक्षा ${rupees(n)} जास्त आहे.`,
    question: 'आधीच ठरवलं होतं, की आत्ता मन झालं?',
    planned: 'आधीच ठरवलं होतं',
    felt: 'आत्ता मन झालं',
    yourCall: 'हे आधीच ठरलं होतं, त्यामुळे तुमची इच्छा.',
    worthIt: 'हे तुम्हाला सहसा पैसा वसूल वाटतं, त्यामुळे तुमची इच्छा.',
    closer: (g, { days, done, amount }) => done ? [`सोडून दिलं तर ${mr(g, 'साठी')} `, 'पूर्ण रक्कम जमा होईल', '.'] : [`सोडून दिलं तर ${g} `, days ? `${days} दिवस जवळ` : `${rupees(amount)} जवळ`, '.'],
    where: 'हे कुठे ठेवायचे?',
    sooner: (days, n) => (days ? `${days} दिवस आधी.` : `${rupees(n)} आणखी जवळ.`),
    stays: (n, w) => `${w.for} ${rupees(n)} राहतील.`,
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
    goalHolds: (n, t) => `${rupees(t)} पैकी ${rupees(n)}`,
    goalDone: (g) => `${mr(g, 'साठी')} पूर्ण रक्कम जमा झाली.`,
    nearer: (n, g) => `${g} ${rupees(n)} जवळ.`,
    kept: (n, w) => (w ? `${rupees(n)} ${w.budgetOf}मध्येच राहिले.` : `${rupees(n)} खर्च झाले नाहीत.`),
    simulated: 'फक्त हिशोबात. खरे पैसे हलले नाहीत.',
    undo: 'मागे घ्या',
    stay: 'इथेच राहा',
    leaveApp: 'ॲपमधून बाहेर पडा',
    enjoy: 'मजा करा.',
    askAt: (x) => `उद्या ${x} वाजता पुन्हा विचारेन.`,
    onList: 'तोपर्यंत हे तुमच्या यादीत आहे.',
    lateHabit: 'खाण्याचा बराचसा खर्च रात्री 8 नंतर होतो.',
    nowOver: (n, w) => `${w.budget} ${rupees(n)} जास्त झालं.`,
    coverFrom: (n, x) => `${x} बजेटमधून ${rupees(n)} घ्या`,
    leaves: (n, w) => (n > 0 ? `यानंतर ${w.for} ${rupees(n)}\u00a0उरतील.` : `यात ${w.budget} संपेल.`),
    notWas: (n, was, w) => (n > 0 ? `${w.for} ${rupees(was)} ऐवजी ${rupees(n)}\u00a0उरतील.` : `यात ${w.budget} संपेल.`),
    fits: 'हे या महिन्याच्या बजेटमध्ये बसतं.',
    leftAfter: (n, w) => (n > 0 ? `यानंतर ${w.for} ${rupees(n)} उरतील.` : `यात ${w.budget} संपेल.`),
    leftNow: (n, w) => (n > 0 ? `या महिन्यात ${w.for} ${rupees(n)} बाकी आहेत.` : `${w.budget} संपलं.`),
    spoken: ({ item, fits, overBy, left }, w) =>
      fits
        ? `${item} या महिन्याच्या बजेटमध्ये बसतं. ${left > 0 ? `यानंतर ${w.for} ${left} रुपये उरतील.` : `यात ${w.budget} संपेल.`}`
        : `${overBy > 0 ? `हे ${w.budgetOf}पेक्षा ${overBy} रुपये जास्त आहे.` : left > 0 ? `यानंतर ${w.for} ${left} रुपये उरतील.` : `यात ${w.budget} संपेल.`} आधीच ठरवलं होतं, की आत्ता मन झालं?`,
  },
};
