import type { Lang, Later } from '../core/langs.ts';

/**
 * How a model is told to write each language. The server's prompts, a month's story and the phone's own corrections all ask here,
 * so a language is added to all of them in this one place.
 */
type Told = { name: string; letters: string; /** The respectful word for "you". */ you: string };
const TOLD: Record<Exclude<Lang, 'en-IN'>, Told> = {
  'hi-IN': { name: 'Hindi', letters: 'Devanagari', you: 'आप' },
  'mr-IN': { name: 'Marathi', letters: 'Devanagari', you: 'तुम्ही' },
  'bn-IN': { name: 'Bengali', letters: 'Bengali letters', you: 'আপনি' },
  'ta-IN': { name: 'Tamil', letters: 'Tamil letters', you: 'நீங்கள்' },
  'te-IN': { name: 'Telugu', letters: 'Telugu letters', you: 'మీరు' },
  'kn-IN': { name: 'Kannada', letters: 'Kannada letters', you: 'ನೀವು' },
  'ml-IN': { name: 'Malayalam', letters: 'Malayalam letters', you: 'നിങ്ങൾ' },
  'gu-IN': { name: 'Gujarati', letters: 'Gujarati letters', you: 'તમે' },
  'pa-IN': { name: 'Punjabi', letters: 'Gurmukhi letters', you: 'ਤੁਸੀਂ' },
  'od-IN': { name: 'Odia', letters: 'Odia letters', you: 'ଆପଣ' },
};

/** "Tamil". */
export const nameOf = (lang: Lang) => (lang === 'en-IN' ? 'English' : TOLD[lang].name);
/** "Tamil, in Tamil letters". */
export const inLanguage = (lang: Lang) => (lang === 'en-IN' ? 'English, with no Hindi word in it' : `${TOLD[lang].name}, in ${TOLD[lang].letters}`);
/** "Tamil typed in English letters, as they do". */
export const inEnglishLetters = (lang: Exclude<Lang, 'en-IN'>) => `${TOLD[lang].name} typed in English letters, as they do`;
export const youIn = (lang: Exclude<Lang, 'en-IN'>) => TOLD[lang].you;
/** Each with its "you", for a prompt: "நீங்கள் in Tamil, …". */
export const laterYous = (later: readonly Later[]) => later.map((l) => `${TOLD[l].you} in ${TOLD[l].name}`).join(', ');
