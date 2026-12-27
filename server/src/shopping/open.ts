import { z } from 'zod';
import { readPack } from '../../../app/src/core/shopJob.ts';
import { productOf } from '../../../app/src/core/shopRun.ts';
import { matches, type Pack, type Quote, type ShopItem, type ShopJob } from '../../../app/src/core/shopping.ts';
import { lookups, shopLink, type Charge } from './lookup.ts';

/**
 * Shopify's public product search over many brands' own shops: https://shop.dev/docs/search. It needs no key.
 * The same address also has carts and checkout, so the one tool we may call is fixed here and nowhere else.
 */
const ENDPOINT = 'https://mcp.shop.com/';
const TOOL = 'search_catalog';
const PROTOCOL = '2026-07-28';
const SEARCH_MS = 5000;
const MAX_SELLERS = 5;
const PER_SELLER = 2;
/** Without reviews the answers fill up with look-alikes of famous brands. */
const TRUSTED = { min: 3.5, min_count: 10 };

/** Phones bring back toys and covers here, and milk comes from dairies in other cities, so neither is on the list. */
const THINGS = ['shoes', 'headphones', 'earbuds', 'backpack', 'shirt'];
const PACKETS = ['coffee', 'tea', 'biscuits'];

const inr = z.object({ amount: z.int().positive().max(1_000_000_000), currency: z.literal('INR') });
const shipping = z.object({ total: z.object({ amount: z.int().nonnegative(), currency: z.literal('INR') }) });
const product = z.object({
  title: z.string().trim().min(1).max(500),
  rating: z.object({ value: z.number().min(TRUSTED.min), count: z.number().min(TRUSTED.min_count) }),
  variants: z.tuple([z.object({
    url: z.string().max(2048), price: inr, list_price: inr.nullish().catch(null),
    availability: z.object({ available: z.literal(true) }),
    options: z.array(z.object({ name: z.string(), label: z.string().max(200) })).default([]),
    seller: z.object({ name: z.string().trim().min(1).max(80), url: z.url() }),
    fulfillment: z.object({ methods: z.array(z.object({ type: z.string(), options: z.array(z.unknown()).default([]) })) }).nullish().catch(null),
  })], z.unknown()),
});
const reply = z.object({ result: z.object({ isError: z.literal(false).optional(), structuredContent: z.object({ products: z.array(z.unknown()).max(50) }) }) });

const USED = /\b(renewed|refurbished|unboxed|pre-?(?:owned|loved)|second ?hand)\b/i;
const ACCESSORY = /\b(case|cover|pouch|stand|holder|hanger|hook|cushions?|ear ?pads?|laces|insoles?|cleaner|polish|rack|organi[sz]er|splitter|infuser|mug|maker)\b/i;

/** "UK9", "9 UK", "9/43" and a bare "9" are the Indian size 9. "US 9" and "EU 43" alone aren't clear enough. */
export function sizeOf(label: string): string | undefined {
  const text = label.trim();
  const shoe = /\b(?:uk|ind(?:ia)?)\s*[-:/]?\s*(\d{1,2}(?:\.5)?)\b/i.exec(text) ?? /\b(\d{1,2}(?:\.5)?)\s*(?:uk|ind(?:ia)?)\b/i.exec(text) ?? /^(\d{1,2}(?:\.5)?)(?:\s*\/\s*\d{2})?$/.exec(text);
  if (shoe) return shoe[1];
  return (/^(xxs|xs|s|m|l|xl|xxl)(?:\s*\/\s*\d{2})?$/i.exec(text) ?? /\((xxs|xs|s|m|l|xl|xxl)\)$/i.exec(text))?.[1].toLowerCase();
}

const weights = (text: string) => [...text.matchAll(/(\d+(?:\.\d+)?)\s*(kg|g|gms?|grams?)\b/gi)].flatMap(([, n, unit]) => readPack(`${n} ${unit}`)?.amount ?? []);

const MANY = /\b(combo|pack of|set of|x\s*\d|buy one)\b/i;
const CHILD = /\b(kids?|toddlers?|baby|infants?)\b/i;

/** The weight must be stated once and never contradicted, or the packet can't be compared. */
function packet(title: string, labels: string[]): Pack | undefined {
  const [inTitle, inLabels] = [weights(title), weights(labels.join(' | '))];
  const found = new Set(inLabels.length ? inLabels : inTitle);
  const [amount] = found;
  if (found.size !== 1 || (inTitle.length && !inTitle.includes(amount))) return;
  return { amount, unit: 'g' };
}

function quote(raw: unknown, item: ShopItem, seenAt: number): Quote[] {
  const p = product.safeParse(raw).data;
  if (!p) return [];
  const [{ url, price, list_price, options, seller, fulfillment }] = p.variants;
  const noun = productOf(item.query);
  // A shop called Headphone Zone sells more than headphones, so its own name proves nothing about the product.
  const title = p.title.replaceAll(seller.name, '').trim();
  if (USED.test(title) || CHILD.test(title) || MANY.test([title, ...options.map((o) => o.label)].join(' ')) || ACCESSORY.test(title.split(/\bwith\b|[,|(]/i)[0])) return [];
  const labels = options.filter((o) => /size|colou?r/i.test(o.name) && !/battery|grind/i.test(o.name));
  const size = labels.filter((o) => /size/i.test(o.name)).map((o) => sizeOf(o.label)).find(Boolean);
  const pack = PACKETS.includes(noun) ? packet(title, options.map((o) => o.label)) : { amount: 1, unit: 'pc' as const };
  const link = shopLink(url, new URL(seller.url).hostname.replace(/^www\./, ''));
  if (!pack || !link || (item.size && size !== item.size.toLowerCase())) return [];
  const colour = labels.find((o) => /colou?r/i.test(o.name))?.label;
  // "Headphone" and "T-shirts" are the same things as the "headphones" and "shirt" asked for.
  const one = title.replace(new RegExp(`\\b${noun.replace(/s$/, '')}s?\\b`, 'gi'), (w) => (w.toLowerCase() === noun ? w : noun));
  const name = [one.slice(0, 160), colour && !one.toLowerCase().includes(colour.toLowerCase()) && colour, size && `size ${size.toUpperCase()}`].filter(Boolean).join(', ');
  const delivery = fulfillment?.methods.filter((m) => m.type === 'shipping').flatMap((m) => m.options)[0];
  const found: Quote = {
    shop: seller.name, origin: 'live', brand: null, name, ...pack, price: price.amount,
    mrp: list_price && list_price.amount > price.amount ? list_price.amount : null, link,
    fees: shipping.safeParse(delivery).data?.total.amount ?? null, seenAt,
  };
  return matches(item, found) ? [found] : [];
}

const FILTER: Record<string, string> = { xxs: 'XXS', xs: 'XS', s: 'S', m: 'M', l: 'L', xl: 'XL', xxl: 'XXL' };

export function openShops(charge: Charge, request?: typeof fetch) {
  const lookup = lookups(charge, request, SEARCH_MS);
  return {
    sells: (query: string, packets: boolean) => THINGS.includes(productOf(query)) || (packets && PACKETS.includes(productOf(query))),
    /** The best few from each of a handful of sellers, so one brand can't fill the answer. Only the item, size and country are sent. */
    async search(item: ShopItem, limit: ShopJob['limit']): Promise<Quote[]> {
      const attributes = [
        ...(item.size ? [{ name: 'Size', values: [FILTER[item.size.toLowerCase()] ?? item.size] }] : []),
        ...(item.colour ? [{ name: 'Color', values: [item.colour[0].toUpperCase() + item.colour.slice(1)] }] : []),
      ];
      const catalog = {
        query: [item.colour, item.query].filter(Boolean).join(' '),
        context: { address_country: 'IN', currency: 'INR' },
        filters: {
          ships_to: { country: 'IN' }, ships_from: [{ country: 'IN' }], condition: ['new'], rating: { variant: TRUSTED },
          ...(limit && { price: { max: limit.paise } }), ...(attributes.length && { attributes }),
        },
        pagination: { limit: 10 },
      };
      const body = JSON.stringify({
        jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: {
          name: TOOL, arguments: { catalog },
          _meta: {
            'io.modelcontextprotocol/protocolVersion': PROTOCOL,
            'io.modelcontextprotocol/clientInfo': { name: 'price-helper', version: '1.0' },
            'io.modelcontextprotocol/clientCapabilities': {},
          },
        },
      });
      const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': PROTOCOL, 'Mcp-Method': 'tools/call', 'Mcp-Name': TOOL };
      const quotes = await lookup(new URL(ENDPOINT), headers, (answer) => {
        const seenAt = Date.now();
        return reply.parse(answer).result.structuredContent.products.flatMap((p) => quote(p, item, seenAt));
      }, body);
      const kept = new Map<string, Quote[]>();
      for (const q of quotes) {
        const mine = kept.get(q.shop) ?? [];
        if (mine.length || kept.size < MAX_SELLERS) kept.set(q.shop, [...mine, q]);
      }
      return [...kept.values()].flatMap((mine) => mine.toSorted((a, b) => a.price / a.amount - b.price / b.amount).slice(0, PER_SELLER));
    },
  };
}
