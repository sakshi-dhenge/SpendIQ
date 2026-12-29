import type { budgetWords as Budgets, typedBudget as Typed } from '../words.ts';
import { te } from './ends.ts';

export const typedBudget: (typeof Typed)['en-IN'] = (name) => ({ name, inline: name, owner: name, budget: `${name} బడ్జెట్`, budgetOf: `${name} బడ్జెట్`, for: te(name, 'కి'), on: `${name} మీద` });
export const budgetWords: (typeof Budgets)['en-IN'] = {
  food: typedBudget('ఫుడ్'),
  shopping: typedBudget('షాపింగ్'),
  groceries: typedBudget('కిరాణా'),
  travel: typedBudget('ట్రావెల్'),
  other: { name: 'ఇతర', inline: 'ఇతర ఖర్చులు', owner: 'ఇతర', budget: 'ఇతర బడ్జెట్', budgetOf: 'ఇతర బడ్జెట్', for: 'ఇతర ఖర్చులకి', on: 'ఇతర ఖర్చుల మీద' },
};
