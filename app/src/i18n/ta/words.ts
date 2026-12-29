import type { budgetWords as Budgets, typedBudget as Typed } from '../words.ts';
import { to } from './forms.ts';

/** `budgetOf` ends in "பட்ஜெட்", so a sentence can go on with "டில்" or "டை". */
const words = (name: string, owner: string, dative: string) => ({ name, inline: name, owner, budget: `${owner} பட்ஜெட்`, budgetOf: `${owner} பட்ஜெட்`, for: dative, on: dative });

export const budgetWords: (typeof Budgets)['en-IN'] = {
  food: words('சாப்பாடு', 'சாப்பாட்டு', 'சாப்பாட்டுக்கு'),
  shopping: words('ஷாப்பிங்', 'ஷாப்பிங்', 'ஷாப்பிங்குக்கு'),
  groceries: words('மளிகை', 'மளிகை', 'மளிகைக்கு'),
  travel: words('பயணம்', 'பயண', 'பயணத்துக்கு'),
  other: words('மற்றவை', 'மற்ற செலவு', 'மற்ற செலவுக்கு'),
};
export const typedBudget: (typeof Typed)['en-IN'] = (x) => words(x, x, to(x));
