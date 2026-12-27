import { z } from 'zod';
import { readPack } from '../../../app/src/core/shopJob.ts';
import type { Quote } from '../../../app/src/core/shopping.ts';
import type { Source } from '../../../app/src/core/shopRun.ts';
import { lookups, shopLink, type Charge } from './lookup.ts';

const platforms = new Map([
  ['Blinkit', { platform: 'BlinkIt', domain: 'blinkit.com' }],
  ['Zepto', { platform: 'Zepto', domain: 'zepto.com' }],
  ['Instamart', { platform: 'Swiggy', domain: 'swiggy.com' }],
  ['BigBasket', { platform: 'BigBasket', domain: 'bigbasket.com' }],
]);
const money = z.number().positive().max(10_000_000).transform((n) => Math.round(n * 100)).pipe(z.int().positive());
const product = z.object({
  name: z.string().trim().min(1).max(240), brand: z.string().trim().max(100).nullish(),
  available: z.literal(true), quantity: z.string().max(80), offer_price: money, mrp: money.nullish(),
  currency: z.literal('INR').optional(), deeplink: z.string().max(2048).nullish(),
  platform: z.object({ name: z.string(), open: z.literal(true) }),
});
const search = z.object({
  status: z.literal('success'),
  data: z.object({ platform: z.string(), products: z.array(z.unknown()).max(200) }),
});

function quotes(body: unknown, shop: string): Quote[] {
  const { platform, domain } = platforms.get(shop)!;
  const { data } = search.parse(body);
  if (data.platform !== platform) throw new Error('Unexpected shop');
  const seenAt = Date.now();
  return data.products.flatMap((raw): Quote[] => {
    const p = product.safeParse(raw).data;
    if (!p || p.platform.name !== platform) return [];
    const pack = readPack(p.quantity);
    if (!pack) return [];
    return [{
      shop, origin: 'live', brand: p.brand || null, name: p.name, ...pack,
      price: p.offer_price, mrp: p.mrp ?? null, link: shopLink(p.deeplink, domain), fees: null, seenAt,
    }];
  });
}

export function quickCommerce(key: string, charge: Charge, request?: typeof fetch): Omit<Source, 'sells'> {
  const lookup = lookups(charge, request);
  return {
    origin: 'live', shops: [...platforms.keys()],
    async search(shop, query, location) {
      if (!location) throw new Error('Location required');
      const url = new URL('https://api.quickcommerceapi.com/v1/search');
      url.search = new URLSearchParams({
        platform: platforms.get(shop)!.platform, q: query, lat: location.lat.toFixed(2), lon: location.lon.toFixed(2),
      }).toString();
      return lookup(url, { 'X-API-Key': key }, (body) => quotes(body, shop));
    },
  };
}
