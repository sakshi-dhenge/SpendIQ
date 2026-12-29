/** Endings join a Telugu word or a number, and stand apart from a word in English letters: "ట్రిప్‌కి", "₹500కి", "Goa trip కి". A word such as "శనివారం" becomes "శనివారానికి". */
export const te = (word: string, ending: string) => /[క-హ]ం$/.test(word) && ending === 'కి' ? `${word.slice(0, -1)}ానికి` : `${word}${/్$/.test(word) ? '\u200c' : /[\u0C00-\u0C7F\d%]$/.test(word) ? '' : ' '}${ending}`;
/** "1 పేమెంట్", "3 పేమెంట్లు". */
export const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;
export const days = (n: number) => many(n, 'రోజు', 'రోజులు');
export const pays = (n: number) => many(n, 'పేమెంట్', 'పేమెంట్లు');
/** "ఫుడ్, షాపింగ్, ట్రావెల్". */
export const listed = (names: readonly string[]) => names.join(', ');
const part = (h: number) => (h < 4 ? 'రాత్రి' : h < 12 ? 'ఉదయం' : h < 16 ? 'మధ్యాహ్నం' : h < 19 ? 'సాయంత్రం' : 'రాత్రి');
/** "రాత్రి 8". */
export const hour = (h: number) => `${part(h % 24)} ${h % 12 || 12}`;
/** Hours of a day, from 0 to 24. */
export const span = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'రోజంతా' : `${hour(to)} లోపు`) : to >= 24 ? `${hour(from)} తర్వాత` : `${hour(from)} నుంచి ${hour(to)}`);
/** "శనివారం" as all of them: "శనివారాలు", "శనివారాల్లో", "శనివారాల". */
export const everyDay = (day: string, form: 'లు' | 'ల్లో' | 'ల') => day.replace(/వారం$/, `వారా${form}`);
const MONTH = /^\d+ (జనవరి|ఫిబ్రవరి|మార్చి|ఏప్రిల్|మే|జూన్|జూలై|ఆగస్టు|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్)$/;
/** "26 డిసెంబర్" as the day something happens: "26 డిసెంబర్‌న". "నిన్న" and the like stay as they are. */
export const dated = (when: string) => (MONTH.test(when) ? te(when, 'న') : when);
