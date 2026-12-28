import type { Lang } from './types.ts';

const MARATHI = /ळ|मध(ून|्ये)|साठी|ण्य|च्या|(^|[\s,])(मी|तू|आई|परवा|टाक\S*|हलव\S*|वाचव\S*|आहे\S*|किती|काय|करू|मला|माझ\S*|नको|पाहिजे|झाल\S*|उर\S*|कधी|कुठे|आणि|सांग\S*|शकतो|शकते|दिल[ेाी]|दिलं|लागल\S*|घेतल\S*|ला)(?=[\s,?.!।]|$)/;
const HINDI = /(^|[\s,])(है|हैं|कितन\S*|क्या|मुझे|मेर\S*|नहीं|चाहिए|हुआ|बच\S*|कब|कहाँ|कहां|और|में|के|की|से|सकत\S*)(?=[\s,?.!।]|$)/;

/** A question in Hindi gets its answer in Hindi, whatever language the app is set to. Hindi typed in English letters keeps the app's own. */
export function replyLang(heard: string, app: Lang): Lang {
  const words = heard.match(/[\p{L}\p{M}]+/gu) ?? [];
  const ours = words.filter((w) => /[\u0900-\u097f]/.test(w)).length;
  // Speech comes back mixed: one चाय in an English sentence doesn't make it Hindi.
  if (!ours || (app === 'en-IN' && ours * 4 < words.length)) return app;
  const [mr, hi] = [MARATHI.test(heard), HINDI.test(heard)];
  if (mr !== hi) return mr ? 'mr-IN' : 'hi-IN';
  return app === 'en-IN' ? 'hi-IN' : app;
}
