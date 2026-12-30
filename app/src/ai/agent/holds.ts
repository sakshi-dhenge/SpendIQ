/**
 * What amounts alone don't show: whether the days he counts are as many as were found, whether money below zero is told as money
 * they have, and whether a question to tap is theirs to ask. `check.ts` holds every answer against these.
 */

const amountsIn = (s: string) => [...s.matchAll(/₹\s?(\d[\d,]*)/g)].map((m) => Number(m[1].replace(/,/g, '')));
const sentences = (say: string) => say.split(/(?<=[.।!?])\s+|\n+/).filter(Boolean);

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
