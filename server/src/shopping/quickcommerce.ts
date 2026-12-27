import { createHash } from 'node:crypto';
import { z } from 'zod';
import { readPack } from '../../../app/src/core/shopJob.ts';
import type { Quote } from '../../../app/src/core/shopping.ts';
import { CreditLimit, type Source } from '../../../app/src/core/shopRun.ts';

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

function shopLink(raw: string | null | undefined, domain: string) {
  if (!raw || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  return url.hostname === domain || url.hostname.endsWith('.' + domain) ? url.href : null;
}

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

type Charge = (cost: number) => boolean | Promise<boolean>;
type CacheEntry = { expires: number; value: Promise<Quote[]> };

export function quickCommerce(key: string, charge: Charge, request: typeof fetch = fetch): Omit<Source, 'sells'> {
  const cache = new Map<string, CacheEntry>();

  async function lookup(url: URL, shop: string) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!await charge(1)) throw new CreditLimit();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const response = await request(url, {
          method: 'GET', headers: { 'X-API-Key': key }, redirect: 'manual', signal: controller.signal,
        });
        if (response.ok) return quotes(await response.json(), shop);
        await response.body?.cancel();
        if (response.status < 500) break;
      } catch (error) {
        if (attempt || controller.signal.aborted || !(error instanceof TypeError)) throw error;
      } finally {
        clearTimeout(timer);
      }
    }
    throw new Error('Search unavailable');
  }

  return {
    origin: 'live', shops: [...platforms.keys()],
    async search(shop, query, location) {
      if (!location) throw new Error('Location required');
      const url = new URL('https://api.quickcommerceapi.com/v1/search');
      url.search = new URLSearchParams({
        platform: platforms.get(shop)!.platform, q: query, lat: location.lat.toFixed(2), lon: location.lon.toFixed(2),
      }).toString();
      const now = Date.now();
      const id = createHash('sha256').update(url.href).digest('hex');
      const hit = cache.get(id);
      if (hit && hit.expires > now) return hit.value;
      for (const [id, entry] of cache) if (entry.expires <= now) cache.delete(id);
      if (cache.size >= 128) cache.delete(cache.keys().next().value!);
      const value = lookup(url, shop);
      cache.set(id, { value, expires: now + 120_000 });
      try {
        return await value;
      } catch (error) {
        if (cache.get(id)?.value === value) cache.delete(id);
        throw error;
      }
    },
  };
}
