import type { Lang } from './types.ts';

const MARATHI = /ळ|मध(ून|्ये)|साठी|ण्य|च्या|(^|[\s,])(मी|तू|आई|परवा|टाक\S*|हलव\S*|वाचव\S*|आहे\S*|किती|काय|करू|मला|माझ\S*|नको|पाहिजे|झाल\S*|उर\S*|कधी|कुठे|आणि|सांग\S*|शकतो|शकते|दिल[ेाी]|दिलं|लागल\S*|घेतल\S*|ला)(?=[\s,?.!।]|$)/;
const HINDI = /(^|[\s,])(है|हैं|कितन\S*|क्या|मुझे|मेर\S*|नहीं|चाहिए|हुआ|बच\S*|कब|कहाँ|कहां|और|में|के|की|का|से|सकत\S*)(?=[\s,?.!।]|$)/;

/** A question in Hindi gets its answer in Hindi, whatever language the app is set to. Hindi typed in English letters keeps the app's own. */
export function replyLang(heard: string, app: Lang): Lang {
  if (!/[\u0900-\u097f]/.test(heard)) return app;
  const [mr, hi] = [MARATHI.test(heard), HINDI.test(heard)];
  if (mr !== hi) return mr ? 'mr-IN' : 'hi-IN';
  return app === 'en-IN' ? 'hi-IN' : app;
}
