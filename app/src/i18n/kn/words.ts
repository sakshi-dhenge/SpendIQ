import type { budgetWords as Budgets, typedBudget as Typed } from '../words.ts';
import { ge } from './ends.ts';

export const typedBudget: (typeof Typed)['en-IN'] = (name) => ({ name, inline: name, owner: name, budget: `${name} ಬಜೆಟ್`, budgetOf: `${name} ಬಜೆಟ್`, for: ge(name), on: `${name} ಮೇಲೆ` });
export const budgetWords: (typeof Budgets)['en-IN'] = {
  food: typedBudget('ಫುಡ್'),
  shopping: typedBudget('ಶಾಪಿಂಗ್'),
  groceries: typedBudget('ದಿನಸಿ'),
  travel: typedBudget('ಟ್ರಾವೆಲ್'),
  other: { name: 'ಇತರೆ', inline: 'ಇತರೆ ಖರ್ಚು', owner: 'ಇತರೆ', budget: 'ಇತರೆ ಬಜೆಟ್', budgetOf: 'ಇತರೆ ಬಜೆಟ್', for: 'ಇತರೆ ಖರ್ಚಿಗೆ', on: 'ಇತರೆ ಖರ್ಚಿನ ಮೇಲೆ' },
};
