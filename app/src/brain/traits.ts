import type { Category, Lang, Skip, Spend } from '../core/types.ts';
import { coachCopy } from '../i18n/coach.ts';
import { categoryWords } from '../i18n/words.ts';
import { detectTraits } from './traitsMath.ts';

/**
 * What the app has learned about the person, worked out on the phone from their own ledger.
 * Each trait carries its evidence, so the user can see why we think it and remove it.
 */
export type Trait = { id: 'late_orders' | 'weekend_shopper' | 'good_at_skipping' | 'favourite_time'; title: string; evidence: string; categoryId?: string; hour?: number; share?: number };

type TraitCache = { skips: Skip[]; categories: Category[]; lang: Lang; result: Trait[] };
const traitCache = new WeakMap<Spend[], TraitCache[]>();

export function learn(spends: Spend[], all: Skip[], categories: Category[], lang: Lang = 'en-IN'): Trait[] {
  const cached = traitCache.get(spends);
  const hit = cached?.find((c) => c.skips === all && c.categories === categories && c.lang === lang);
  if (hit) return hit.result;

  const t = coachCopy[lang].traits;
  const out: Trait[] = detectTraits(spends, all).map((r) => {
    if (r.id === 'late_orders') {
      return { id: r.id, categoryId: r.categoryId, hour: r.hour, share: r.share, title: r.share > 0.5 ? t.mostlyLate : t.late, evidence: t.lateWhy(r.lateSum, r.foodSum, r.lateCount, r.foodCount) };
    }
    if (r.id === 'weekend_shopper') {
      return { id: r.id, categoryId: r.categoryId, title: t.weekend, evidence: t.weekendWhy(r.wkCount, r.shopCount) };
    }
    const c = categories.find((k) => k.id === r.categoryId);
    return { id: r.id, categoryId: r.categoryId, title: t.skipper(c && categoryWords(lang, c)), evidence: t.skipperWhy(r.topCount, r.totalSkips) };
  });
  const entry: TraitCache = { skips: all, categories, lang, result: out };
  if (!cached) traitCache.set(spends, [entry]);
  else {
    if (cached.length >= 4) cached.shift();
    cached.push(entry);
  }
  return out;
}
