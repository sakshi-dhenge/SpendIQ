import type { budgetWords as Budget, CategoryWords, typedBudget as Typed } from '../words.ts';

export const budgetWords: (typeof Budget)['en-IN'] = {
  food: { name: 'ଖାଇବା', inline: 'ଖାଇବା', owner: 'ଖାଇବା', budget: 'ଖାଇବା ବଜେଟ୍', budgetOf: 'ଖାଇବା ବଜେଟ', for: 'ଖାଇବା ପାଇଁ', on: 'ଖାଇବାରେ' },
  shopping: { name: 'ସପିଂ', inline: 'ସପିଂ', owner: 'ସପିଂ', budget: 'ସପିଂ ବଜେଟ୍', budgetOf: 'ସପିଂ ବଜେଟ', for: 'ସପିଂ ପାଇଁ', on: 'ସପିଂରେ' },
  groceries: { name: 'ସଉଦା', inline: 'ସଉଦା', owner: 'ସଉଦା', budget: 'ସଉଦା ବଜେଟ୍', budgetOf: 'ସଉଦା ବଜେଟ', for: 'ସଉଦା ପାଇଁ', on: 'ସଉଦାରେ' },
  travel: { name: 'ଯାତାୟାତ', inline: 'ଯାତାୟାତ', owner: 'ଯାତାୟାତ', budget: 'ଯାତାୟାତ ବଜେଟ୍', budgetOf: 'ଯାତାୟାତ ବଜେଟ', for: 'ଯାତାୟାତ ପାଇଁ', on: 'ଯାତାୟାତରେ' },
  other: { name: 'ଅନ୍ୟାନ୍ୟ', inline: 'ଅନ୍ୟାନ୍ୟ', owner: 'ଅନ୍ୟାନ୍ୟ', budget: 'ଅନ୍ୟାନ୍ୟ ବଜେଟ୍', budgetOf: 'ଅନ୍ୟାନ୍ୟ ବଜେଟ', for: 'ଅନ୍ୟାନ୍ୟ ପାଇଁ', on: 'ଅନ୍ୟାନ୍ୟରେ' },
};

export const typedBudget: (typeof Typed)['en-IN'] = (name: string): CategoryWords => ({
  name,
  inline: name,
  owner: name,
  budget: `${name} ବଜେଟ୍`,
  budgetOf: `${name} ବଜେଟ`,
  for: `${name} ପାଇଁ`,
  on: `${name}-ରେ`,
});
