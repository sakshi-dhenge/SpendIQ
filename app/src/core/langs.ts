/** The languages of the app, as Sarvam writes them. The words of the first three stand beside each other in every file of `i18n/`. */
export const FIRST = ['en-IN', 'hi-IN', 'mr-IN'] as const;
export const LATER = ['bn-IN', 'ta-IN', 'te-IN', 'kn-IN', 'ml-IN', 'gu-IN', 'pa-IN', 'od-IN'] as const;
export type First = (typeof FIRST)[number];
export type Later = (typeof LATER)[number];
export type Lang = First | Later;
export const LANGS: readonly Lang[] = [...FIRST, ...LATER];

/** Each language in its own words and letters, wherever one is chosen: English first, the two written beside it, and then the rest. */
export const LANGUAGES: Record<Lang, { name: string; hello: string }> = {
  'en-IN': { name: 'English', hello: 'Hello.' },
  'hi-IN': { name: 'हिन्दी', hello: 'नमस्ते।' },
  'mr-IN': { name: 'मराठी', hello: 'नमस्कार.' },
  'bn-IN': { name: 'বাংলা', hello: 'নমস্কার।' },
  'ta-IN': { name: 'தமிழ்', hello: 'வணக்கம்.' },
  'te-IN': { name: 'తెలుగు', hello: 'నమస్కారం.' },
  'kn-IN': { name: 'ಕನ್ನಡ', hello: 'ನಮಸ್ಕಾರ.' },
  'ml-IN': { name: 'മലയാളം', hello: 'നമസ്കാരം.' },
  'gu-IN': { name: 'ગુજરાતી', hello: 'નમસ્તે.' },
  'pa-IN': { name: 'ਪੰਜਾਬੀ', hello: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ।' },
  'od-IN': { name: 'ଓଡ଼ିଆ', hello: 'ନମସ୍କାର।' },
};

export const isLater = (lang: Lang): lang is Later => (LATER as readonly Lang[]).includes(lang);

/** What a sentence ends with: a danda in four of the languages, and a full stop in the others. */
export const stopOf = (lang: Lang) => (lang === 'hi-IN' || lang === 'bn-IN' || lang === 'pa-IN' || lang === 'od-IN' ? '।' : '.');

/** The nine alphabets stand one after another, 128 signs each. Hindi and Marathi share the first. The danda is in the first too, but Bengali, Punjabi and Odia end with it. */
const ALPHABETS: readonly Lang[] = ['hi-IN', 'bn-IN', 'pa-IN', 'gu-IN', 'od-IN', 'ta-IN', 'te-IN', 'kn-IN', 'ml-IN'];
const OURS = /[\u0900-\u0963\u0966-\u0d7f]/;
/** Whose letters a text is written in, by the first one that isn't Latin: `hi-IN` stands for Marathi too. Undefined for English letters. */
export const lettersIn = (text: string): Lang | undefined => { const at = text.search(OURS); return at < 0 ? undefined : ALPHABETS[(text.charCodeAt(at) - 0x900) >> 7]; };

/** Hindi and Marathi share theirs. */
const alphabetOf = (lang: Lang) => (lang === 'mr-IN' ? 'hi-IN' : lang);
/** How much of a text is in the letters of a language, from 0 to 1. For English, how much of it is not in anybody else's. */
export function shareOf(text: string, lang: Lang): number {
  const all = text.match(/[\p{L}\p{M}]/gu) ?? [];
  const own = lang === 'en-IN' ? undefined : alphabetOf(lang);
  return all.length ? all.filter((ch) => lettersIn(ch) === own).length / all.length : 0;
}
const JOINED: Record<string, string> = { 'ൺ': 'ण', 'ൻ': 'न', 'ർ': 'र', 'ൽ': 'ल', 'ൾ': 'ळ', 'ൿ': 'क', 'ੰ': 'ं', 'ੱ': '' };
/** The same sounds in Devanagari, because each alphabet has them in the same order. It is for comparing names, never for reading. */
export const asDevanagari = (text: string) => text.replace(/ਸ\u0a3c|\u0a36/g, 'श').replace(/[\u0980-\u0d7f]/g, (ch) => JOINED[ch] ?? String.fromCharCode(0x900 + (ch.charCodeAt(0) & 0x7f)));

/** About how wide one of our letters is, in parts of its size. Signs over and under a letter take no room, and Tamil and Malayalam are the widest. */
export function letterWidth(ch: string): number {
  if (/\p{Mn}/u.test(ch)) return 0;
  const lang = lettersIn(ch);
  const beside = /\p{Mc}/u.test(ch);
  if (lang === 'ta-IN' || lang === 'ml-IN') return beside ? 0.7 : 0.98;
  if (lang === 'te-IN' || lang === 'kn-IN' || lang === 'od-IN') return beside ? 0.45 : 0.84;
  return beside ? 0.32 : 0.68;
}

/** The rest of the world calls Odia `or-IN`: a browser, the phone's voices, and Sarvam's live hearing. */
export const worldTag = (lang: Lang) => (lang === 'od-IN' ? 'or-IN' : lang);
/** Ours for a phone's or a browser's language, such as "ta", "ta-LK" or "or_IN". */
export function langOf(tag: string): Lang | undefined {
  const [code] = tag.toLowerCase().split(/[-_]/);
  return LANGS.find((l) => l.startsWith(`${code === 'or' ? 'od' : code}-`));
}
