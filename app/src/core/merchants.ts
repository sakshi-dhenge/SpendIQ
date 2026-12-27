import { WATCHABLE } from './apps.ts';

/** Money that left but fits none of the starting budgets: bills, cash, people. It never counts against one. */
export const NO_BUDGET = 'other';

/** Well-known Indian payees by budget, as they appear in bank messages. The first match wins, so Instamart is ahead of Swiggy. */
const KNOWN: [categoryId: string, names: string[]][] = [
  ['groceries', [
    'instamart', 'grofers', 'blink commerce', 'bigbasket', 'big basket', 'innovative retail', 'jiomart', 'dmart', 'avenue supermarts', 'reliance fresh', 'reliance smart',
    'smart bazaar', 'star bazaar', 'nature s basket', 'natures basket', 'spencers', 'ratnadeep', 'licious', 'country delight', 'milkbasket', 'mother dairy',
  ]],
  ['travel', [
    'uberindia', 'uberrides', 'olacabs', 'ola cabs', 'ola money', 'ani technologies', 'rapido', 'roppen', 'namma yatri', 'irctc', 'indian railways', 'uts', 'redbus', 'abhibus', 'makemytrip', 'goibibo', 'ixigo',
    'cleartrip', 'easemytrip', 'indigo', 'interglobe', 'air india', 'akasa air', 'dmrc', 'delhi metro', 'mumbai metro', 'namma metro', 'bmrcl', 'bmtc', 'msrtc', 'ksrtc', 'indian oil', 'iocl',
    'bharat petroleum', 'bpcl', 'hindustan petroleum', 'hpcl', 'fastag',
  ]],
  ['food', [
    'dominos', 'domino s', 'jubilant foodworks', 'mcdonalds', 'mcdonald s', 'kfc', 'burger king', 'pizza hut', 'subway', 'starbucks', 'chaayos', 'chai point', 'cafe coffee day',
    'third wave coffee', 'blue tokai', 'haldiram', 'haldirams', 'faasos', 'eatsure', 'eatclub', 'behrouz', 'box8', 'wow momo', 'barbeque nation', 'magicpin',
  ]],
  ['shopping', [
    'ajio', 'nykaa', 'meesho', 'tata cliq', 'croma', 'decathlon', 'ikea', 'lifestyle', 'westside', 'zudio', 'pantaloons', 'shoppers stop', 'max fashion', 'reliance digital',
    'reliance trends', 'vijay sales', 'snapdeal', 'firstcry', 'lenskart', 'h m', 'uniqlo', 'miniso',
  ]],
  [NO_BUDGET, [
    'airtel', 'jio', 'vodafone', 'vi prepaid', 'vi postpaid', 'bsnl', 'act fibernet', 'tata play', 'dish tv', 'bescom', 'msedcl', 'mahavitaran', 'tata power', 'adani electricity', 'adani gas', 'bses',
    'torrent power', 'mahanagar gas', 'indane', 'netflix', 'spotify', 'hotstar', 'youtube', 'sonyliv', 'apple services', 'google one', 'google play', 'lic', 'cred', 'cred club',
  ]],
];

const words = (s: string) => ` ${s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;
/** Joined names, as in "swiggyupi@axb" or "zomatoonline". Shorter ones would also match people: "Uberoi", "Nicola". */
const JOINABLE = 6;

const PAYEES: { name: string; key: string; categoryId: string }[] = [
  ...KNOWN.slice(0, 1).flatMap(rows),
  ...WATCHABLE.map(({ name, categoryId }) => ({ name, key: name.toLowerCase(), categoryId })),
  ...KNOWN.slice(1).flatMap(rows),
];
function rows([categoryId, names]: (typeof KNOWN)[number]) {
  return names.map((key) => ({ name: key.replace(/(^|\s)\p{L}/gu, (l) => l.toUpperCase()), key, categoryId }));
}

/** The budget a well-known payee belongs to, or nothing when we'd be guessing. */
export function knownPayee(payee: string): { name: string; categoryId: string } | undefined {
  const said = words(payee);
  return PAYEES.find(({ key }) => said.includes(` ${key} `) || (key.length >= JOINABLE && said.includes(` ${key}`)));
}
