import { readPack } from '../../../app/src/core/shopJob.ts';
import type { Pack, ShopItem } from '../../../app/src/core/shopping.ts';

/** The government's average price across India for one staple. A guide to what is fair, never an offer from a shop. */
export type FairPrice = Pack & {
  query: string;
  /** In paise, for the amount above. */
  price: number;
  place: 'All India';
  /** The day the price is for, as 2026-12-27. */
  date: string;
  /** Weekend figures are checked by the states on the next working day. */
  provisional: boolean;
  readAt: number;
  source: string;
};

export const SOURCE = 'https://fcainfoweb.nic.in/Reports/DB/DBprices.aspx';
/** The page took 23 to 25 seconds on 27 December 2026, so it is read ahead and nobody waits for it. */
const READ_MS = 60_000;
const AGAIN_MS = 60 * 60_000;
const TOO_OLD_DAYS = 3;
const DAY_MS = 86_400_000;

/** Only where the staple is the same thing. A packet of basmati or brown bread has no fair comparison here. */
const ROWS: [RegExp, string][] = [
  [/(^| )milk$/, 'Milk'], [/(^| )atta$/, 'Atta (Wheat)'], [/^rice$/, 'Rice'], [/(^| )toor dal$/, 'Tur/Arhar Dal'], [/(^| )moong dal$/, 'Moong Dal'],
  [/^(?!.*brown).*sugar$/, 'Sugar'], [/(^| )salt$/, 'Salt Pack (Iodised)'], [/(^| )sunflower oil$/, 'Sunflower Oil (Packed)'], [/(^| )butter$/, 'Butter (Pasteurised)'],
  [/^(?!.*brown).*eggs$/, 'Eggs'], [/^onions$/, 'Onion'], [/^potatoes$/, 'Potato'], [/^tomatoes$/, 'Tomato'], [/^bananas$/, 'Banana'],
];

type Board = { date: string; readAt: number; rows: Map<string, Pack & { price: number }> };

export function readBoard(html: string, readAt: number): Board {
  const [, d, m, y] = /Daily Average Retail Prices[\s\S]*?Date:\s*(\d{2})\/(\d{2})\/(\d{4})[\s\S]*?All India Average Retail Price/.exec(html) ?? [];
  if (!y) throw new Error('Not the daily retail prices');
  const rows: Board['rows'] = new Map();
  for (const [, name, unit, rupees] of html.matchAll(/<tr><td[^>]*><b>([^<]+)<\/b><\/td><td[^>]*>([^<]+)<\/td><td[^>]*>([\d.]+)<\/td>/g)) {
    const pack = readPack(unit);
    const price = Math.round(Number(rupees) * 100);
    if (pack && price > 0) rows.set(name.replace(/\(₹\/ltr\)/, '').trim(), { ...pack, price });
  }
  if (!rows.size) throw new Error('No prices on the page');
  return { date: `${y}-${m}-${d}`, readAt, rows };
}

const dayInIndia = (at: number) => new Date(at + 330 * 60_000).toISOString().slice(0, 10);

/** Keeps today's official prices ready. `warm` starts a read and returns at once. `find` only says what is already known. */
export function fairPrices(request: typeof fetch = fetch) {
  let board: Board | undefined;
  let tried = -Infinity;
  let reading: Promise<void> | undefined;

  const read = async () => {
    const response = await request(SOURCE, { headers: { 'User-Agent': 'price-page-reader/1.0' }, redirect: 'manual', signal: AbortSignal.timeout(READ_MS) });
    if (!response.ok) throw new Error(`Official prices ${response.status}`);
    board = readBoard(await response.text(), Date.now());
  };
  function warm(): Promise<void> {
    if (reading) return reading;
    if (board?.date === dayInIndia(Date.now()) || Date.now() - tried < AGAIN_MS) return Promise.resolve();
    tried = Date.now();
    return reading = read().catch((e: unknown) => console.warn('Official prices could not be read', e)).finally(() => { reading = undefined; });
  }
  function find(items: ShopItem[]): FairPrice[] {
    void warm();
    if (!board || Date.parse(dayInIndia(Date.now())) - Date.parse(board.date) > TOO_OLD_DAYS * DAY_MS) return [];
    const { date, readAt, rows } = board;
    return items.flatMap(({ query }) => {
      const row = rows.get(ROWS.find(([is]) => is.test(query))?.[1] ?? '');
      return row ? [{ query, ...row, place: 'All India' as const, date, provisional: [0, 6].includes(new Date(date).getUTCDay()), readAt, source: SOURCE }] : [];
    });
  }
  return { warm, find };
}
