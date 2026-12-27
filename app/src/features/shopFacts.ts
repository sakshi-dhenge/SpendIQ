import { toSend } from '../core/about.ts';
import type { ShopFacts, ShopJob } from '../core/shopping.ts';
import { useAbout } from '../state/about.ts';
import { now } from '../state/store.ts';

/** The few facts this job may take to the shops: usual packs for a basket, a shoe size for shoes. */
export function shopFacts(kind: ShopJob['kind']): ShopFacts {
  if (kind === 'unknown') return {};
  const { pack, shoeSize } = toSend(useAbout.getState().book, kind, ['pack', 'shoeSize'], now());
  return { ...(pack && { usualPacks: pack }), ...(shoeSize && { size: shoeSize }) };
}

const SEARCH: Record<string, string> = {
  Zepto: 'https://www.zepto.com/search?query=', Blinkit: 'https://blinkit.com/s/?q=', Instamart: 'https://www.swiggy.com/instamart/search?query=', BigBasket: 'https://www.bigbasket.com/ps/?q=',
  Amazon: 'https://www.amazon.in/s?k=', Flipkart: 'https://www.flipkart.com/search?q=', Decathlon: 'https://www.decathlon.in/search?query=',
};
/** The product's own page when the shop gave one, else a search for it there. It only opens a page. */
export const shopPage = (shop: string, query: string, link: string | null) => link ?? `${SEARCH[shop] ?? 'https://www.google.com/search?q='}${encodeURIComponent(query)}`;
