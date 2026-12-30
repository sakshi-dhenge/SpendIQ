/**
 * What amounts alone don't show: whether a word of size fits them, whether a day he names is one they paid on, and whether a
 * question to tap is theirs to ask. `check.ts` holds every answer against these.
 */

const amountsIn = (s: string) => [...s.matchAll(/₹\s?(\d[\d,]*)/g)].map((m) => Number(m[1].replace(/,/g, '')));
const sentences = (say: string) => say.split(/(?<=[.।!?])\s+|\n+/).filter(Boolean);

const FAR = /\b(?:far|much|way|a lot|well) (?:above|over|more|higher|below|less|lower|under|beyond)\b|\b(?:double|twice)\b|(?:बहुत|काफ़ी|काफी|कहीं|कहीं) (?:ज़्यादा|ज्यादा|अधिक|ऊपर|कम)|(?:खूप|बरंच|बरेच) (?:जास्त|अधिक|कमी)|\b(?:bahut|kaafi|kahin|khup) (?:zyada|jyada|jast|kam|upar)\b/i;
const NEARLY = /\b(?:nearly|almost|just about) (?:used up|gone|finished|over|spent|full|empty|at (?:its|the) limit)\b|\b(?:nearly|almost) at (?:its|the) limit\b|\brunning (?:low|out)\b|(?:लगभग|करीब-करीब|तकरीबन) (?:ख़?त्म|पूरा)|(?:जवळजवळ|जवळपास) (?:संप|पूर्ण)|\b(?:lagbhag|almost) (?:khatam|khatm)\b/i;
/** Under this much apart nobody would say "far", and with more than this left nothing is nearly used up. */
const [APART, LOW] = [1.3, 0.3];
export type Left = { names: string[]; left: number; limit: number };
/** A word of size that the numbers beside it don't bear out. */
export function oversized(say: string, budgets: Left[] = []): string | undefined {
  for (const s of sentences(say)) {
    const [a, b, more] = amountsIn(s);
    if (FAR.test(s) && a && b && more === undefined && Math.max(a, b) / Math.min(a, b) < APART) return `"${FAR.exec(s)![0]}" is too strong for ₹${a} beside ₹${b}. Say "a little", or only the two amounts.`;
    const of = NEARLY.test(s) && budgets.find((x) => x.limit > 0 && x.left / x.limit > LOW && x.names.some((n) => s.toLowerCase().includes(n.toLowerCase())));
    if (of) return `${of.names[0]} isn't nearly used up: ₹${of.left} of ₹${of.limit} is left. Say only what is so.`;
  }
  return undefined;
}

const MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December|जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|जानेवारी|फेब्रुवारी|एप्रिल|मे|जुलै|ऑगस्ट|सप्टेंबर|ऑक्टोबर|नोव्हेंबर|डिसेंबर';
const SOME_DAYS = new RegExp(String.raw`(?<![\d₹,])((?:\d{1,2}(?:st|nd|rd|th)?(?:\s*,\s*(?:and\s+)?|\s+(?:and|aur|ani|और|व|आणि)\s+))+\d{1,2})(?:st|nd|rd|th)?\s+(?:${MONTH})`, 'giu');
const NOT_PAID = /\b(?:no|not|nothing|none|without|didn['’]?t)\b|नहीं|नाही|कुछ न|\bnahi\w*/i;
/** Days said as a row, "on 11, 12 and 18 December". One day alone, or "1 to 26 December", is left to the results. */
export const daysSaid = (say: string): number[] => [...new Set(sentences(say).filter((s) => !NOT_PAID.test(s)).flatMap((s) => [...s.matchAll(SOME_DAYS)].flatMap((m) => (m[1].match(/\d+/g) ?? []).map(Number))))];

const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const DAY_COUNT = new RegExp(String.raw`(?<![\d₹,])(\d{1,2}|\b(?:${WORDS.join('|')}))(?: (?:of|out of)(?: the)? \d{1,2})?(?: (?:different|separate|other|whole))? (?:days\b|din\b|divas\b|दिन(?![\p{L}\p{M}])|दिवस)`, 'giu');
/** "Food on 11 of 26 days", held against the count a result by day gives. Days counted anywhere else are left alone. */
export function daysMiscounted(say: string, told: string): string | undefined {
  const lines = [...told.matchAll(/Paid on (\d+) of (\d+) days\. Nothing was paid on (\d+)/g)];
  if (!lines.length) return undefined;
  const right = new Set(lines.flatMap((m) => m.slice(1, 4).map(Number)));
  for (const [whole, n] of say.matchAll(DAY_COUNT)) {
    const count = WORDS.includes(n.toLowerCase()) ? WORDS.indexOf(n.toLowerCase()) : Number(n);
    if (count > 1 && !right.has(count) && !told.includes(`${count} days`)) return `"${whole}" is wrong: it was paid on ${lines[0][1]} of ${lines[0][2]} days.`;
  }
  return undefined;
}

/** "What is your pay?" is what he would ask. What they tap is said by them. */
const HIS = /\byou(?:r|rs)\b|\b(?:do|did|would|will|have|are) you (?:want|like|prefer|plan|have|need|know|earn|spend|pay|think|going)\b|\bshall i\b|\baap(?:k[aeio]|ko|ne)\b|\btum(?:ch\w+|ha\w*)\b|आप(?:का|की|के|को|ने)(?![\p{L}\p{M}])|तुम(?:च|्ह)/iu;
export const theirs = (next: string) => !HIS.test(next);

/** What was spent, told as what a wallet or a bank holds. `spent` are the totals looked at that no balance has. */
const HOLDS = /\b(?:wallet|balance|khat[ae] mein)\b|वॉलेट|बैलेंस|बॅलन्स|खाते में|खात्यात/i;
export const spentAsHeld = (say: string, spent: ReadonlySet<number>) => sentences(say).filter((s) => HOLDS.test(s) && !/\b(?:spent|went|spend|kharch)\b|खर्च/i.test(s)).flatMap(amountsIn).find((n) => spent.has(n));

const BELOW = /\b(?:overdrawn|overdraft|below|minus|negative|short|missing|less|owes?|under)\b|\bkam(?:i)?\b|\bkami\b|माइनस|मायनस|शून्य|ज़ीरो|जीरो|निगेटिव|ओवरड्रा|कम|कमी|शॉर्ट|மைனஸ்|மைனஸ|మైనస్|ಮೈನಸ್|മൈനസ്|মাইনাস|માઈનસ|માઇનસ|ਮਾਈਨਸ|ਮਾਇਨਸ|ମାଇନସ/i;
const UNDER = /-₹\s?(\d[\d,]*)|₹\s?(\d[\d,]*) overdrawn/g;
/** What a result gave as below zero, said as if it were there. */
export function debtAsMoney(say: string, told: string): number | undefined {
  const under = new Set([...told.matchAll(UNDER)].map((m) => Number((m[1] ?? m[2]).replace(/,/g, ''))));
  return under.size ? sentences(say).filter((s) => !BELOW.test(s)).flatMap(amountsIn).find((n) => under.has(n)) : undefined;
}

/** Whatever isn't in the picture: "the rest are larger ones like rent". */
const OTHERS = /\b(?:the (?:rest|others|remaining ones)|other (?:payments|ones)) (?:are|were|went)\b|\bthe rest (?:is|was) (?:on|at|from|like|spent|mostly|made up)\b/i;
export const restSaid = (say: string) => OTHERS.exec(sentences(say).filter((s) => !/\?\W*$/.test(s)).join(' '))?.[0];
