import type { budgetWords as Budget, CategoryWords, typedBudget as Typed } from '../words.ts';

export const budgetWords: (typeof Budget)['en-IN'] = {
  food: { name: 'খাবার', inline: 'খাবার', owner: 'খাবারের', budget: 'খাবারের বাজেট', budgetOf: 'খাবারের বাজেট', for: 'খাবারের জন্য', on: 'খাবারে' },
  shopping: { name: 'শপিং', inline: 'শপিং', owner: 'শপিংয়ের', budget: 'শপিং বাজেট', budgetOf: 'শপিং বাজেট', for: 'শপিংয়ের জন্য', on: 'কেনাকাটায়' },
  groceries: { name: 'বাজার', inline: 'বাজার', owner: 'বাজারের', budget: 'বাজারের বাজেট', budgetOf: 'বাজারের বাজেট', for: 'বাজারের জন্য', on: 'বাজারে' },
  travel: { name: 'যাতায়াত', inline: 'যাতায়াত', owner: 'যাতায়াতের', budget: 'যাতায়াতের বাজেট', budgetOf: 'যাতায়াতের বাজেট', for: 'যাতায়াতের জন্য', on: 'যাওয়া-আসায়' },
  other: { name: 'অন্যান্য', inline: 'অন্যান্য', owner: 'অন্যান্য', budget: 'অন্যান্য বাজেট', budgetOf: 'অন্যান্য বাজেট', for: 'অন্যান্য খরচের জন্য', on: 'বাকি সবকিছুতে' },
};

export const typedBudget: (typeof Typed)['en-IN'] = (name: string): CategoryWords => ({
  name,
  inline: name,
  owner: name,
  budget: `${name} বাজেট`,
  budgetOf: `${name} বাজেট`,
  for: `${name}-এর জন্য`,
  on: `${name}-এ`,
});
