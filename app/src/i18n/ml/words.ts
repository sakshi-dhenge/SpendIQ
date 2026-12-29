import type { budgetWords as Budgets, typedBudget as Typed } from '../words.ts';
import { to } from './forms.ts';

const words = (name: string, owner = name, dative = to(name)) => ({ name, inline: name, owner, budget: `${owner} ബജറ്റ്`, budgetOf: `${owner} ബജറ്റ്`, for: dative, on: dative });

export const budgetWords: (typeof Budgets)['en-IN'] = {
  food: words('ഫുഡ്', 'ഫുഡ്', 'ഫുഡിന്'),
  shopping: words('ഷോപ്പിങ്', 'ഷോപ്പിങ്', 'ഷോപ്പിങ്ങിന്'),
  groceries: words('ഗ്രോസറി'),
  travel: words('യാത്ര'),
  other: words('മറ്റുള്ളവ', 'മറ്റു ചെലവ്', 'മറ്റു ചെലവുകൾക്ക്'),
};
export const typedBudget: (typeof Typed)['en-IN'] = (x) => words(x);
