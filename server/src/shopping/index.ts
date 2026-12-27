import { isGrocery, type Source } from '../../../app/src/core/shopRun.ts';
import { sampleSources } from '../../../app/src/core/shopSample.ts';
import { dailyLimit } from '../limit.ts';
import type { Settings } from '../settings.ts';
import { quickCommerce } from './quickcommerce.ts';

export { runShop as shop, type Source, type UnderstoodShop } from '../../../app/src/core/shopRun.ts';

/** Live prices when there is a key for them, else labelled samples. Never both, so an invented price can't look real. */
export function sources(settings: Settings, charge: (cost: number) => boolean | Promise<boolean>): Source[] {
  if (settings.mode !== 'live' || !settings.quickCommerceKey) return sampleSources();
  const allow = dailyLimit(settings.quickCommerceDailyLimit);
  return [{ ...quickCommerce(settings.quickCommerceKey, (cost) => allow(cost) && charge(cost)), sells: isGrocery }];
}
