import type { budgetWords as Copy, CategoryWords, typedBudget as Typed } from '../words.ts';

const GU_END = /[\u0A80-\u0AFF]$/;
const gu = (word: string, ending: string) => `${word}${GU_END.test(word) ? '' : ' '}${ending}`;
const guWords = (name: string, stem = name): CategoryWords => ({
  name,
  inline: name,
  owner: stem,
  budget: `${gu(stem, 'નું')} બજેટ`,
  budgetOf: `${gu(stem, 'ના')} બજેટ`,
  for: `${stem} માટે`,
  on: `${stem} પર`,
});

export const budgetWords: (typeof Copy)['en-IN'] = {
  food: guWords('ખાવાનું', 'ખાવા'),
  shopping: guWords('શોપિંગ'),
  groceries: guWords('કરિયાણું', 'કરિયાણા'),
  travel: guWords('મુસાફરી'),
  other: guWords('અન્ય ખર્ચ'),
};

export const typedBudget: (typeof Typed)['en-IN'] = (name) => guWords(name);
