import { count, longDate, rupees } from '../core/format.ts';
import type { GoalState } from '../core/goal.ts';
import { dayKey } from '../core/money.ts';
import type { Lang } from '../core/types.ts';
import { inEvery } from './every.ts';
import { mr, type CategoryWords as W } from './words.ts';

/**
 * A goal and its virtual wallet. The wallet is money that stays in their bank, and we only keep count of it, so no line here may sound
 * as if something was moved, paid or locked. Taking money out is never questioned.
 */
const en = {
  /** Said once, where the wallet is seen first. */
  keeps: 'This money stays in your bank. SpendIQ only keeps count of it.',
  wallet: 'Virtual wallet',
  add: 'Add to wallet',
  takeOut: 'Take out',
  page: {
    paid: (n: number) => `${rupees(n)} already paid`,
    inWallet: (n: number) => `${rupees(n)} in your virtual wallet`,
    empty: 'Your virtual wallet is empty',
    bar: (paid: number, wallet: number, target: number) => `${rupees(paid)} paid and ${rupees(wallet)} in your virtual wallet, of ${rupees(target)}`,
    /** What gets them there. */
    pace: (n: number, date: string) => `${rupees(n)} a month gets you there by ${date}`,
    last: (n: number, date: string) => `${rupees(n)} more by ${date}`,
    paceNote: 'I’ll ask when your pay comes. Change it any time.',
    tooMuch: (date: string, n: number) => `To be there by ${date}: ${rupees(n)} a month`,
    leaves: (n: number) => `A usual month leaves you about ${rupees(n)}.`,
    leavesNone: 'A usual month leaves nothing after what you spend.',
    passed: (date: string) => `${date} has passed`,
    makeIt: (date: string) => `Make it ${date}`,
    save: (n: number) => `Make it ${rupees(n)}`,
    change: 'Change goal',
    /** Part of the wallet is needed elsewhere. */
    short: (has: number, of: number) => `${rupees(has)} of ${rupees(of)} is still there`,
    tookCard: (n: number) => `The ${rupees(n)} on your card comes first.`,
    tookBudget: (w: W, n: number) => `${w.name} went ${rupees(n)} over this month.`,
    tookPayment: (name: string, n: number) => `${name} took ${rupees(n)} this month.`,
    tookOther: 'This month needs the rest.',
    back: 'It fills again when your bank has room.',
    from: 'Where it came from',
    by: { pay: 'On paydays', skip: 'From what you skipped', free: 'From free money', left: 'Left over from a month', had: 'From before', beside: 'Paid from your other money' },
    months: (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? ''),
    skips: (n: number) => count(n, 'skip'),
    paidFor: 'Already paid',
    paidOn: (date: string) => `Paid on ${date}`,
    wasFor: (goal: string) => `Paid for ${goal}`,
    where: (n: number) => `Where your ${rupees(n)} is`,
    whereNote: (free: number) => (free > 0 ? `${rupees(free)} of it is free` : 'Nothing of it is free now'),
    paused: 'Paused', pausedNote: 'Its money counts as free, and I won’t ask about it.',
    pause: 'Pause', again: 'Start again', remove: 'Remove goal',
    done: 'All of it is there', doneNote: 'Use it when you’re ready. Finishing the goal makes its money free again.',
    finish: 'Finish the goal', next: 'Choose the next goal',
  },
  /** How we know it is there. */
  checked: {
    now: (when: string) => `Checked with your bank balance from ${when}.`,
    old: (date: string) => `Your bank last told me on ${date}, so I can’t say what is there today.`,
    none: 'I don’t know your bank balance yet, so I can’t check this.',
    part: (n: number) => `You moved ${rupees(n)} to another account of yours. Add its balance, and I can check all of it.`,
    add: 'Add your balance',
    today: 'today', yesterday: 'yesterday',
  },
  /** Every rupee of the bank, each in one place. */
  holds: {
    title: (n: number) => `Where your ${rupees(n)} is`, plain: 'Where your money is',
    card: 'Owed on cards', coming: 'Bills to come', budgets: 'Your budgets', cushion: 'Always keep in the bank', goal: (name: string) => `Virtual wallet, ${name}`, free: 'Free to save',
    /** The bank doesn't have all of it. */
    of: (n: number) => `of ${rupees(n)}`,
    isFree: (n: number) => `${rupees(n)} is free to save`, freeNote: 'No bill, budget or goal needs it.',
    none: 'Nothing is free now', noneNote: 'All of it has a job.',
    short: (n: number) => `${rupees(n)} short`, shortNote: 'Your bank doesn’t have all of this now.',
    start: 'Save for something',
  },
  cushion: {
    title: 'Always keep in the bank', off: 'Not set', note: 'An amount that never counts as free. You choose it.',
    ask: 'How much should always stay?', other: 'Another amount', set: (n: number) => `Keep ${rupees(n)}`, remove: 'Stop keeping it',
    below: (n: number) => `${rupees(n)} less than that is there now.`,
    did: (n: number) => `${rupees(n)} always stays in the bank`, gone: 'No amount is kept back now',
    under: (by: number, cushion: number) => `${rupees(by)} below the ${rupees(cushion)} you always keep`,
    after: (name: string, date: string) => `After ${name} on ${date}.`,
    see: 'See what’s free',
  },
  /** To do, on Home. */
  pay: {
    title: (n: number) => `Your pay came, ${rupees(n)}`,
    body: (n: number, goal: string, rest: number) => `Add ${rupees(n)} to your virtual wallet for ${goal}? ${rupees(rest)} stays for bills and budgets.`,
    put: (n: number) => `Add ${rupees(n)}`, other: 'Other amount', leave: 'Not now',
  },
  left: { title: (month: string, n: number) => `${month} finished with ${rupees(n)} left`, body: (n: number, goal: string) => `Add ${rupees(n)} to your virtual wallet for ${goal}?`, leave: 'Leave it' },
  spent: { title: (n: number, name: string, goal: string) => `${rupees(n)} to ${name}. Was it for ${goal}?`, body: 'Then it counts as paid for the goal, and not in a budget.', yes: 'Yes', no: 'No' },
  reached: { title: (goal: string) => `${goal} is fully saved`, body: 'All of it is there, ready to use.', action: 'See it' },
  shrunk: (goal: string, has: number, of: number) => `${goal} has ${rupees(has)} of ${rupees(of)} now`,
  /** The sheet for an amount. */
  sheet: {
    add: (goal: string) => `How much for ${goal}?`, free: (n: number) => `${rupees(n)} is free to save.`, more: (n: number) => `Only ${rupees(n)} is free to save.`, enough: (goal: string, n: number) => `${goal} needs only ${rupees(n)} more.`, none: 'Nothing is free now, so there is nothing to add.',
    out: 'How much do you need?', has: (n: number) => `${rupees(n)} is in your virtual wallet.`, outMore: (n: number) => `Your virtual wallet has ${rupees(n)}.`, all: (n: number) => `All of it, ${rupees(n)}`, rest: (n: number) => `All it still needs, ${rupees(n)}`,
  },
  /** What was done, in one line. */
  did: {
    add: (n: number, goal: string) => `${rupees(n)} is in your virtual wallet for ${goal}`,
    out: (n: number) => `${rupees(n)} is free again`,
    paid: (n: number, goal: string) => `${rupees(n)} counts as paid for ${goal}`,
    finished: (goal: string, n: number) => `${goal} is done${n ? `, and ${rupees(n)} is free again` : ''}`,
    removed: (goal: string, n: number) => `${goal} is removed${n ? `, and ${rupees(n)} is free again` : ''}`,
    paused: (goal: string, n: number) => `${goal} is paused${n ? `, and ${rupees(n)} is free for now` : ''}`,
  },
};
type GoalCopy = typeof en;

const hi: GoalCopy = {
  keeps: 'पैसे आपके बैंक में ही रहते हैं। SpendIQ सिर्फ़ हिसाब रखता है।',
  wallet: 'वर्चुअल वॉलेट',
  add: 'वॉलेट में डालें',
  takeOut: 'निकालें',
  page: {
    paid: (n) => `${rupees(n)} दे चुके`,
    inWallet: (n) => `${rupees(n)} वर्चुअल वॉलेट में`,
    empty: 'वर्चुअल वॉलेट अभी खाली है',
    bar: (paid, wallet, target) => `${rupees(target)} में से ${rupees(paid)} दे चुके और ${rupees(wallet)} वर्चुअल वॉलेट में`,
    pace: (n, date) => `महीने के ${rupees(n)} से ${date} तक पूरा`,
    last: (n, date) => `${date} तक ${rupees(n)} और`,
    paceNote: 'सैलरी आने पर मैं पूछूँगा। कभी भी बदल सकते हैं।',
    tooMuch: (date, n) => `${date} के लिए महीने के ${rupees(n)} चाहिए`,
    leaves: (n) => `आम महीने में आपके पास करीब ${rupees(n)} बचते हैं।`,
    leavesNone: 'आम महीने में खर्च के बाद कुछ नहीं बचता।',
    passed: (date) => `${date} निकल गया`,
    makeIt: (date) => `${date} करें`,
    save: (n) => `${rupees(n)} करें`,
    change: 'लक्ष्य बदलें',
    short: (has, of) => `${rupees(of)} में से ${rupees(has)} अभी हैं`,
    tookCard: (n) => `पहले कार्ड के ${rupees(n)} भरने हैं।`,
    tookBudget: (w, n) => `इस महीने ${w.budget} ${rupees(n)} से ऊपर गया।`,
    tookPayment: (name, n) => `इस महीने ${name} में ${rupees(n)} गए।`,
    tookOther: 'बाकी की ज़रूरत इस महीने है।',
    back: 'बैंक में जगह बनते ही यह फिर भर जाएगा।',
    from: 'कहाँ से आए',
    by: { pay: 'सैलरी के दिन', skip: 'जो आपने नहीं खरीदा', free: 'बचे हुए पैसों से', left: 'महीने के अंत में बचे', had: 'पहले के', beside: 'बाकी पैसों से दिए' },
    months: (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} और ${names.at(-1)}` : names[0] ?? ''),
    skips: (n) => `${n} बार`,
    paidFor: 'दे चुके',
    paidOn: (date) => `${date} को दिए`,
    wasFor: (goal) => `${goal} के लिए दिए`,
    where: (n) => `आपके ${rupees(n)} कहाँ हैं`,
    whereNote: (free) => (free > 0 ? `इनमें से ${rupees(free)} खाली हैं` : 'अभी इनमें से कुछ खाली नहीं है'),
    paused: 'रुका हुआ', pausedNote: 'इसके पैसे खाली माने जाएँगे, और मैं इसके बारे में नहीं पूछूँगा।',
    pause: 'रोकें', again: 'फिर शुरू करें', remove: 'लक्ष्य हटाएँ',
    done: 'पूरे पैसे आ गए', doneNote: 'जब चाहें, इस्तेमाल करें। लक्ष्य पूरा करने पर इसके पैसे फिर खाली हो जाएँगे।',
    finish: 'लक्ष्य पूरा करें', next: 'अगला लक्ष्य चुनें',
  },
  checked: {
    now: (when) => `${when} के बैंक बैलेंस से मिलाया।`,
    old: (date) => `बैंक ने आख़िरी बार ${date} को बताया था, इसलिए आज कितने हैं, यह मैं नहीं कह सकता।`,
    none: 'बैंक बैलेंस अभी पता नहीं, इसलिए मैं यह जाँच नहीं सकता।',
    part: (n) => `आपने ${rupees(n)} अपने दूसरे खाते में भेजे। उसका बैलेंस लिख दें, तो मैं पूरा जाँच लूँगा।`,
    add: 'बैलेंस लिखें',
    today: 'आज', yesterday: 'कल',
  },
  holds: {
    title: (n) => `आपके ${rupees(n)} कहाँ हैं`, plain: 'आपके पैसे कहाँ हैं',
    card: 'कार्ड का बकाया', coming: 'आने वाले बिल', budgets: 'आपके बजट', cushion: 'बैंक में हमेशा रहें', goal: (name) => `वर्चुअल वॉलेट, ${name}`, free: 'बचा सकते हैं',
    of: (n) => `${rupees(n)} में से`,
    isFree: (n) => `${rupees(n)} बचा सकते हैं`, freeNote: 'किसी बिल, बजट या लक्ष्य को इनकी ज़रूरत नहीं।',
    none: 'अभी कुछ खाली नहीं है', noneNote: 'सब पैसों का काम तय है।',
    short: (n) => `${rupees(n)} कम`, shortNote: 'बैंक में अभी इतने पैसे नहीं हैं।',
    start: 'किसी चीज़ के लिए बचाएँ',
  },
  cushion: {
    title: 'बैंक में हमेशा रहें', off: 'तय नहीं', note: 'इतने पैसे कभी खाली नहीं माने जाएँगे। कितने, यह आप चुनते हैं।',
    ask: 'कितने पैसे हमेशा रहें?', other: 'दूसरी रकम', set: (n) => `${rupees(n)} रखें`, remove: 'यह हटा दें',
    below: (n) => `अभी इससे ${rupees(n)} कम हैं।`,
    did: (n) => `${rupees(n)} हमेशा बैंक में रहेंगे`, gone: 'अब कोई रकम अलग नहीं है',
    under: (by, cushion) => `जो ${rupees(cushion)} आप हमेशा रखते हैं, उनसे ${rupees(by)} कम`,
    after: (name, date) => `${date} को ${name} के बाद।`,
    see: 'क्या खाली है, देखें',
  },
  pay: {
    title: (n) => `सैलरी आ गई, ${rupees(n)}`,
    body: (n, goal, rest) => `${goal} के लिए ${rupees(n)} वर्चुअल वॉलेट में डालें? ${rupees(rest)} बिल और बजट के लिए रहेंगे।`,
    put: (n) => `${rupees(n)} डालें`, other: 'दूसरी रकम', leave: 'अभी नहीं',
  },
  left: { title: (month, n) => `${month} के ${rupees(n)} बच गए`, body: (n, goal) => `${goal} के लिए ${rupees(n)} वर्चुअल वॉलेट में डालें?`, leave: 'रहने दें' },
  spent: { title: (n, name, goal) => `${name} को ${rupees(n)}। क्या ये ${goal} के लिए थे?`, body: 'तब ये लक्ष्य के लिए दिए माने जाएँगे, किसी बजट में नहीं।', yes: 'हाँ', no: 'नहीं' },
  reached: { title: (goal) => `${goal} के पूरे पैसे जुड़ गए`, body: 'सब पैसे हैं, जब चाहें इस्तेमाल करें।', action: 'देखें' },
  shrunk: (goal, has, of) => `${goal} के ${rupees(of)} में से अभी ${rupees(has)} हैं`,
  sheet: {
    add: (goal) => `${goal} के लिए कितने?`, free: (n) => `${rupees(n)} बचा सकते हैं।`, more: (n) => `सिर्फ़ ${rupees(n)} बचा सकते हैं।`, enough: (goal, n) => `${goal} के लिए बस ${rupees(n)} और चाहिए।`, none: 'अभी कुछ खाली नहीं है, इसलिए डालने को कुछ नहीं है।',
    out: 'कितने चाहिए?', has: (n) => `वर्चुअल वॉलेट में ${rupees(n)} हैं।`, outMore: (n) => `वर्चुअल वॉलेट में ${rupees(n)} ही हैं।`, all: (n) => `सब, ${rupees(n)}`, rest: (n) => `जितने बाकी हैं, ${rupees(n)}`,
  },
  did: {
    add: (n, goal) => `${goal} के लिए ${rupees(n)} वर्चुअल वॉलेट में हैं`,
    out: (n) => `${rupees(n)} फिर खाली हैं`,
    paid: (n, goal) => `${rupees(n)} ${goal} के लिए दिए माने गए`,
    finished: (goal, n) => `${goal} पूरा हुआ${n ? `, और ${rupees(n)} फिर खाली हैं` : ''}`,
    removed: (goal, n) => `${goal} हट गया${n ? `, और ${rupees(n)} फिर खाली हैं` : ''}`,
    paused: (goal, n) => `${goal} रुका है${n ? `, और ${rupees(n)} अभी के लिए खाली हैं` : ''}`,
  },
};

const mrCopy: GoalCopy = {
  keeps: 'पैसे तुमच्या बँकेतच राहतात. SpendIQ फक्त हिशोब ठेवतं.',
  wallet: 'व्हर्च्युअल वॉलेट',
  add: 'वॉलेटमध्ये टाका',
  takeOut: 'काढा',
  page: {
    paid: (n) => `${rupees(n)} दिले आहेत`,
    inWallet: (n) => `${rupees(n)} व्हर्च्युअल वॉलेटमध्ये`,
    empty: 'व्हर्च्युअल वॉलेट अजून रिकामं आहे',
    bar: (paid, wallet, target) => `${rupees(target)} पैकी ${rupees(paid)} दिले आणि ${rupees(wallet)} व्हर्च्युअल वॉलेटमध्ये`,
    pace: (n, date) => `महिन्याला ${rupees(n)} टाकले तर ${mr(date, 'पर्यंत')} पूर्ण`,
    last: (n, date) => `${mr(date, 'पर्यंत')} आणखी ${rupees(n)}`,
    paceNote: 'पगार आल्यावर मी विचारेन. कधीही बदलता येतं.',
    tooMuch: (date, n) => `${mr(date, 'साठी')} महिन्याला ${rupees(n)} हवेत`,
    leaves: (n) => `नेहमीच्या महिन्यात तुमच्याकडे साधारण ${rupees(n)} उरतात.`,
    leavesNone: 'नेहमीच्या महिन्यात खर्चानंतर काही उरत नाही.',
    passed: (date) => `${date} ही तारीख गेली`,
    makeIt: (date) => `${date} करा`,
    save: (n) => `${rupees(n)} करा`,
    change: 'ध्येय बदला',
    short: (has, of) => `${rupees(of)} पैकी ${rupees(has)} अजून आहेत`,
    tookCard: (n) => `आधी कार्डचे ${rupees(n)} भरायचे आहेत.`,
    tookBudget: (w, n) => `या महिन्यात ${w.budget} ${rupees(n)} ने जास्त झालं.`,
    tookPayment: (name, n) => `या महिन्यात ${name} वर ${rupees(n)} गेले.`,
    tookOther: 'बाकीचे या महिन्यासाठी हवेत.',
    back: 'बँकेत जागा झाली की ते पुन्हा भरेल.',
    from: 'कुठून आले',
    by: { pay: 'पगाराच्या दिवशी', skip: 'जे घेतलं नाही त्यातून', free: 'उरलेल्या पैशांतून', left: 'महिन्याच्या शेवटी उरलेले', had: 'आधीचे', beside: 'बाकीच्या पैशांतून दिले' },
    months: (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} आणि ${names.at(-1)}` : names[0] ?? ''),
    skips: (n) => `${n} वेळा`,
    paidFor: 'दिलेले',
    paidOn: (date) => `${mr(date, 'ला')} दिले`,
    wasFor: (goal) => `${mr(goal, 'साठी')} दिले`,
    where: (n) => `तुमचे ${rupees(n)} कुठे आहेत`,
    whereNote: (free) => (free > 0 ? `त्यातले ${rupees(free)} मोकळे आहेत` : 'आता त्यातलं काही मोकळं नाही'),
    paused: 'थांबवलं आहे', pausedNote: 'याचे पैसे मोकळे धरले जातील, आणि मी याबद्दल विचारणार नाही.',
    pause: 'थांबवा', again: 'पुन्हा सुरू करा', remove: 'ध्येय काढा',
    done: 'सगळे पैसे जमले', doneNote: 'हवं तेव्हा वापरा. ध्येय पूर्ण केलं की त्याचे पैसे पुन्हा मोकळे होतील.',
    finish: 'ध्येय पूर्ण करा', next: 'पुढचं ध्येय निवडा',
  },
  checked: {
    now: (when) => `${mr(when, 'च्या')} बँक बॅलन्सशी जुळवलं.`,
    old: (date) => `बँकेने शेवटचं ${mr(date, 'ला')} सांगितलं, म्हणून आज किती आहेत हे मी सांगू शकत नाही.`,
    none: 'बँक बॅलन्स अजून माहीत नाही, म्हणून मी हे तपासू शकत नाही.',
    part: (n) => `तुम्ही ${rupees(n)} तुमच्या दुसऱ्या खात्यात पाठवले. त्याचा बॅलन्स लिहा, मग मी सगळं तपासेन.`,
    add: 'बॅलन्स लिहा',
    today: 'आज', yesterday: 'काल',
  },
  holds: {
    title: (n) => `तुमचे ${rupees(n)} कुठे आहेत`, plain: 'तुमचे पैसे कुठे आहेत',
    card: 'कार्डांचे बाकी', coming: 'पुढची बिलं', budgets: 'तुमची बजेट्स', cushion: 'बँकेत नेहमी राहू द्या', goal: (name) => `व्हर्च्युअल वॉलेट, ${name}`, free: 'वाचवता येतील',
    of: (n) => `${rupees(n)} पैकी`,
    isFree: (n) => `${rupees(n)} वाचवता येतील`, freeNote: 'कोणत्याही बिलाला, बजेटला किंवा ध्येयाला ते नको आहेत.',
    none: 'आता काही मोकळं नाही', noneNote: 'सगळ्या पैशांचं काम ठरलं आहे.',
    short: (n) => `${rupees(n)} कमी`, shortNote: 'बँकेत आता इतके पैसे नाहीत.',
    start: 'कशासाठी तरी जमवा',
  },
  cushion: {
    title: 'बँकेत नेहमी राहू द्या', off: 'ठरवलेलं नाही', note: 'इतके पैसे कधीच मोकळे धरले जात नाहीत. किती, ते तुम्ही ठरवता.',
    ask: 'किती पैसे नेहमी राहावेत?', other: 'दुसरी रक्कम', set: (n) => `${rupees(n)} ठेवा`, remove: 'हे काढून टाका',
    below: (n) => `आता त्यापेक्षा ${rupees(n)} कमी आहेत.`,
    did: (n) => `${rupees(n)} नेहमी बँकेत राहतील`, gone: 'आता कोणतीही रक्कम वेगळी नाही',
    under: (by, cushion) => `तुम्ही नेहमी ठेवता त्या ${rupees(cushion)} पेक्षा ${rupees(by)} कमी`,
    after: (name, date) => `${mr(date, 'ला')} ${name} नंतर.`,
    see: 'काय मोकळं आहे ते बघा',
  },
  pay: {
    title: (n) => `पगार आला, ${rupees(n)}`,
    body: (n, goal, rest) => `${mr(goal, 'साठी')} ${rupees(n)} व्हर्च्युअल वॉलेटमध्ये टाकायचे? ${rupees(rest)} बिलं आणि बजेटसाठी राहतील.`,
    put: (n) => `${rupees(n)} टाका`, other: 'दुसरी रक्कम', leave: 'आता नको',
  },
  left: { title: (month, n) => `${mr(month, 'चे')} ${rupees(n)} उरले`, body: (n, goal) => `${mr(goal, 'साठी')} ${rupees(n)} व्हर्च्युअल वॉलेटमध्ये टाकायचे?`, leave: 'राहू द्या' },
  spent: { title: (n, name, goal) => `${mr(name, 'ला')} ${rupees(n)}. ते ${mr(goal, 'साठी')} होते का?`, body: 'मग ते ध्येयासाठी दिले असं धरेन, बजेटमध्ये नाही.', yes: 'हो', no: 'नाही' },
  reached: { title: (goal) => `${mr(goal, 'चे')} सगळे पैसे जमले`, body: 'सगळे पैसे आहेत, हवं तेव्हा वापरा.', action: 'बघा' },
  shrunk: (goal, has, of) => `${mr(goal, 'चे')} ${rupees(of)} पैकी आता ${rupees(has)} आहेत`,
  sheet: {
    add: (goal) => `${mr(goal, 'साठी')} किती?`, free: (n) => `${rupees(n)} वाचवता येतील.`, more: (n) => `फक्त ${rupees(n)} वाचवता येतील.`, enough: (goal, n) => `${mr(goal, 'साठी')} फक्त ${rupees(n)} हवेत.`, none: 'आता काही मोकळं नाही, म्हणून टाकायला काही नाही.',
    out: 'किती हवेत?', has: (n) => `व्हर्च्युअल वॉलेटमध्ये ${rupees(n)} आहेत.`, outMore: (n) => `व्हर्च्युअल वॉलेटमध्ये ${rupees(n)} च आहेत.`, all: (n) => `सगळे, ${rupees(n)}`, rest: (n) => `जेवढे बाकी आहेत, ${rupees(n)}`,
  },
  did: {
    add: (n, goal) => `${mr(goal, 'साठी')} ${rupees(n)} व्हर्च्युअल वॉलेटमध्ये आहेत`,
    out: (n) => `${rupees(n)} पुन्हा मोकळे आहेत`,
    paid: (n, goal) => `${rupees(n)} ${mr(goal, 'साठी')} दिले असं धरलं`,
    finished: (goal, n) => `${goal} पूर्ण झालं${n ? `, आणि ${rupees(n)} पुन्हा मोकळे आहेत` : ''}`,
    removed: (goal, n) => `${goal} काढलं${n ? `, आणि ${rupees(n)} पुन्हा मोकळे आहेत` : ''}`,
    paused: (goal, n) => `${goal} थांबवलं${n ? `, आणि ${rupees(n)} सध्या मोकळे आहेत` : ''}`,
  },
};

export const goalCopy = inEvery<GoalCopy>('goalCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });

/** How we know the wallet is there, or why we can't say. An old balance is never told as today's. */
export function checkedWords(g: Pick<GoalState, 'checked' | 'told' | 'away'>, now: Date, lang: Lang): string {
  const say = goalCopy[lang].checked;
  if (g.checked === 'none' || !g.told) return say.none;
  if (g.checked === 'part') return say.part(g.away ?? 0);
  const d = new Date(g.told);
  const before = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const day = dayKey(d) === dayKey(now) ? say.today : dayKey(d) === dayKey(before) ? say.yesterday : longDate(d, lang);
  return g.checked === 'old' ? say.old(longDate(d, lang)) : say.now(day);
}
