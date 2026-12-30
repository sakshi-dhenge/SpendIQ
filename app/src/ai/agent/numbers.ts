import { digits } from '../../core/when.ts';
import { saidPrices } from '../../services/parse.ts';
import { meaning } from './switch.ts';

/** Every number in a piece of text, so that what he says can be held against what is known. */

export type Said = { value: number; /** As it stands in the text. */ text: string; /** "About", "over", "nearly": it may be rounded. */ about: boolean; /** Half of its last digit: "1.2 lakh" may be anything near it. */ slack: number;
  /** Where it stands in the text. Below 0 when it was said in words. */ at: number; end: number; /** Rupees for sure, and not a day or a count. */ money: boolean };

const SCALES: [RegExp, number][] = [
  [/^(?:k|thousand|hazaa?r|hajaa?r|हज़ार|हज़ार|हजार|হাজার|ஆயிரம்|వెయ్యి|వేలు|వేల|ಸಾವಿರ|ആയിരം|હજાર|ਹਜ਼ਾਰ|ਹਜ਼ਾਰ|ହଜାର)$/i, 1000], [/^(?:l|lpa|lakhs?|lacs?|लाख|লাখ|লক্ষ|லட்சம்|లక్షలు|లక్షల|లక్ష|ಲಕ್ಷ|ലക്ഷം|લાખ|ਲੱਖ|ଲକ୍ଷ)$/i, 100_000], [/^(?:cr|crores?|karod|करोड़|करोड़|कोटी|কোটি|கோடி|కోట్లు|కోట్ల|కోటి|ಕೋಟಿ|കോടി|કરોડ|ਕਰੋੜ|ਕਰੋੜ|କୋଟି)$/i, 10_000_000],
];
const ABOUT_BEFORE = /(?:\b(?:about|around|nearly|almost|over|under|roughly|approximately|approx|just|than|some|kar(?:ee?|i)b|lagbhag|takree?ban|sadharan)|~|क़रीब|क़रीब|करीब|लगभग|तक़रीबन|तकरीबन|साधारण|जवळपास|सुमारे|अंदाजे|প্রায়|প্রায়|சுமார்|கிட்டத்தட்ட|ஏறக்குறைய|దాదాపు|సుమారు|ಸುಮಾರು|ಹತ್ತಿರ|ഏകദേശം|ഏതാണ്ട്|લગભગ|આશરે|ਲਗਭਗ|ਕਰੀਬ|ପ୍ରାୟ|ପାଖାପାଖି)\s*(?:₹|rs\.?)?\s*$/i;
const ABOUT_AFTER = /^\s*(?:or so\b|\+|के करीब|के क़रीब|के आसपास|से ज़्यादा|से ज्यादा|से ऊपर|से कम|च्या आसपास|पेक्षा|हून)/i;
/** A section of the tax law, a phone's model or a person's tag, which count nothing. */
const NAMES = /\b\d+[A-Z]{1,4}\b(?!\w)|\b[A-Z]{2,}-?\d+\b|\b(?:person|health|payee)_\d+\b|\b[a-z]\d+\b/g;
// "লক্ষ" is a lakh and "লক্ষ্য" is a goal, so no joining sign may follow.
const NUMBER = /(\d[\d,]*(?:\.\d+)?)(?:\s?(k|thousand|hazaa?r|hajaa?r|lpa|l|lakhs?|lacs?|crores?|cr|karod)(?![\p{L}\p{M}])|\s?(हज़ार|हज़ार|हजार|लाख|करोड़|करोड़|कोटी|হাজার|লাখ|লক্ষ|কোটি|ஆயிரம்|லட்சம்|கோடி|వెయ్యి|వేలు|వేల|లక్షలు|లక్షల|లక్ష|కోట్లు|కోట్ల|కోటి|ಸಾವಿರ|ಲಕ್ಷ|ಕೋಟಿ|ആയിരം|ലക്ഷം|കോടി|હજાર|લાખ|કરોડ|ਹਜ਼ਾਰ|ਹਜ਼ਾਰ|ਲੱਖ|ਕਰੋੜ|ਕਰੋੜ|ହଜାର|ଲକ୍ଷ|କୋଟି)(?![\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d]))?/giu;

const RUPEES = /^\s?(?:rupees?|rupaye|rupay|rs)\b|^\s?(?:रुपय|रुपए|रूपये|টাকা|ரூபாய்|రూపాయ|ರೂಪಾಯ|രൂപ|રૂપિયા|ਰੁਪਏ|ଟଙ୍କା)/i;

export function saidIn(raw: string): Said[] {
  const text = digits(raw).replace(NAMES, (x) => (/^\d+(?:K|L|CR)$/.test(x) ? x : ' '.repeat(x.length)));
  const out: Said[] = [];
  const rest = text.replace(NUMBER, (all: string, n: string, a: string | undefined, b: string | undefined, at: number) => {
    const plain = n.replace(/,/g, '');
    const scale = SCALES.find(([is]) => is.test(a ?? b ?? ''))?.[1] ?? 1;
    const places = plain.split('.')[1]?.length ?? 0;
    out.push({ value: Number(plain) * scale, text: all.trim(), about: ABOUT_BEFORE.test(text.slice(Math.max(0, at - 24), at)) || ABOUT_AFTER.test(text.slice(at + all.length)), slack: scale > 1 || places ? (scale / 10 ** places) / 2 : 0.5, at, end: at + all.length, money: scale > 1 || /(?:₹|\brs\.?|\binr)\s*$/i.test(text.slice(Math.max(0, at - 5), at)) || RUPEES.test(text.slice(at + all.length)) });
    return ' . ';
  });
  // Amounts in words are read only beside a word for money or a scale: "saath" is sixty and also "together".
  if (IN_WORDS.test(rest)) for (const value of saidPrices(rest)) if (value > 12) out.push({ value, text: String(value), about: true, slack: 0.5, at: -1, end: -1, money: true });
  return out;
}
const IN_WORDS = /(?<![\p{L}\p{M}])(?:hundred|thousand|lakhs?|crores?|rupees?|hazaa?r|rupaye|rupay|सौ|शंभर|हज़ार|हज़ार|हजार|लाख|करोड़|करोड़|कोटी|रुपये|रुपए)(?![\p{L}\p{M}])|[\p{L}\p{M}]शे(?![\p{L}\p{M}])/iu;

/** Everything a text may be quoted for. */
export function numbersOf(texts: Iterable<string>): Set<number> {
  const out = new Set<number>();
  for (const t of texts) for (const x of saidIn(t)) out.add(x.value);
  return out;
}

const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by + 1e-9;
/** Two digits and then zeros, or a five: how people round. */
const isRound = (n: number) => n % (10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1) / 2 || 1) === 0;
/** How far "about ₹15,000" may be from what it stands for: half of its last digit that isn't a zero, and never more than a twentieth. */
const rounded = (n: number) => { let step = 1; while (n % (step * 10) === 0 && step < n) step *= 10; return step / 2; };
/** Counts up to a dozen say nothing about money. Everything else has to be there, to the rupee or honestly rounded. */
export function isKnown(x: Pick<Said, 'value' | 'about' | 'slack'> & { text?: string }, known: ReadonlySet<number>): boolean {
  if (x.value <= 12 && Number.isInteger(x.value)) return true;
  for (const k of known) {
    if (near(x.value, k, x.slack)) return true;
    if (x.about && (meaning.on ? near(x.value, k, Math.min(rounded(x.value), k * 0.05)) : isRound(x.value) && near(x.value, k, k * 0.1))) return true;
  }
  return false;
}

export function firstRupees(text: string): number | undefined {
  const m = /₹\s?([\d,]+(?:\.\d+)?)/.exec(digits(text));
  return m ? Number(m[1].replace(/,/g, '')) : undefined;
}

/**
 * "₹30,400: ₹7,000 for petrol and ₹23,400 for the EMI". An amount that can be worked out from those beside it is right when they are: a sum
 * or a difference of them, one of them so many times or shared by so many, or a share of one in another. The text shows the parts, so anybody can check it.
 */
export function madeFrom(text: string, known: ReadonlySet<number>): (x: Pick<Said, 'value' | 'slack'>) => boolean {
  const all = saidIn(text);
  const parts = [...new Set(all.filter((x) => x.value > 31 && isKnown(x, known)).map((x) => x.value))].slice(0, 15);
  const few = parts.slice(0, 7);
  const counts = [...new Set(all.filter((x) => !x.money && x.value > 1 && x.value <= 366).map((x) => x.value))].slice(0, 6);
  // Any few of them, or a whole list in the order it is written. More ways than these would prove a wrong amount by chance.
  const sums = new Set([0]);
  for (const n of few) for (const was of [...sums]) sums.add(was + n);
  parts.forEach((_, i) => parts.slice(i).reduce((sum, n) => { sums.add(sum + n); return sum + n; }, 0));
  return ({ value: n, slack }) => [...sums].some((a) => near(a, n, slack) || few.some((b) => near(Math.abs(b - a), n, slack)))
    || few.some((a) => counts.some((c) => near(a * c, n, slack) || near(a / c, n, Math.max(1, slack)) || few.some((b) => near(Math.abs(b - a * c), n, slack))))
    || (n <= 100 && few.some((a) => few.some((b) => b > a && near((100 * a) / b, n, 1))));
}
