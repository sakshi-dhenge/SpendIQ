import { budgetState } from '../../../../src/core/money.ts';
import { seedCategories } from '../../../../src/core/seed.ts';
import type { Lang } from '../../../../src/core/types.ts';
import { pillFor } from '../../../../src/moment/pillData.ts';

const on26th = new Date('2026-12-26T21:00:00');

function fixture(name: string, lang: Lang, category: string, limit: number, spent: number) {
  const pills = Object.fromEntries(seedCategories.map((c) => [c.id, pillFor(c, budgetState(limit, spent, on26th), { share: 140, spent: 0, left: 140 }, lang, on26th)]));
  const { label, detail } = pills[category];
  return { name, category, label, detail, config: JSON.stringify({ from: new Date().setHours(0, 0, 0, 0), days: [pills] }) };
}

console.log(JSON.stringify([
  fixture('en-840', 'en-IN', 'food', 3000, 2160),
  fixture('hi-840', 'hi-IN', 'food', 3000, 2160),
  fixture('mr-840', 'mr-IN', 'groceries', 3000, 2160),
  fixture('en-over', 'en-IN', 'food', 5000, 5160),
  fixture('hi-over', 'hi-IN', 'groceries', 5000, 5160),
  fixture('mr-over', 'mr-IN', 'food', 5000, 5160),
  fixture('en-low', 'en-IN', 'travel', 5000, 4160),
  fixture('en-12500', 'en-IN', 'shopping', 20000, 7500),
  fixture('mr-100000', 'mr-IN', 'groceries', 150000, 50000),
]));
