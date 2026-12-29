import type { Tip } from '../brain/tips.ts';
import { longDate, rupees } from '../core/format.ts';
import type { GoalState, PayOffer } from '../core/goal.ts';
import { keptApart } from '../core/merchants.ts';
import type { Category, Goal, Lang } from '../core/types.ts';
import { inEvery } from './every.ts';
import { checkedWords, goalCopy } from './goal.ts';
import { payeeName } from './payee.ts';
import { waysCopy, wayWords } from './ways.ts';
import { categoryWords, mr, type CategoryWords as W } from './words.ts';

/** The Goals page says the day, draws the way there, and names one thing to do. These are all of its words. */
const en = {
  /** The one thing to take away: the day. */
  by: (date: string) => `There by ${date}`,
  noDay: 'No day for it yet',
  /** On a goal's card. */
  left: (n: number) => `${rupees(n)} to go`, full: 'All saved', add: 'Add a goal',
  /** The picture, for somebody who hears it. */
  line: (saved: number, target: number, date?: string) => `${rupees(saved)} saved of ${rupees(target)}${date ? `, there by ${date}` : ''}`,
  today: 'Today',
  /** A regular payment of theirs that is for this goal. */
  fedAll: (n: number) => `${rupees(n)} goes there every month by itself`, fedNote: 'That is enough, so there is nothing to add.',
  fed: (n: number) => `Another ${rupees(n)} goes there every month by itself.`,
  others: 'The goals you need sooner take all that a month leaves.',
  tips: 'Get there sooner', picks: 'Chanakya’s picks for today',
  put: (n: number) => `Put ${rupees(n)} aside today`, putNote: 'It’s free now. No bill or budget needs it.',
  putNow: (n: number) => `Put ${rupees(n)} aside`,
  /** In weeks from four of them on, and in months from four of those, so that a list of them can be compared. */
  sooner: (days: number) => (days >= 120 ? `${Math.round(days / 30)} months sooner` : days >= 28 ? `${Math.round(days / 7)} weeks sooner` : `${days === 1 ? '1 day' : `${days} days`} sooner`),
  /** Under the amount that is still missing, on Home. */
  toGo: (date?: string) => (date ? `to go by ${date}` : 'to go'),
  each: (n: number, payday: boolean) => `Put aside ${rupees(n)} each ${payday ? 'payday' : 'month'}`,
  last: (payday: boolean) => `Put that aside ${payday ? 'on your next payday' : 'next month'}, and you’re there`,
  nothing: 'A usual month leaves nothing to put aside',
  nothingNote: 'See what you could keep from other spending.',
  next: (date: string) => `The next one is ${date}. I’ll ask you then.`,
  here: 'Your pay has come, so you can do it now.',
  late: (date: string) => `You wanted it by ${date}. Money you put aside today brings it closer.`,
  tooSoon: (date: string) => `You wanted it by ${date}. That needs more than a usual month leaves.`,
  gone: (date: string) => `${date} has passed, so I counted on from today.`,
  /** Something else needs what they put aside. */
  took: {
    card: 'Your card bill needs money you had put aside.',
    cushion: 'What you always keep in the bank comes before the money you put aside.',
    budget: (w: W) => `${w.name} went over, and needs money you had put aside.`,
    payment: (name: string) => `${name} needed money you had put aside.`,
    other: 'This month needs money you had put aside.',
    back: 'It counts again when your bank has room.',
  },
  ready: 'It’s ready to use', readyNote: 'Finishing the goal makes its money free again.',
  none: 'Nothing saved yet',
  safe: { bank: 'It’s still in your bank.', part: 'Part of it is paid. The rest is still in your bank.', paid: 'All of it is already paid.', invested: 'All of it is invested.', none: 'Money you put aside stays in your bank.' },
  aside: 'Put money aside', out: 'Take money out',
  /** Said where money is put aside, for somebody who has never heard of it. */
  wallet: 'It goes in your virtual wallet. The money stays in your bank, and SpendIQ only keeps count of it.',
  /** Nothing is offered to take out while the bank doesn't have all of it. */
  cantOut: 'Your bank needs this money for something else now, so there is nothing to take out.',
  tookOut: (n: number) => `${rupees(n)} is out of your virtual wallet`,
  /** The amount that should always stay, when it can't all be there, or nobody can say. */
  kept: { part: (has: number, all: number) => (has ? `${rupees(has)} of the ${rupees(all)} is covered now` : `The bank can’t keep ${rupees(all)} yet`), unsure: (n: number) => `You want ${rupees(n)} to stay in the bank` },
};
type Copy = typeof en;

const hi: Copy = {
  by: (date) => `${date} तक पूरा`,
  noDay: 'अभी कोई दिन तय नहीं',
  left: (n) => `${rupees(n)} और चाहिए`, full: 'पूरे जुड़ गए', add: 'लक्ष्य जोड़ें',
  line: (saved, target, date) => `${rupees(target)} में से ${rupees(saved)} जुड़े${date ? `, ${date} तक पूरा` : ''}`,
  today: 'आज',
  fedAll: (n) => `हर महीने ${rupees(n)} इसमें अपने आप जाते हैं`, fedNote: 'इतना काफ़ी है, और कुछ रखने की ज़रूरत नहीं।',
  fed: (n) => `इसके अलावा हर महीने ${rupees(n)} अपने आप जाते हैं।`,
  others: 'महीने में जो बचता है, वह पहले वाले लक्ष्यों में जाता है।',
  tips: 'जल्दी पहुँचें', picks: 'आज के लिए चाणक्य के सुझाव',
  put: (n) => `आज ${rupees(n)} अलग रखें`, putNote: 'ये अभी खाली हैं। किसी बिल या बजट को इनकी ज़रूरत नहीं।',
  putNow: (n) => `${rupees(n)} अलग रखें`,
  sooner: (days) => (days >= 120 ? `${Math.round(days / 30)} महीने पहले` : days >= 28 ? `${Math.round(days / 7)} हफ़्ते पहले` : `${days} दिन पहले`),
  toGo: (date) => (date ? `और चाहिए, ${date} तक` : 'और चाहिए'),
  each: (n, payday) => `हर ${payday ? 'सैलरी पर' : 'महीने'} ${rupees(n)} अलग रखें`,
  last: (payday) => `${payday ? 'अगली सैलरी पर' : 'अगले महीने'} इतने अलग रखें, तो पूरा हो जाएगा`,
  nothing: 'आम महीने में अलग रखने को कुछ नहीं बचता',
  nothingNote: 'देखें कि बाकी खर्च में से क्या बच सकता है।',
  next: (date) => `अगली बार ${date} को। तब मैं पूछूँगा।`,
  here: 'सैलरी आ गई है, तो अभी रख सकते हैं।',
  late: (date) => `आप इसे ${date} तक चाहते थे। आज अलग रखे पैसे इसे करीब लाएँगे।`,
  tooSoon: (date) => `${date} तक के लिए उससे ज़्यादा चाहिए, जितना आम महीने में बचता है।`,
  gone: (date) => `${date} निकल गया, इसलिए आज से आगे गिना है।`,
  took: {
    card: 'अलग रखे पैसों की ज़रूरत अभी कार्ड के बिल को है।',
    cushion: 'जो पैसे आप बैंक में हमेशा रखते हैं, अलग रखे पैसे उनके बाद आते हैं।',
    budget: (w) => `${w.budget} ऊपर गया, इसलिए अलग रखे पैसे वहाँ चाहिए।`,
    payment: (name) => `अलग रखे पैसों की ज़रूरत ${name} में पड़ी।`,
    other: 'अलग रखे पैसों की ज़रूरत इस महीने है।',
    back: 'बैंक में जगह बनते ही वे फिर गिने जाएँगे।',
  },
  ready: 'अब इस्तेमाल कर सकते हैं', readyNote: 'लक्ष्य पूरा करने पर इसके पैसे फिर खाली हो जाएँगे।',
  none: 'अभी कुछ नहीं जुड़ा',
  safe: { bank: 'ये आपके बैंक में ही हैं।', part: 'कुछ दे चुके हैं। बाकी आपके बैंक में ही हैं।', paid: 'ये सब दे चुके हैं।', invested: 'ये सब निवेश हो चुके हैं।', none: 'अलग रखे पैसे आपके बैंक में ही रहते हैं।' },
  aside: 'पैसे अलग रखें', out: 'पैसे निकालें',
  wallet: 'ये आपके वर्चुअल वॉलेट में जाएँगे। पैसे बैंक में ही रहते हैं, SpendIQ सिर्फ़ हिसाब रखता है।',
  cantOut: 'बैंक को अभी इन पैसों की ज़रूरत कहीं और है, इसलिए निकालने को कुछ नहीं है।',
  tookOut: (n) => `वर्चुअल वॉलेट से ${rupees(n)} निकाले`,
  kept: { part: (has, all) => (has ? `${rupees(all)} में से अभी ${rupees(has)} रखे जा सकते हैं` : `बैंक में अभी ${rupees(all)} रखने की जगह नहीं है`), unsure: (n) => `आप बैंक में हमेशा ${rupees(n)} रखना चाहते हैं` },
};

const mrCopy: Copy = {
  by: (date) => `${mr(date, 'पर्यंत')} पूर्ण`,
  noDay: 'अजून दिवस ठरलेला नाही',
  left: (n) => `आणखी ${rupees(n)} हवेत`, full: 'सगळे जमले', add: 'ध्येय जोडा',
  line: (saved, target, date) => `${rupees(target)} पैकी ${rupees(saved)} जमले${date ? `, ${mr(date, 'पर्यंत')} पूर्ण` : ''}`,
  today: 'आज',
  fedAll: (n) => `दर महिन्याला ${rupees(n)} यात आपोआप जातात`, fedNote: 'एवढे पुरेसे आहेत, आणखी काही ठेवायची गरज नाही.',
  fed: (n) => `शिवाय दर महिन्याला ${rupees(n)} आपोआप जातात.`,
  others: 'महिन्यात जे उरतं ते आधीच्या ध्येयांसाठी लागतं.',
  tips: 'लवकर पोहोचा', picks: 'आजसाठी चाणक्यचे सल्ले',
  put: (n) => `आज ${rupees(n)} बाजूला ठेवा`, putNote: 'ते आता मोकळे आहेत. कोणत्याही बिलाला किंवा बजेटला त्यांची गरज नाही.',
  putNow: (n) => `${rupees(n)} बाजूला ठेवा`,
  sooner: (days) => (days >= 120 ? `${Math.round(days / 30)} महिने आधी` : days >= 28 ? `${Math.round(days / 7)} आठवडे आधी` : `${days} दिवस आधी`),
  toGo: (date) => (date ? `आणखी हवेत, ${mr(date, 'पर्यंत')}` : 'आणखी हवेत'),
  each: (n, payday) => `${payday ? 'प्रत्येक पगाराला' : 'दर महिन्याला'} ${rupees(n)} बाजूला ठेवा`,
  last: (payday) => `${payday ? 'पुढच्या पगाराला' : 'पुढच्या महिन्यात'} एवढे बाजूला ठेवा, म्हणजे पूर्ण होईल`,
  nothing: 'नेहमीच्या महिन्यात बाजूला ठेवायला काही उरत नाही',
  nothingNote: 'बाकीच्या खर्चातून काय वाचू शकतं ते बघा.',
  next: (date) => `पुढची वेळ ${mr(date, 'ला')}. तेव्हा मी विचारेन.`,
  here: 'पगार आला आहे, म्हणून आताच ठेवता येतील.',
  late: (date) => `तुम्हाला ते ${mr(date, 'पर्यंत')} हवं होतं. आज बाजूला ठेवलेले पैसे ते जवळ आणतील.`,
  tooSoon: (date) => `${mr(date, 'पर्यंत')} नेहमीच्या महिन्यात उरतात त्यापेक्षा जास्त हवेत.`,
  gone: (date) => `${date} ही तारीख गेली, म्हणून आजपासून पुढे मोजलं आहे.`,
  took: {
    card: 'बाजूला ठेवलेले पैसे आता कार्डच्या बिलासाठी हवेत.',
    cushion: 'जे पैसे तुम्ही बँकेत नेहमी ठेवता, त्यांच्यानंतर बाजूला ठेवलेले पैसे येतात.',
    budget: (w) => `${w.budget} जास्त झालं, म्हणून बाजूला ठेवलेले पैसे तिथे हवेत.`,
    payment: (name) => `बाजूला ठेवलेले पैसे ${mr(name, 'साठी')} लागले.`,
    other: 'बाजूला ठेवलेले पैसे या महिन्यासाठी हवेत.',
    back: 'बँकेत जागा झाली की ते पुन्हा मोजले जातील.',
  },
  ready: 'आता वापरता येतील', readyNote: 'ध्येय पूर्ण केलं की त्याचे पैसे पुन्हा मोकळे होतील.',
  none: 'अजून काही जमलं नाही',
  safe: { bank: 'ते तुमच्या बँकेतच आहेत.', part: 'काही दिले आहेत. बाकीचे तुमच्या बँकेतच आहेत.', paid: 'ते सगळे दिले आहेत.', invested: 'ते सगळे गुंतवले आहेत.', none: 'बाजूला ठेवलेले पैसे तुमच्या बँकेतच राहतात.' },
  aside: 'पैसे बाजूला ठेवा', out: 'पैसे काढा',
  wallet: 'ते तुमच्या व्हर्च्युअल वॉलेटमध्ये जातील. पैसे बँकेतच राहतात, SpendIQ फक्त हिशोब ठेवतं.',
  cantOut: 'बँकेला आता हे पैसे दुसरीकडे हवेत, म्हणून काढायला काही नाही.',
  tookOut: (n) => `व्हर्च्युअल वॉलेटमधून ${rupees(n)} काढले`,
  kept: { part: (has, all) => (has ? `${rupees(all)} पैकी आता ${rupees(has)} ठेवता येतात` : `बँकेत आता ${rupees(all)} ठेवता येत नाहीत`), unsure: (n) => `तुम्हाला बँकेत नेहमी ${rupees(n)} ठेवायचे आहेत` },
};
export const goalPageCopy = inEvery<Copy>('goalPageCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });

/** What is true the moment they choose an amount that should always stay. `has` is what the bank can keep of it today, and it is left out while the balance isn't known. */
export const cushionSaid = (n: number, has: number | undefined, lang: Lang) => (has === undefined ? goalPageCopy[lang].kept.unsure(n) : has < n ? goalPageCopy[lang].kept.part(has, n) : goalCopy[lang].cushion.did(n));

/** What a tip says to do. */
export const tipTitle = (x: Tip, lang: Lang) => (x.way ? wayWords(x.way, lang).title : goalPageCopy[lang].put(x.put!));

/** A day of a goal, with its year once it is most of a year away. */
export const goalDay = (d: Date, now: Date, lang: Lang) => longDate(d, lang) + (+d - +now > 300 * 86_400_000 ? ` ${d.getFullYear()}` : '');
/** How far the goal is, in the same words on its page and on Home. */
export const toGoWords = (g: GoalState, now: Date, lang: Lang) => goalPageCopy[lang].toGo(g.arrivesOn && goalDay(g.arrivesOn, now, lang));

/** The one thing to press, by what can be done today. */
export type Press = 'finish' | 'again' | 'balance' | 'aside' | 'move' | 'ways';
export type GoalPage = { /** The day, or why there is none. */ head: string; title: string; note?: string; press?: { do: Press; label: string }; /** Beside the row that opens where the money is. */ row: string; safe: string };
type Around = { now: Date; lang: Lang; can: number; categories: Category[]; /** The next payday, when their pay has been seen. */ next?: Date; offer?: PayOffer };

export function goalPage(goal: Goal, g: GoalState, { now, lang, can, categories, next, offer }: Around): GoalPage {
  const [say, old] = [goalPageCopy[lang], goalCopy[lang]];
  const on = (d: Date) => goalDay(d, now, lang);
  const foot = {
    row: g.saved ? old.page.from : say.none,
    // Without today's balance nobody can say it is there, only that nothing moves it.
    safe: !g.saved || g.checked !== 'now' ? say.safe.none : !g.paid ? say.safe.bank : g.wallet ? say.safe.part : g.payments.every((s) => keptApart(s) === 'invest') ? say.safe.invested : say.safe.paid,
  };
  if (!g.left) return { ...foot, head: say.full, title: say.ready, note: say.readyNote, press: { do: 'finish', label: old.page.finish } };
  if (goal.paused) return { ...foot, head: old.page.paused, title: old.page.pausedNote, press: { do: 'again', label: old.page.again } };

  const amount = Math.min(g.each, g.left);
  const passed = +g.by <= +new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const { took } = g;
  const press = (what: Press, label: string) => ({ press: { do: what, label } });
  const enough = !amount && g.fed && g.fits;
  return {
    ...foot,
    head: g.arrivesOn ? say.by(on(g.arrivesOn)) : say.noDay,
    title: !amount ? (g.fed ? say.fedAll(g.fed) : say.nothing) : amount >= g.left ? say.last(!!next) : say.each(amount, !!next),
    note: g.short && g.checked === 'now'
      ? `${!took ? say.took.other : 'card' in took ? say.took.card : 'cushion' in took ? say.took.cushion : 'budget' in took ? say.took.budget(categoryWords(lang, categories.find((k) => k.id === took.budget)!)) : say.took.payment(took.spend.item || payeeName(took.spend.merchant, lang))} ${say.took.back}`
      : g.checked !== 'now' ? checkedWords(g, now, lang) : enough ? say.fedNote : !amount ? (g.sooner ? say.others : say.nothingNote) : passed ? say.gone(on(g.by)) : !g.fits ? (can ? say.late : say.tooSoon)(on(g.by)) : offer ? say.here : g.fed ? say.fed(g.fed) : next && say.next(on(next)),
    ...(g.checked !== 'now' ? press('balance', old.checked.add) : enough ? {} : can ? press('aside', say.aside) : g.fits ? {} : g.arrivesOn ? press('move', old.page.makeIt(on(g.arrivesOn))) : press('ways', waysCopy[lang].title)),
  };
}
