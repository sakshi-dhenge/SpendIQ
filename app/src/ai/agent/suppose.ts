import type { Talk } from './context.ts';
import { withoutPay } from './facts.ts';

/** "If I earn nothing next month" holds for what they ask after it too, until they say that pay comes. The phone keeps it, because a model forgets. */

const SUPPOSES = /\bif\b|\bsuppose\b|\bimagine\b|\bwhat happens\b|\bnext month\b|\bagar\b|\bmaan l\w*|\bagl[ea] mahin\w*|\bjar\b|\bpudh\w* mahin\w*|\b(?:lose|lost|losing) my job\b|\b(?:fired|laid off|sacked|layoffs?)\b|\b(?:naukri|job) (?:chali|chhoot|chhut|gayi|geli)\b|अगर|यदि|मान ल|अगले महीन|जर |समजा|पुढ(?:च्या|ील) महिन|नौकरी|नोकरी/i;
const PAY = /\b(?:salary|pay|paid|pagaa?r|income|kamai|tankhwah|earn(?:s|ed|ings?)?)\b|सैलरी|तनख़?्वाह|कमाई|पगार|आमदनी/i;
/** What goes on from it: a gap, how to close it, how long it lasts, what stops first. */
const ON = /\bgap\b|\bshort\b|\bkam\w*\b|\bhow (?:do|can|will|long|much|big)\b|\bkais[ea]\b|\blasts?\b|\bchal\w*|\bstops?\b|\bkeep paying\b|\bpehle\b|\bband\b|\bmanage\b|\bplan\b|कैसे|कस[ेा]|कमी|चल|बंद|पहले|आधी|गैप|पुर/i;
/** An answer remembers its last turns only, and so does this. */
const TURNS = 4;

export const supposesNoPay = (heard: string) => withoutPay(heard) && SUPPOSES.test(heard);
/** Called once for each question, before anything is looked up. */
export function suppose(talk: Talk, heard: string) {
  if (supposesNoPay(heard)) talk.noPay = TURNS;
  else if (talk.noPay) talk.noPay = PAY.test(heard) ? 0 : talk.noPay - 1;
}
export const goesOnFrom = (talk: Talk, heard: string) => !!talk.noPay && ON.test(heard);
export const SUPPOSED = 'They suppose that no pay comes next month. It holds for this question too, so never count their pay in it.';
