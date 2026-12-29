import type { didCopy as Copy } from '../did.ts';
import { rupees } from '../../core/format.ts';

export const didCopy: (typeof Copy)['en-IN'] = {
  undo: 'திரும்பப் பெற',
  done: 'முடிந்தது',
  keeping: (name) => `${name} தொடரும்`,
  cancelled: (name) => `${name} பற்றி இனி நினைவூட்ட மாட்டேன்`,
  later: 'பிறகு கேட்கிறேன்',
  budgets: 'பட்ஜெட் இப்போது உங்கள் செலவுக்கு ஏற்ப உள்ளது',
  bought: (n, budget) => `${budget} பட்ஜெட்டில் ${rupees(n)} சேர்த்துவிட்டேன்`,
  stays: (n, budget) => `${budget} பட்ஜெட்டில் ${rupees(n)} அப்படியே இருக்கும்`,
  again: 'மாதிரி மாதம் மீண்டும் தொடங்குகிறது',
  wipes: 'இதில் நீங்கள் மாற்றியவை போய்விடும்.',
  restart: 'மீண்டும் தொடங்க',
};
