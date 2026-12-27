import { z } from 'zod';
import type { Quote, ShopItem } from '../../../app/src/core/shopping.ts';
import { lookups, shopLink, type Charge } from './lookup.ts';

const stores = new Map<string, { domain: string; ask: Record<string, string>; term: string }>([
  ['Amazon', { domain: 'amazon.in', ask: { engine: 'amazon', amazon_domain: 'amazon.in', language: 'en_IN' }, term: 'k' }],
  ['Flipkart', { domain: 'flipkart.com', ask: { engine: 'flipkart' }, term: 'q' }],
]);
const money = z.number().positive().max(10_000_000).transform((n) => Math.round(n * 100));
const product = z.object({
  title: z.string().trim().min(1).max(500), brand: z.string().trim().max(100).nullish(),
  price: z.string().regex(/^(₹|Rs)/), extracted_price: money, extracted_old_price: money.nullish(),
  link_clean: z.string().max(2048).nullish(),
  // Flipkart only. `subtitle` is the variation on sale, such as "White , 7", and `availability` appears when it can't be bought.
  subtitle: z.string().max(100).nullish(), size: z.string().max(10).nullish(), availability: z.undefined().optional(),
});
const search = z.object({
  search_metadata: z.object({ created_at: z.string().optional() }).optional(),
  organic_results: z.array(z.unknown()).max(200).default([]),
});

const USED = /\b(renewed|refurbished|pre-?owned)\b/i;
const ACCESSORY = /\b(case|cover|pouch|stand|holder|hanger|hook|cushions?|ear ?pads?|laces|insoles?|cleaner|polish|rack|organi[sz]er|splitter)\b/i;
/** A used pair or a ₹99 "case for headphones" would otherwise win on price. "Headphones with case" stays. */
const isIt = (title: string) => !USED.test(title) && !ACCESSORY.test(title.split(/\bwith\b|[,|(]/i)[0]);

/** The size and colour on sale belong in the name, in the "UK 9" order that sizes are checked in. */
function fullName({ title, subtitle, size }: z.infer<typeof product>) {
  const variation = (subtitle ?? '').split(',').map((s) => s.trim()).filter((s) => s && s !== size);
  return [title.replace(/\b(\d{1,2}(?:\.5)?) ?UK\b/g, 'UK $1'), ...variation, ...(size ? [`size ${size}`] : [])].join(', ');
}

function quotes(body: unknown, shop: string): Quote[] {
  const { search_metadata, organic_results } = search.parse(body);
  // SerpApi may answer from its own cache, up to an hour old, so the price is as old as the search says.
  const seenAt = Math.min(Date.now(), Date.parse(search_metadata?.created_at ?? '') || Infinity);
  return organic_results.flatMap((raw): Quote[] => {
    const p = product.safeParse(raw).data;
    if (!p || !isIt(p.title)) return [];
    return [{
      shop, origin: 'live', brand: p.brand || null, name: fullName(p), amount: 1, unit: 'pc',
      price: p.extracted_price, mrp: p.extracted_old_price ?? null, link: shopLink(p.link_clean, stores.get(shop)!.domain), fees: null, seenAt,
    }];
  });
}

/** Amazon.in and Flipkart through SerpApi. Prices are for all of India, so no location is sent. */
export function serpApi(key: string, charge: Charge, request?: typeof fetch) {
  const lookup = lookups(charge, request);
  return {
    origin: 'live' as const, shops: [...stores.keys()],
    async search(shop: string, query: string, wanted?: Pick<ShopItem, 'size' | 'colour'>) {
      const { ask, term } = stores.get(shop)!;
      const words = [wanted?.colour, query, wanted?.size && `size ${wanted.size}`].filter(Boolean).join(' ');
      const url = new URL('https://serpapi.com/search.json');
      url.search = new URLSearchParams({ ...ask, [term]: words, api_key: key }).toString();
      return lookup(url, {}, (body) => quotes(body, shop));
    },
  };
}
