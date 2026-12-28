import type { Lang } from './types.ts';

const MARATHI = /ळ|जास्त|होत(?:ोय|ेय|ंय|आहे)|(?:झाल|गेल|केल)(?:ंय|ाय|ेय)|(?<=\s)का\s*[?？]?\s*$|मध(ून|्ये)|साठी|ण्य|च्या|(^|[\s,])(मी|तू|आई|परवा|टाक\S*|हलव\S*|वाचव\S*|आहे\S*|किती|काय|करू|मला|माझ\S*|नको|पाहिजे|झाल\S*|उर\S*|कधी|कुठे|आणि|सांग\S*|शकतो|शकते|दिल[ेाी]|दिलं|लागल\S*|घेतल\S*|ला)(?=[\s,?.!।]|$)/;
const HINDI = /(^|[\s,])(है|हैं|कितन\S*|क्या|मुझे|मेर\S*|नहीं|चाहिए|हुआ|बच\S*|कब|कहाँ|कहां|और|में|के|की|से|सकत\S*)(?=[\s,?.!।]|$)/;

/** The answer comes in the language of the question, whatever the app is set to. Hindi typed in English letters keeps the app's own. */
export function replyLang(heard: string, app: Lang): Lang {
  const words = heard.match(/[\p{L}\p{M}]+/gu) ?? [];
  const ours = words.filter((w) => /[\u0900-\u097f]/.test(w)).length;
  if (!ours && words.length >= 3 && !romanIn(heard)) return 'en-IN';
  // Speech comes back mixed: one चाय in an English sentence doesn't make it Hindi.
  if (!ours || (app === 'en-IN' && ours * 2 < words.length)) return app;
  const [mr, hi] = [MARATHI.test(heard), HINDI.test(heard)];
  if (mr !== hi) return mr ? 'mr-IN' : 'hi-IN';
  return app === 'en-IN' ? 'hi-IN' : app;
}

/** Hindi and Marathi typed in English letters. Two such words make a sentence of it, because "se" and "par" are English too. */
const ROMAN_MR = /\b(?:kiti|majh[aeio]\w*|zal[aei]|jhal[aei]|aahe\w*|ahet?|madhe|sathi|kuthe|ks[ae]|kas[ae]|mahinya\w*|vachv\w*|vachav\w*|pahije|paishe|sang\w*|kele|kela|gele|gela|mala|amhi|tumhi|jast|kharcha)\b/gi;
const ROMAN_HI = /\b(?:hai|hain|tha|thi|kya|kitn[aei]|mer[aei]|kaise|kahan?|kyu+n?|kharch\w*|pais[ae]|kar(?:u|oon?|na|ke|do|du)|mujhe|nahi|nahin|aur|mahine|mein|ka|ki|ke|ko|pe|par|se|bacha\w*|sabse|zyada|jyada|batao|bataiye|raha|rahi|rahe|jaa?|gay[ae]|du|dun|liye|wala|wale|sakt[aei]|chahiye|abhi|aaj|yaar|bhai|kab|kam|band|itna|bhi|hua|hui|aap\w*)\b/gi;
export function romanIn(heard: string): 'hi-IN' | 'mr-IN' | undefined {
  const count = (r: RegExp) => new Set(heard.toLowerCase().match(r) ?? []).size;
  const [mr, hi] = [count(ROMAN_MR), count(ROMAN_HI)];
  if (Math.max(mr, hi) < 2) return undefined;
  return mr > hi ? 'mr-IN' : 'hi-IN';
}
/** Whether an answer is in the language and the letters it was asked in. Names of shops may be in either. */
export function isIn(say: string, lang: Lang, heard: string): boolean {
  const letters = say.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
  if (letters < 20) return true;
  const ours = (say.match(/[\u0900-\u097f]/g)?.length ?? 0) / letters;
  // Hindi and Marathi share their letters, so their small words tell which it is.
  const [mr, hi] = [MARATHI.test(say), HINDI.test(say)];
  if (lang !== 'en-IN') return ours > 0.3 && !(lang === 'mr-IN' ? hi && !mr : mr && !hi);
  return ours < 0.2 && !!romanIn(say) === !!romanIn(heard);
}

/** "Answer only in English", "हिंदी में बताओ", "मराठीत सांग": a request about the language, which holds from then on. */
export function askedLang(heard: string): Lang | undefined {
  const asks = /\b(answers?|reply|speak|talk|tell|say|explain|only|again|switch|bol\w*|batao|bataiye|jawab|sang\w*)\b|बोल|बता|जवाब|जवाब|समझा|सांग|उत्तर|सिर्फ|फक्त/i.test(heard);
  if (!asks) return undefined;
  if (/\bin english\b|\benglish (?:mein|me|only)\b|(?:इंग्लिश|अंग्रेज़ी|अंग्रेजी) ?(?:में|मे)|इंग्रजी(?:त| मध्ये)/i.test(heard)) return 'en-IN';
  if (/\bin hindi\b|\bhindi (?:mein|me|only)\b|(?:हिंदी|हिन्दी) ?(?:में|मे|त)(?![\p{L}\p{M}])/iu.test(heard)) return 'hi-IN';
  if (/\bin marathi\b|\bmarathi(?:t| (?:mein|me|madhe|only))\b|मराठी(?:त| ?(?:में|मे|मध्ये))/i.test(heard)) return 'mr-IN';
  return undefined;
}
