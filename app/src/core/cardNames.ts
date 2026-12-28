import { bankOf } from './banks.ts';

/** How the banks' messages write the cards in `core/cards.ts`. */
const WRITTEN: [bank: string, id: string, name: RegExp][] = [
  ['SBI Card', 'sbi_cashback', /\bcashback sbi card\b|\bsbi cashback (?:credit )?card\b/i],
  ['ICICI', 'icici_amazon', /\bamazon pay icici\b/i],
  ['Axis', 'axis_flipkart', /\bflipkart axis\b/i], ['Axis', 'axis_ace', /\baxis (?:bank )?ace\b/i], ['Axis', 'axis_airtel', /\bairtel axis\b/i],
  ['HSBC', 'hsbc_live', /\bhsbc live ?(?:\+|plus)/i],
  ['HDFC', 'hdfc_millennia', /\bmillennia\b/i], ['HDFC', 'hdfc_swiggy', /\bswiggy hdfc\b|\bhdfc bank swiggy\b/i],
];
/** Which card a message about this account names. */
export const cardNamed = (account: string, text: string) => WRITTEN.find(([bank, , name]) => bank === bankOf(account) && name.test(text))?.[1];
