/**
 * For testing only, and nothing in the server imports it. It reads today's shelf at DMart Ready's default store in Mumbai,
 * so sample prices and test data can be realistic. One shop in one city isn't a price for the person asking.
 * Run: SHELF_TEST=1 node --experimental-strip-types src/shopping/shelf.ts milk atta
 */
import { readPack } from '../../../app/src/core/shopJob.ts';
import type { Pack } from '../../../app/src/core/shopping.ts';

const SHELVES: Record<string, string> = {
  milk: 'dairy-and-beverages/dairy-aesc-dairy/milk-aesc-milksc2', butter: 'dairy-and-beverages/dairy-aesc-dairy/butter-aesc-buttersc2',
  paneer: 'dairy-and-beverages/dairy-aesc-dairy/paneer-aesc-paneersc2', bread: 'packaged-foods/bakery-aesc-bakery/bread---buns-aesc-bread---bunssc2',
  atta: 'groceries/flours---grains-aesc-floursandgrains4/atta-aesc-attasc2', dal: 'groceries/dals-aesc-dals/tur-dal-aesc-tur-dalsc2',
  oil: 'groceries/cooking-oil-aesc-cookingoil/sunflower-oil-aesc-sunflower-oilsc2', sugar: 'groceries/salt---sugar---jaggery-aesc-saltsugarjaggery4/sugar-aesc-sugar-sc2n',
  vegetables: 'fruits-and-vegetables/vegetables-aesc-vegetables',
};

type Sku = { name: string; priceSALE: string; priceMRP: string; buyable: string };
export type ShelfRow = Pack & { brand: string; name: string; price: number; mrp: number };

/** The page carries its products as JSON, cut into pieces inside script tags. */
export function readShelf(html: string): ShelfRow[] {
  const whole = [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)].map(([, piece]) => JSON.parse(piece) as string).join('');
  const from = whole.indexOf('"products":[');
  if (from < 0) throw new Error('No products on the page');
  const products = JSON.parse(balanced(whole, from + '"products":'.length)) as { manufacturer: string; sKUs: Sku[] }[];
  return products.flatMap(({ manufacturer, sKUs }) => sKUs.flatMap((sku) => {
    const [name, size] = sku.name.split(' : ');
    const pack = readPack(size ?? '');
    return pack && sku.buyable === 'true' ? [{ brand: manufacturer, name, ...pack, price: Math.round(Number(sku.priceSALE) * 100), mrp: Math.round(Number(sku.priceMRP) * 100) }] : [];
  }));
}

function balanced(text: string, start: number) {
  let depth = 0;
  let quoted = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (c === '\\') i++;
    else if (c === '"') quoted = !quoted;
    else if (!quoted && c === '[') depth++;
    else if (!quoted && c === ']' && !--depth) return text.slice(start, i + 1);
  }
  throw new Error('The products were cut short');
}

if (import.meta.main) {
  const asked = process.argv.slice(2).filter((x) => x in SHELVES);
  if (process.env.SHELF_TEST !== '1' || !asked.length) {
    console.error(`For testing only. Run: SHELF_TEST=1 node --experimental-strip-types src/shopping/shelf.ts ${Object.keys(SHELVES).join(' ')}`);
    process.exit(2);
  }
  for (const shelf of asked) {
    const response = await fetch(`https://www.dmart.in/category/${SHELVES[shelf]}`, { headers: { 'User-Agent': 'price-page-reader/1.0' }, signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error(`${shelf}: ${response.status}`);
    for (const r of readShelf(await response.text())) console.log([shelf, r.brand, r.name, `${r.amount} ${r.unit}`, `₹${r.price / 100}`, `MRP ₹${r.mrp / 100}`].join(' | '));
  }
}
