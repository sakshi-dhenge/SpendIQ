import { bookOf } from '../../../core/book.ts';
import { rupees } from '../../../core/format.ts';
import { dayKey } from '../../../core/money.ts';
import { draw, type Look } from '../../../core/screen.ts';
import type { ShopJob, ShopOffer } from '../../../core/shopping.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { itemText, productName } from '../../../i18n/shopping.ts';
import { shopFacts, shopPage } from '../../../features/shopFacts.ts';
import { coach } from '../../../services/coach.ts';
import { maskWords, newNames } from '../../names.ts';
import { colours, products, qualifiers } from '../../../core/shopJob.ts';
import { failed, type Made, type Tool, type ToolCtx } from '../context.ts';
import { lookCard } from './look.ts';

/** Prices for something they want to buy. No shop gives us a menu, so for food it is what their own orders cost. */

export type ShopArgs = { kind: 'groceries' | 'product' | 'food'; items: { query: string; size?: string; colour?: string; amount?: number; unit?: 'g' | 'ml' | 'pc' }[]; limit?: number };

const MONTHS = 3;
function food(ctx: ToolCtx): Made {
  const { l, now, lang } = ctx;
  const from = new Date(now.getFullYear(), now.getMonth() - MONTHS, now.getDate());
  const apps = [...new Set(bookOf(l.spends).rows.filter((e) => e.paid && e.kind === 'food_app' && e.ts >= +from).map((e) => e.name))];
  if (!apps.length) return { text: 'No menu prices can be seen, and they have no food app orders of their own. Say so.', say: agentCopy[lang].food.none };
  const look: Look = { as: 'split', of: { period: 'this_month', span: { from: dayKey(from), to: dayKey(now) }, names: apps }, by: 'place', show: 'average' };
  const drawn = draw(look, l, now)!;
  const made = lookCard(look, drawn, ctx, ['These are their own past orders, whatever was in them. Today\'s menu prices can\'t be seen, so never call one app cheaper.']);
  return { ...made, say: agentCopy[lang].food.say };
}

/** Our server asks the shops for these words only, so that a name or an address can never reach one. */
const canAsk = (query: string) => { const words = query.toLowerCase().trim().split(/\s+/); return words.at(-1)! in products && words.slice(0, -1).every((w) => qualifiers.includes(w)); };

const inRupees = (paise: number) => rupees(Math.round(paise / 100));
const offerText = (o: ShopOffer) => {
  const cost = o.total ?? o.goods;
  if (cost === null) return `${o.shop}: did not give a price`;
  return `${o.shop} ${inRupees(cost)}${o.total === null ? ' before delivery, which it did not say' : o.fees ? ` with ${inRupees(o.fees)} for delivery` : ' delivered'}${o.missing.length ? `, without ${o.missing.join(' and ')}` : ''}${o.lines.some((x) => x.differentPack) ? ', another pack size' : ''}${o.overLimit ? ', over their limit' : ''}`;
};

export const shops: Tool = {
  working: (a: ShopArgs, lang) => { const say = agentCopy[lang].working; return a.kind === 'food' ? say.food : say.shops(productName(a.items[0].query.toLowerCase(), lang)); },
  async run(a: ShopArgs, ctx) {
    if (a.kind === 'food') return food(ctx);
    const { l, lang } = ctx;
    const hidden = a.items.find((x) => maskWords(x.query, l.spends, newNames()) !== x.query.normalize('NFC'));
    if (hidden) return failed('Name the product only, in English, with nobody in it.');
    const other = a.items.filter((x) => !canAsk(x.query));
    if (other.length) return failed(`No price was read. The shops here can only be asked for ${Object.keys(products).join(', ')}. For "${other[0].query}" use web, with the product and "price India". Name the page and its date, and say prices change.`);
    const job: ShopJob = {
      kind: a.items.length > 1 ? 'compare_basket' : 'find_product',
      items: a.items.map((x) => ({ query: x.query.toLowerCase().trim(), ...(x.size && { size: x.size }), ...(x.colour && x.colour.toLowerCase() in colours && { colour: x.colour.toLowerCase() }), ...(x.amount && x.unit && { pack: { amount: x.amount, unit: x.unit } }) })),
      ...(a.limit && { limit: { paise: a.limit * 100, inclusive: true } }),
    };
    const result = await coach.shop({ kind: 'job', job }, lang, shopFacts(job.kind));
    const best = result.recommendation;
    const offers = [...(best ? [best] : []), ...result.others.filter((o) => o !== best)];
    const priced = offers.filter((o) => o.goods !== null);
    const what = job.items.map((x) => itemText(x, 'en-IN')).join(', ');
    if (!priced.length) return { text: `No shop gave a price for ${what}. Say no shop answered. Give no price.`, say: agentCopy[lang].noShop };
    ctx.talk.sources.push(...priced.map((o) => ({ title: o.shop, site: o.shop, url: shopPage(o.shop, job.items[0].query, o.lines[0]?.link ?? null) })));
    const cost = best && (best.total ?? best.goods);
    return {
      text: [
        cost !== null ? `${inRupees(cost)}: ${what} at ${best!.shop}, the lowest of ${priced.length}.` : `${what}: prices came, and none is clearly the lowest.`,
        `${priced.slice(0, 5).map(offerText).join('; ')}.`,
        result.reason.feesCouldChangeWinner && 'A delivery fee that is not known could change which is lowest.',
        result.origin === 'sample' && 'These are sample prices, not today\'s. Say so.',
      ].filter(Boolean).join('\n'),
      card: { id: ctx.id, is: 'shops', job, result }, say: '',
    };
  },
};
