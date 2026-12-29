import { rupees } from '../core/format.ts';
import { inEvery } from './every.ts';
import { mr } from './words.ts';

/** The bank as Goals shows it: what is free, what the virtual wallet holds, and what bills and budgets need. The three always add up to it. */
const en = {
  bank: 'Your bank', free: 'Free to save', wallet: 'Virtual wallet',
  rest: (always: boolean): string => (always ? 'Bills, budgets, always kept' : 'Bills and budgets'),
  stays: 'The wallet stays in your bank. I just don’t count it as free to spend.',
  put: (n: number, goal: string) => `Put ${rupees(n)} aside for ${goal}`,
  /** Under the button, with the words for how much sooner. */
  wins: (sooner: string) => `You’ll get there ${sooner}`,
  other: 'Put another amount aside',
  by: (date: string) => `by ${date}`,
  of: (saved: number, target: number) => `${rupees(saved)} of ${rupees(target)}`,
  /** Why the wallet holds less than the goal has. */
  split: (paid: number, wallet: number) => `${rupees(paid)} already paid, ${rupees(wallet)} in the wallet`,
  mix: (paid: number, wallet: number) => `${rupees(paid)} invested, ${rupees(wallet)} in the wallet`,
  tips: (goal: string) => `Bring ${goal} closer`, picks: (goal: string) => `Chanakya’s picks for ${goal} today`,
};
type Copy = typeof en;
const hi: Copy = {
  bank: 'आपका बैंक', free: 'खाली', wallet: 'वर्चुअल वॉलेट',
  rest: (always) => (always ? 'बिल, बजट, हमेशा रखने के' : 'बिल और बजट'),
  stays: 'वॉलेट के पैसे बैंक में ही रहते हैं। बस मैं उन्हें खर्च के लिए खाली नहीं गिनता।',
  put: (n, goal) => `${goal} के लिए ${rupees(n)} अलग रखें`,
  wins: (sooner) => `यह लक्ष्य ${sooner} पूरा होगा`,
  other: 'कोई और रकम अलग रखें',
  by: (date) => `${date} तक`,
  of: (saved, target) => `${rupees(target)} में से ${rupees(saved)}`,
  split: (paid, wallet) => `${rupees(paid)} दे चुके हैं, ${rupees(wallet)} वॉलेट में हैं`,
  mix: (paid, wallet) => `${rupees(paid)} निवेश में, ${rupees(wallet)} वॉलेट में हैं`,
  tips: (goal) => `${goal} को करीब लाएँ`, picks: (goal) => `${goal} के लिए चाणक्य के आज के सुझाव`,
};
const mrCopy: Copy = {
  bank: 'तुमची बँक', free: 'मोकळे', wallet: 'व्हर्च्युअल वॉलेट',
  rest: (always) => (always ? 'बिलं, बजेट, नेहमी ठेवायचे' : 'बिलं आणि बजेट'),
  stays: 'वॉलेटमधले पैसे बँकेतच राहतात. फक्त मी ते खर्चासाठी मोकळे धरत नाही.',
  put: (n, goal) => `${mr(goal, 'साठी')} ${rupees(n)} बाजूला ठेवा`,
  wins: (sooner) => `हे ध्येय ${sooner} पूर्ण होईल`,
  other: 'दुसरी रक्कम बाजूला ठेवा',
  // A short month is cut off, so no ending is glued to it.
  by: (date) => `${date} पर्यंत`,
  of: (saved, target) => `${rupees(target)} पैकी ${rupees(saved)}`,
  split: (paid, wallet) => `${rupees(paid)} दिले आहेत, ${rupees(wallet)} वॉलेटमध्ये आहेत`,
  mix: (paid, wallet) => `${rupees(paid)} गुंतवले, ${rupees(wallet)} वॉलेटमध्ये आहेत`,
  tips: (goal) => `${goal} जवळ आणा`, picks: (goal) => `${mr(goal, 'साठी')} चाणक्यचे आजचे सल्ले`,
};
export const goalBankCopy = inEvery<Copy>('goalBankCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });
