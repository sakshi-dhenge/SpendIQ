import { knownPayee } from './merchants.ts';
import { shopNames } from './names/shops.ts';

/** A shop's app, under the budget it draws from. `usual` ones stand in where the phone can't say what is on it. */
export type App = { pkg: string; name: string; categoryId: string; usual?: true };
/** Only what they switched themselves, by a budget's id or an app's package. */
export type AppChoices = Record<string, boolean>;

/** The budgets an app can belong to, in the order of the page. */
export const APP_BUDGETS = ['food', 'groceries', 'shopping', 'travel'] as const;

/** Every package was seen on its Google Play page on 29 December 2026. A name is the one `knownPayee` gives. */
export const WATCHABLE: readonly App[] = [
  { pkg: 'in.swiggy.android', name: 'Swiggy', categoryId: 'food', usual: true },
  { pkg: 'com.application.zomato', name: 'Zomato', categoryId: 'food', usual: true },
  { pkg: 'com.Dominos', name: 'Domino’s', categoryId: 'food', usual: true },
  { pkg: 'com.done.faasos', name: 'EatSure', categoryId: 'food' },
  { pkg: 'com.poncho.eatclub', name: 'EatClub', categoryId: 'food' },
  { pkg: 'com.magicpin.local', name: 'magicpin', categoryId: 'food' },
  { pkg: 'com.il.mcdelivery', name: 'McDonald’s', categoryId: 'food' },
  { pkg: 'com.yum.kfc', name: 'KFC', categoryId: 'food' },
  { pkg: 'com.phdv.universal', name: 'Pizza Hut', categoryId: 'food' },
  { pkg: 'in.burgerking.android', name: 'Burger King', categoryId: 'food' },
  { pkg: 'com.grofers.customerapp', name: 'Blinkit', categoryId: 'groceries', usual: true },
  { pkg: 'com.zeptoconsumerapp', name: 'Zepto', categoryId: 'groceries', usual: true },
  { pkg: 'in.swiggy.android.instamart', name: 'Swiggy Instamart', categoryId: 'groceries', usual: true },
  { pkg: 'com.bigbasket.mobileapp', name: 'BigBasket', categoryId: 'groceries', usual: true },
  { pkg: 'com.jpl.jiomart', name: 'JioMart', categoryId: 'groceries' },
  { pkg: 'in.dmart', name: 'DMart Ready', categoryId: 'groceries' },
  { pkg: 'com.licious', name: 'Licious', categoryId: 'groceries' },
  { pkg: 'app.mycountrydelight.in.countrydelight', name: 'Country Delight', categoryId: 'groceries' },
  { pkg: 'in.amazon.mShop.android.shopping', name: 'Amazon', categoryId: 'shopping', usual: true },
  { pkg: 'com.flipkart.android', name: 'Flipkart', categoryId: 'shopping', usual: true },
  { pkg: 'com.myntra.android', name: 'Myntra', categoryId: 'shopping', usual: true },
  { pkg: 'com.meesho.supply', name: 'Meesho', categoryId: 'shopping', usual: true },
  { pkg: 'com.ril.ajio', name: 'AJIO', categoryId: 'shopping' },
  { pkg: 'com.fsn.nykaa', name: 'Nykaa', categoryId: 'shopping' },
  { pkg: 'com.flipkart.shopsy', name: 'Shopsy', categoryId: 'shopping' },
  { pkg: 'com.snapdeal.main', name: 'Snapdeal', categoryId: 'shopping' },
  { pkg: 'com.tul.tatacliq', name: 'Tata CLiQ', categoryId: 'shopping' },
  { pkg: 'com.tatadigital.tcp', name: 'Tata Neu', categoryId: 'shopping' },
  { pkg: 'com.manash.purplle', name: 'Purplle', categoryId: 'shopping' },
  { pkg: 'fc.admin.fcexpressadmin', name: 'FirstCry', categoryId: 'shopping' },
  { pkg: 'com.lenskart.app', name: 'Lenskart', categoryId: 'shopping' },
  { pkg: 'com.ubercab', name: 'Uber', categoryId: 'travel', usual: true },
  { pkg: 'com.olacabs.customer', name: 'Ola', categoryId: 'travel', usual: true },
  { pkg: 'com.rapido.passenger', name: 'Rapido', categoryId: 'travel', usual: true },
  { pkg: 'in.juspay.nammayatri', name: 'Namma Yatri', categoryId: 'travel' },
  { pkg: 'cris.org.in.prs.ima', name: 'IRCTC', categoryId: 'travel' },
  { pkg: 'in.redbus.android', name: 'redBus', categoryId: 'travel' },
  { pkg: 'com.makemytrip', name: 'MakeMyTrip', categoryId: 'travel' },
  { pkg: 'com.goibibo', name: 'Goibibo', categoryId: 'travel' },
  { pkg: 'com.ixigo.train.ixitrain', name: 'ixigo', categoryId: 'travel' },
];
const listed = new Map(WATCHABLE.map((a) => [a.pkg, a]));

const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
let brands: Map<string, string> | undefined;
/**
 * The shop an app's own label names. It has to be the whole label, or "Subway Surfers" would be food and "Uber Driver" a ride.
 */
function shopNamed(label: string) {
  brands ??= new Map(shopNames.flatMap(([, name, ...aliases]) => [name, ...aliases].map((x): [string, string] => [letters(x), name])));
  const name = brands.get(letters(label)) ?? brands.get(letters(label.replace(/\s+(?:india|app|shopping|online)$/i, '')));
  return name ? knownPayee(name) : undefined;
}

/** Of everything on the phone, only the shops. The rest is forgotten here. */
export const shopsAmong = (installed: { pkg: string; label: string }[]): App[] => {
  const here = new Set(installed.map((a) => a.pkg));
  const others = installed.flatMap(({ pkg, label }) => {
    const shop = listed.has(pkg) ? undefined : shopNamed(label);
    return shop && APP_BUDGETS.some((id) => id === shop.categoryId) ? [{ pkg, ...shop }] : [];
  });
  return [...WATCHABLE.filter((a) => here.has(a.pkg)), ...others];
};

/** Every app we know, on the phone or not, so that a shop installed next week already counts. */
export const everyApp = (here: readonly App[] = []): App[] => [...WATCHABLE, ...here.filter((a) => !listed.has(a.pkg))];

/** Food, groceries and shopping are on from the start, and travel waits for a yes. */
export const budgetOn = (choices: AppChoices | undefined, id: string) => choices?.[id] ?? id !== 'travel';
export const appOn = (choices: AppChoices | undefined, a: App) => budgetOn(choices, a.categoryId) && choices?.[a.pkg] !== false;

/** All of a budget's apps at once. What was said about single ones goes, so switching it on brings every one back. */
export function switchBudget(choices: AppChoices | undefined, id: string, on: boolean, here?: readonly App[]): AppChoices {
  const its = new Set(everyApp(here).filter((a) => a.categoryId === id).map((a) => a.pkg));
  return { ...Object.fromEntries(Object.entries(choices ?? {}).filter(([k]) => !its.has(k))), [id]: on };
}
export function switchApp(choices: AppChoices | undefined, pkg: string, on: boolean): AppChoices {
  const { [pkg]: _, ...rest } = choices ?? {};
  return on ? rest : { ...rest, [pkg]: false };
}

/** What to list under each budget. Without a word from the phone, or in a sample month on a phone without shops, the usual ones. */
export const appsToShow = (here: readonly App[] | undefined, sample: boolean) => (id: string): App[] => {
  const its = (here ?? []).filter((a) => a.categoryId === id);
  return its.length || (here && !sample) ? its : WATCHABLE.filter((a) => a.usual && a.categoryId === id);
};

/** Older versions kept a plain list of what was on. Their travel apps stay as they were, and everything else starts on. */
export function choicesFrom(watched: string[]): AppChoices {
  const rides = WATCHABLE.filter((a) => a.categoryId === 'travel');
  if (!rides.some((a) => watched.includes(a.pkg))) return {};
  return { travel: true, ...Object.fromEntries(rides.filter((a) => !watched.includes(a.pkg)).map((a) => [a.pkg, false])) };
}

/** Whether a payee's name has this shop in it, as whole words. "Domino’s" and "H&M" don't end where `\b` looks. */
export function names(shop: string): (payee: string) => boolean {
  const it = new RegExp(`(?<![\\p{L}\\p{N}])${shop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu');
  return (payee) => it.test(payee);
}
