import type { budgetWords as Copy, CategoryWords, typedBudget as Typed } from '../words.ts';

const paWords = (name: string, stem = name): CategoryWords => ({
  name,
  inline: name,
  owner: stem,
  budget: `${stem} ਦਾ ਬਜਟ`,
  budgetOf: `${stem} ਦੇ ਬਜਟ`,
  for: `${stem} ਲਈ`,
  on: `${stem} ਤੇ`,
});

export const budgetWords: (typeof Copy)['en-IN'] = {
  food: paWords('ਖਾਣਾ', 'ਖਾਣੇ'),
  shopping: paWords('ਸ਼ਾਪਿੰਗ'),
  groceries: paWords('ਰਾਸ਼ਨ'),
  travel: paWords('ਸਫ਼ਰ'),
  other: paWords('ਹੋਰ ਖ਼ਰਚ'),
};

export const typedBudget: (typeof Typed)['en-IN'] = (name) => paWords(name);
