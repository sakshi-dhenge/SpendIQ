/** Prices and order fees are integer paise. A null fee is unknown, including on a zero-discount item. */
export type Pack = { amount: number; unit: 'g' | 'ml' | 'pc' };
export type ShopItem = { query: string; pack?: Pack; assumedPack?: true; size?: string; colour?: string };
export type ShopJob = {
  kind: 'compare_basket' | 'find_product' | 'watch_price' | 'unknown';
  items: ShopItem[];
  limit?: { paise: number; inclusive: boolean };
};
export type ShopFacts = { usualPacks?: Record<string, Pack>; location?: { lat: number; lon: number }; size?: string };
export type Origin = 'live' | 'sample';
export type Quote = Pack & {
  origin: Origin;
  shop: string;
  name: string;
  brand: string | null;
  price: number;
  mrp: number | null;
  fees: number | null; // for the whole order, never summed across items
  link: string | null;
  seenAt: number; // Unix milliseconds
  /** Two one-litre packs for two litres. The price and amount here are for all of them. */
  count?: number;
};
export type ShopIssue = 'location' | 'credit_limit' | 'unavailable';
export type ShopRead = { shop: string; results: { quotes: Quote[]; issue?: ShopIssue }[] };
export type ShopLine = Quote & {
  query: string;
  ageSeconds: number;
  per: 'kg' | 'l' | 'pc';
  unitPrice: number;
  differentPack: boolean;
};
export type ShopOffer = {
  shop: string;
  lines: ShopLine[];
  missing: string[];
  issues: ShopIssue[];
  goods: number | null;
  fees: number | null;
  total: number | null;
  overLimit: boolean;
};
export type ShopResult = {
  heard: string;
  job: ShopJob;
  origin: Origin;
  recommendation: ShopOffer | null;
  reason: {
    basis: 'total' | 'goods' | 'unit_price' | 'none';
    feesCouldChangeWinner: boolean;
    differentPacks: boolean;
    comparableShops: number;
  };
  others: ShopOffer[];
  missing: string[];
};
export type ShopEvent =
  /** `shops` is everyone about to be asked. */
  | { type: 'job'; heard: string; job: ShopJob; origin: Origin; shops: string[] }
  | { type: 'shop'; shop: string; found: string[]; issues: ShopIssue[] }
  | { type: 'result'; result: ShopResult };

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}.]+/gu, ' ').trim();
const contains = (s: string, term: string) => (' ' + s + ' ').includes(' ' + words(term) + ' ');

export function matches(item: ShopItem, q: Quote): boolean {
  const title = words((q.brand ?? '') + ' ' + q.name);
  if (/(^| )milk$/.test(item.query) && (q.unit !== 'ml' || /\b(shake|milkshake|chocolate|bread|powder|coffee)\b/.test(title))) return false;
  if (/(^| )eggs$/.test(item.query) && q.unit !== 'pc') return false;
  if (/(^| )bread$/.test(item.query) && q.unit !== 'g') return false;
  return (!item.pack || item.pack.unit === q.unit)
    && words(item.query).split(' ').every((term) => contains(title, term))
    && (!item.colour || contains(title, item.colour))
    && (!item.size || ['size', 'uk', 'us', 'eu'].some((prefix) => contains(title, prefix + ' ' + item.size)));
}

// Require the same brand and variant. A generic title with no brand isn't proof of an identical product.
function identity(q: Quote) {
  const brand = words(q.brand ?? '');
  const title = words(q.name.replace(/\b\d+(?:\.\d+)?\s*(?:kg|g|gm|ml|l|litres?|pcs?|pieces?)\b/gi, ' '));
  const variant = brand && title.startsWith(brand + ' ') ? title.slice(brand.length + 1) : title;
  return JSON.stringify([brand || q.shop, variant, q.unit]);
}

const samePack = (a: Pack, b: Pack) => a.unit === b.unit && a.amount === b.amount;
const shops = (quotes: Quote[]) => new Set(quotes.map((q) => q.shop)).size;
const rate = (q: Quote) => q.price / q.amount;
function exceeds(limit: ShopJob['limit'], price: number | null) {
  return price !== null && !!limit && (limit.inclusive ? price > limit.paise : price >= limit.paise);
}

const cheaper = (a: Quote, b: Quote) => rate(a) - rate(b) || a.price - b.price;

/** Prefer the most widely matched exact pack. Keep other sizes of that variant for the unit comparison. */
function choose(item: ShopItem, quotes: Quote[], preferred: Set<string>, limit?: ShopJob['limit']) {
  const byProduct = new Map<string, Quote[]>();
  for (const q of quotes) {
    const key = identity(q);
    if (!byProduct.has(key)) byProduct.set(key, []);
    byProduct.get(key)!.push(q);
  }
  const within = quotes.filter((q) => !exceeds(limit, q.price + (q.fees ?? 0)) && (!item.pack || samePack(item.pack, q)));
  const candidates = (within.length ? within : quotes).map((q) => {
    const group = byProduct.get(identity(q))!;
    const pack = item.pack ?? q;
    const exact = group.filter((p) => samePack(p, pack));
    const complete = shops(exact.filter((p) => preferred.has(p.shop)));
    return { q, group, pack, complete, exact: shops(exact), coverage: shops(group) };
  });
  return candidates.sort((a, b) => b.complete - a.complete || b.exact - a.exact || b.coverage - a.coverage || cheaper(a.q, b.q))[0];
}

export function compareShopping(heard: string, job: ShopJob, origin: Origin, reads: ShopRead[], now: number): ShopResult {
  const pools = job.items.map((item, i) => reads.flatMap((read) =>
    read.results[i].quotes.filter((q) => q.shop === read.shop && q.origin === origin && q.seenAt <= now && matches(item, q))));
  // Keep at least one full basket when independent popularity would pick mutually exclusive variants.
  const viable = new Set(reads.filter((r) => pools.every((pool, i) => pool.some((q) =>
    q.shop === r.shop && (!job.items[i].pack || samePack(q, job.items[i].pack!))))).map((r) => r.shop));
  const picks = pools.map((pool, i) => {
    const pick = choose(job.items[i], pool, viable, job.items.length === 1 ? job.limit : undefined);
    for (const shop of viable) {
      if (!pick?.group.some((q) => q.shop === shop && samePack(q, pick.pack))) viable.delete(shop);
    }
    return pick;
  });
  const offers = reads.map(({ shop, results }): ShopOffer => {
    const lines: ShopLine[] = [];
    const missing: string[] = [];
    job.items.forEach(({ query, pack }, i) => {
      const pick = picks[i];
      const options = pick?.group.filter((q) => q.shop === shop).sort(cheaper) ?? [];
      const q = options.find((p) => samePack(p, pick.pack)) ?? options[0];
      if (!q || (pack && !samePack(q, pack))) missing.push(query);
      if (!q) return;
      lines.push({
        ...q, query, differentPack: !samePack(q, pick.pack), ageSeconds: Math.floor((now - q.seenAt) / 1000),
        per: q.unit === 'g' ? 'kg' : q.unit === 'ml' ? 'l' : 'pc',
        unitPrice: Math.round(rate(q) * (q.unit === 'pc' ? 1 : 1000)),
      });
    });
    const issues = [...new Set(results.flatMap((r) => r.issue ? [r.issue] : []))];
    const goods = missing.length || !lines.length ? null : lines.reduce((sum, q) => sum + q.price, 0);
    const fees = goods !== null && lines.every((q) => q.fees === lines[0].fees) ? lines[0].fees : null;
    const total = goods === null || fees === null ? null : goods + fees;
    const floor = total ?? goods;
    const overLimit = exceeds(job.limit, floor);
    return { shop, lines, issues, missing, goods, fees, total, overLimit };
  });

  const differentPacks = offers.some((o) => o.lines.some((q) => q.differentPack));
  const unit = differentPacks && job.items.length === 1 && !job.items[0].pack;
  const eligible = offers.filter((o) => o.goods !== null && !o.overLimit && (unit || !o.lines.some((q) => q.differentPack)));
  // A known bill is actionable. A lower, incomplete bill can still beat it and must be flagged.
  const known = eligible.filter((o) => o.total !== null);
  const ranked = unit || !known.length ? eligible : known;
  const cost = (o: ShopOffer) => unit ? rate(o.lines[0]) : (o.total ?? o.goods!);
  const best = ranked.sort((a, b) => cost(a) - cost(b))[0] ?? null;
  const feesCouldChangeWinner = !!best && eligible.some((o) => o !== best &&
    (best.fees === null || (o.fees === null && (unit || o.goods! <= best.total!))));
  return {
    heard, job, origin, recommendation: best,
    reason: { basis: !best ? 'none' : unit ? 'unit_price' : known.length ? 'total' : 'goods',
      feesCouldChangeWinner, differentPacks, comparableShops: eligible.length },
    others: offers.filter((o) => o !== best),
    missing: job.items.map((i) => i.query).filter((query) => offers.every((o) => o.missing.includes(query))),
  };
}
