import { countsAsSpent } from '../core/money.ts';
import { isSkip } from '../core/skips.ts';
import type { Category, Lang, Skip, Spend } from '../core/types.ts';
import { coachCopy } from '../i18n/coach.ts';
import { categoryWords } from '../i18n/words.ts';

/**
 * What the app has learned about the person, worked out on the phone from their own ledger.
 * Each trait carries its evidence, so the user can see why we think it and remove it.
 */
export type Trait = { id: 'late_orders' | 'weekend_shopper' | 'good_at_skipping' | 'favourite_time'; title: string; evidence: string; categoryId?: string; hour?: number; share?: number };

const hour = (s: { at: string }) => new Date(s.at).getHours();
const isWeekend = (s: { at: string }) => [0, 6].includes(new Date(s.at).getDay());

type TraitCache = { skips: Skip[]; categories: Category[]; lang: Lang; result: Trait[] };
const traitCache = new WeakMap<Spend[], TraitCache[]>();

export function learn(spends: Spend[], all: Skip[], categories: Category[], lang: Lang = 'en-IN'): Trait[] {
  const cached = traitCache.get(spends);
  const hit = cached?.find((c) => c.skips === all && c.categories === categories && c.lang === lang);
  if (hit) return hit.result;

  // What a month had left over goes to the goal as a row of its own, and nobody skipped anything for it.
  const skips = all.filter(isSkip);
  const t = coachCopy[lang].traits;
  const out: Trait[] = [];

  const food = spends.filter((s) => s.categoryId === 'food' && countsAsSpent(s));
  const late = food.filter((s) => hour(s) >= 20);
  const sum = (l: Spend[]) => l.reduce((n, s) => n + s.amount, 0);
  const foodSum = sum(food);
  const lateSum = sum(late);
  const share = lateSum / Math.max(1, foodSum);
  if (food.length >= 8 && late.length >= 4 && share >= 0.35) {
    out.push({
      id: 'late_orders', categoryId: 'food', hour: 20, share,
      title: share > 0.5 ? t.mostlyLate : t.late,
      evidence: t.lateWhy(lateSum, foodSum, late.length, food.length),
    });
  }

  const shop = spends.filter((s) => s.categoryId === 'shopping' && countsAsSpent(s));
  const wk = shop.filter(isWeekend);
  if (shop.length >= 3 && wk.length / shop.length >= 0.6) {
    out.push({ id: 'weekend_shopper', categoryId: 'shopping', title: t.weekend, evidence: t.weekendWhy(wk.length, shop.length) });
  }

  if (skips.length >= 3) {
    const by = new Map<string, number>();
    for (const s of skips) by.set(s.categoryId, (by.get(s.categoryId) ?? 0) + 1);
    const [top, n] = [...by].sort((a, b) => b[1] - a[1])[0];
    const c = categories.find((k) => k.id === top);
    out.push({ id: 'good_at_skipping', categoryId: top, title: t.skipper(c && categoryWords(lang, c)), evidence: t.skipperWhy(n, skips.length) });
  }
  const entry: TraitCache = { skips: all, categories, lang, result: out };
  if (!cached) traitCache.set(spends, [entry]);
  else {
    if (cached.length >= 4) cached.shift();
    cached.push(entry);
  }
  return out;
}
