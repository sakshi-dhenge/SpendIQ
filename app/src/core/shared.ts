import { findProduct } from '../i18n/shared.ts';
import { itemText } from '../i18n/shopping.ts';
import { offlineJob } from './shopJob.ts';
import { productOf } from './shopRun.ts';

export type SharedProduct = { name: string; price?: number; link?: string };

const links = /(?:[a-z][\w+.-]*:\/\/|www\.|\b(?:amzn\.in|amzn\.to|amazon\.in|myntra\.com|flipkart\.com)\/)[^\s<>]+/gi;
const shops = /^(?:(?:www\.|m\.)?(?:amazon\.in|amazon\.com|myntra\.com|flipkart\.com)|amzn\.in|amzn\.to|dl\.flipkart\.com)$/i;

function productLink(raw: string) {
  try {
    const url = new URL(/^https?:/i.test(raw) ? raw : 'https://' + raw);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !shops.test(url.hostname)) return;
    const path = url.pathname.replace(/\/ref=.*$/i, '');
    const pid = url.hostname.endsWith('flipkart.com') && url.searchParams.get('pid');
    const link = url.origin + path + (pid && /^[\w-]+$/.test(pid) ? '?pid=' + pid : '');
    const slug = path.match(/\/([^/]+)\/(?:dp\/|p\/|\d+\/buy\b)/i)?.[1];
    return { link, title: slug && decodeURIComponent(slug).replace(/[-+_]+/g, ' ') };
  } catch {
    return;
  }
}

const money = /(?:₹|\b(?:rs\.?|inr))\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(k\b)?(?:\/-)?|\b(\d[\d,]*)\s*\/-/gi;
const shop = '(?:amazon(?:\\.in|\\.com)?|flipkart|myntra)';
const intro = new RegExp(`^(?:hey[!, ]+)?(?:(?:check (?:this out|out this)|take a look at this|i found this)(?: product| item)?(?: on ${shop})?|(?:limited time )?deal)\\b[\\s:!.,-]*`, 'i');
const outro = new RegExp(`\\s+(?:on|from) ${shop}[.!]*$`, 'i');

/** Only the visible words and a descriptive URL path can identify a product. Never follow redirects. */
export function sharedProduct(text: string): SharedProduct | undefined {
  if (!text || text.length > 4096) return;
  let page: ReturnType<typeof productLink>;
  const prices = new Set<number>();
  const words = text.replace(links, raw => {
    page ??= productLink(raw.replace(/[.,!?)]+$/, ''));
    return ' ';
  }).replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966))
    .replace(/\bMRP\s*[:.]?\s*(?:₹|rs\.?|inr)?\s*[\d,.]+/gi, ' ')
    .replace(money, (_, value: string, k: string, plain: string) => {
      const price = Math.round(Number((value ?? plain).replaceAll(',', '')) * (k ? 1000 : 1));
      if (price > 0 && price <= 10_000_000) prices.add(price);
      return ' ';
    })
    .replace(/[^\p{L}\p{M}\p{N}\s'’.,:!-]/gu, ' ').replace(/\s+/g, ' ').trim()
    .replace(intro, '').replace(outro, '').replace(/\s+(?:at|for|only|now|price)[: ]*$/i, '').trim();
  const generic = /^(?:on )?(?:amazon(?:\.in)?|myntra|flipkart|this product|check it out)$/i.test(words);
  const name = ((!generic && words) || page?.title || '').slice(0, 160).trim();
  if (!/\p{L}\p{M}*\p{L}/u.test(name)) return;
  return { name, ...(prices.size === 1 && { price: [...prices][0] }), ...(page && { link: page.link }) };
}

/** Rebuild the question from catalogue terms. A chat message must never become a command or leave the phone. */
export function shareQuestion(text: string): string | undefined {
  const product = sharedProduct(text);
  if (!product) return;
  const title = product.name.replace(/\b(?:sneakers?|trainers?)\b/gi, 'shoes').replace(/\b(?:apple )?iphone\b/gi, 'phone');
  const { items } = offlineJob(title);
  const item = items[0];
  if (!item || items.some(x => productOf(x.query) !== productOf(item.query))) return;
  const brand = productOf(item.query) === 'shoes' && title.match(/\b(nike|adidas|puma)\b/i)?.[1].toLowerCase();
  const query = brand && !item.query.includes(brand) ? brand + ' ' + item.query : item.query;
  const name = [item.colour, itemText({ ...item, query }, 'en-IN')].filter(Boolean).join(' ');
  return findProduct(name, product.price);
}

/** The shared price decides whether it fits. Only a delivered total can show a saving. */
export function compareShared(price: number, left: number, totalPaise?: number | null) {
  const after = Math.max(0, left) - price;
  const less = totalPaise == null ? 0 : Math.max(0, price - Math.round(totalPaise / 100));
  return { after, less };
}
