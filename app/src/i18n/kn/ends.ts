/** How a word ends decides the form of what follows. English letters keep it apart: "ಟ್ರಿಪ್‌ಗೆ", "₹500ಕ್ಕೆ", "ದಿನಸಿಗೆ", "Goa trip ಗೆ". */
type Forms = { number: string; halant: string; a: string; i: string; u: string; long: string };
const joined = (word: string, f: Forms) => {
  if (/[\d%]$/.test(word)) return word + f.number;
  if (/್$/.test(word)) return `${word}\u200c${f.halant}`;
  if (/ು$/.test(word)) return word.slice(0, -1) + f.u;
  if (/[ಿೀೆ]$/.test(word)) return word + f.i;
  if (/[ಕ-ಹ]$/.test(word)) return word + f.a;
  return /[\u0C80-\u0CFF]$/.test(word) ? word + f.long : `${word} ${f.halant}`;
};
/** To or for: "ಫುಡ್‌ಗೆ". */
export const ge = (word: string) => joined(word, { number: 'ಕ್ಕೆ', halant: 'ಗೆ', a: 'ಕ್ಕೆ', i: 'ಗೆ', u: 'ಿಗೆ', long: 'ಗೆ' });
/** In or at: "ಡಿಸೆಂಬರ್‌ನಲ್ಲಿ". */
export const alli = (word: string) => joined(word, { number: 'ರಲ್ಲಿ', halant: 'ನಲ್ಲಿ', a: 'ದಲ್ಲಿ', i: 'ಯಲ್ಲಿ', u: 'ಿನಲ್ಲಿ', long: 'ನಲ್ಲಿ' });
/** From: "ಬಜೆಟ್‌ನಿಂದ". */
export const inda = (word: string) => joined(word, { number: 'ರಿಂದ', halant: 'ನಿಂದ', a: 'ದಿಂದ', i: 'ಯಿಂದ', u: 'ಿನಿಂದ', long: 'ನಿಂದ' });
/** Than: "ಬಜೆಟ್‌ಗಿಂತ". */
export const ginta = (word: string) => joined(word, { number: 'ಕ್ಕಿಂತ', halant: 'ಗಿಂತ', a: 'ಕ್ಕಿಂತ', i: 'ಗಿಂತ', u: 'ಿಗಿಂತ', long: 'ಗಿಂತ' });
/** Of: "ಡಿಸೆಂಬರ್‌ನ". */
export const na = (word: string) => joined(word, { number: 'ರ', halant: 'ನ', a: 'ದ', i: 'ಯ', u: 'ಿನ', long: 'ನ' });

export const days = (n: number) => `${n} ದಿನ`;
export const pays = (n: number) => `${n} ಪೇಮೆಂಟ್`;
/** "ಫುಡ್, ಶಾಪಿಂಗ್, ಟ್ರಾವೆಲ್". */
export const listed = (names: readonly string[]) => names.join(', ');

const part = (h: number) => (h < 4 ? 'ರಾತ್ರಿ' : h < 12 ? 'ಬೆಳಿಗ್ಗೆ' : h < 16 ? 'ಮಧ್ಯಾಹ್ನ' : h < 19 ? 'ಸಂಜೆ' : 'ರಾತ್ರಿ');
/** "ರಾತ್ರಿ 8". */
export const hour = (h: number) => `${part(h % 24)} ${h % 12 || 12}`;
/** Hours of a day, from 0 to 24. */
export const span = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'ಇಡೀ ದಿನ' : `${hour(to)}ಕ್ಕೆ ಮುಂಚೆ`) : to >= 24 ? `${hour(from)}ರ ನಂತರ` : `${hour(from)}ರಿಂದ ${hour(to)}`);

const MONTH = /^(\d+) (ಜನವರಿ|ಫೆಬ್ರವರಿ|ಮಾರ್ಚ್|ಏಪ್ರಿಲ್|ಮೇ|ಜೂನ್|ಜುಲೈ|ಆಗಸ್ಟ್|ಸೆಪ್ಟೆಂಬರ್|ಅಕ್ಟೋಬರ್|ನವೆಂಬರ್|ಡಿಸೆಂಬರ್)$/;
/** "26 ಡಿಸೆಂಬರ್" as the day something happens: "ಡಿಸೆಂಬರ್ 26ರಂದು". "ನಿನ್ನೆ" and the like stay as they are. */
export const dated = (when: string) => when.replace(MONTH, '$2 $1ರಂದು');
