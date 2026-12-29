const CHILLU: Record<string, string> = { 'ൻ': 'ന', 'ർ': 'റ', 'ൽ': 'ല', 'ൾ': 'ള', 'ൺ': 'ണ' };
/** Whether a word in English letters is heard ending in a vowel: "IRCTC", "Zomato" and "BookMyShow" are, "Google" and "ATM" aren't. */
const spoken = (x: string) => (/(^|[^A-Za-z])[A-Z]{2,}$/.test(x) ? !/[FLMNRSX]$/.test(x) : /([aiouy]|[aeio]e|[aeo]w)$/i.test(x));
/** What a word becomes before an ending, and whether it then ends in a vowel. A word in English letters or a number keeps its ending apart. */
const stem = (x: string): { base: string; vowel: boolean; apart?: true; m?: true } => {
  const last = x.at(-1) ?? '';
  if (!/[\u0d00-\u0d7f]/.test(last)) return { base: `${x}-`, vowel: spoken(x), apart: true };
  if (last === 'ം') return { base: `${x.slice(0, -1)}ത്ത`, vowel: false, m: true };
  if (CHILLU[last]) return { base: x.slice(0, -1) + CHILLU[last], vowel: false };
  if (x.endsWith('ങ്')) return { base: `${x}ങ`, vowel: false };
  return last === '്' ? { base: x.slice(0, -1), vowel: false } : { base: x, vowel: true };
};
const make = (joined: string, apart: string, vowel: string) => (x: string) => { const s = stem(x); return s.base + (s.vowel ? vowel : s.apart ? apart : joined); };
/** "in" or "at": "ഡിസംബറിൽ", "Amazon-ൽ", "Swiggy-യിൽ". */
const inside = make('ിൽ', 'ൽ', 'യിൽ');
export const at = (x: string) => (x.endsWith('വീട്') ? `${x}ടിൽ` : inside(x));
/** "is in": "ബജറ്റിലാണ്". */
export const isIn = (x: string) => at(x).replace(/ൽ$/, 'ലാണ്');
/** The same for a few names: "Swiggy-യിലും Zomato-യിലും". */
export const atAll = (all: string[]) => (all.length > 1 ? all.map((x) => at(x).replace(/ൽ$/, 'ലും')).join(' ') : all.map(at).join(''));
/** "for" or "to": "ഡിന്നറിന്", "കോഫിക്ക്". */
/** "സാധനങ്ങൾ", which takes other endings than a single thing. */
const many = (x: string) => /(ങ്ങ|ക)ൾ$/.test(x);
export const to = (x: string) => { if (many(x)) return `${x}ക്ക്`; const s = stem(x); return s.base + (s.vowel ? (/([ിീെേiy]|[A-Z][A-EGIPTV]|[ei]e)$/.test(x) ? 'ക്ക്' : 'യ്ക്ക്') : s.apart ? 'ന്' : 'ിന്'); };
/** "into": "ഡിസംബറിലേക്ക്". */
export const into = (x: string) => at(x).replace(/ൽ$/, 'ലേക്ക്');
/** "from inside": "ബജറ്റിൽ നിന്ന്". */
export const from = (x: string) => `${at(x)} നിന്ന്`;
/** "of": "ഡിസംബറിന്റെ". */
const whose = make('ിന്റെ', 'ന്റെ', 'യുടെ');
export const of = (x: string) => (many(x) ? `${x.slice(0, -1)}ളുടെ` : whose(x));
/** "than": "നവംബറിനെക്കാൾ". */
export const than = (x: string) => { if (many(x)) return `${x.slice(0, -1)}ളെക്കാൾ`; const s = stem(x); return s.base + (s.m ? 'െക്കാൾ' : s.vowel ? 'യെക്കാൾ' : s.apart ? 'നെക്കാൾ' : 'ിനെക്കാൾ'); };
/** "28 ഡിസംബർ" the way it stands inside a sentence: "ഡിസംബർ 28". */
export const turned = (date: string) => date.replace(/^(\d+) (\S+)(?: (\d{4}))?$/, (_, d: string, m: string, y?: string) => `${y ? `${y} ` : ''}${m} ${d}`);
/** "on 28 December": "ഡിസംബർ 28-ന്". "ഇന്ന്" and other words stay as they are. */
export const on = (date: string) => { const x = turned(date); return /\d$/.test(x) ? `${x}-ന്` : x; };
/** "by 28 December": "ഡിസംബർ 28-നകം". */
export const within = (date: string) => { const x = turned(date); return /\d$/.test(x) ? `${x}-നകം` : `${x} വരെ`; };
/** An hour of the day, 0 to 23, with its part of the day: "രാത്രി 11". */
export const hour = (h: number) => `${h < 4 ? 'രാത്രി' : h < 6 ? 'പുലർച്ചെ' : h < 12 ? 'രാവിലെ' : h < 16 ? 'ഉച്ചയ്ക്ക്' : h < 19 ? 'വൈകിട്ട്' : 'രാത്രി'} ${h % 12 || 12}`;
