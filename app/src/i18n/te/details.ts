import { rupees } from '../../core/format.ts';
import type { detailsCopy as Copy } from '../details.ts';
import { knowCopy } from './know.ts';
import { te } from './ends.ts';

export const detailsCopy: (typeof Copy)['en-IN'] = {
  title: {
    upi: 'UPI పేమెంట్', upi_lite: 'UPI Lite పేమెంట్', debit: 'కార్డ్ పేమెంట్', credit: 'కార్డ్ పేమెంట్', netbanking: 'నెట్ బ్యాంకింగ్ పేమెంట్', autopay: 'ఆటో పేమెంట్',
    cash: 'ATM నుంచి క్యాష్', wallet: 'వాలెట్ పేమెంట్', transfer: 'బ్యాంక్ ట్రాన్స్‌ఫర్',
  },
  payment: 'బ్యాంక్ పేమెంట్',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'డెబిట్ కార్డ్', credit: 'క్రెడిట్ కార్డ్', netbanking: 'నెట్ బ్యాంకింగ్', autopay: 'ఆటోపే', cash: 'ATM', wallet: 'వాలెట్', transfer: 'బ్యాంక్ ట్రాన్స్‌ఫర్' },
  kind: { food_app: 'ఫుడ్ యాప్', eating_out: 'బయట తిన్నది', quick: 'క్విక్ డెలివరీ', grocery: 'కిరాణా', online: 'ఆన్‌లైన్ షాపు', store: 'షాపు', cab: 'క్యాబ్', travel: 'ట్రావెల్', fuel: 'పెట్రోల్', health: 'హెల్త్', subscription: 'సబ్‌స్క్రిప్షన్', loan: 'లోన్', insurance: 'ఇన్సూరెన్స్', invest: 'ఇన్వెస్ట్‌మెంట్' },
  pharmacy: 'మెడికల్ షాపు',
  bill: { power: 'కరెంట్', gas: 'గ్యాస్', water: 'నీళ్లు', internet: 'ఇంటర్నెట్', tv: 'TV', phone: 'ఫోన్, ఇంటర్నెట్' },
  card: (bank) => `${bank} కార్డ్`, creditCard: (bank) => `${bank} క్రెడిట్ కార్డ్`, debitCard: (bank) => `${bank} డెబిట్ కార్డ్`, account: (bank) => `${bank} అకౌంట్`,
  through: (x) => `${x} ద్వారా`, toId: (x) => `${x} IDకి`, inApp: (x) => te(x, 'లో'),
  label: { with: 'దేనితో', from: 'ఎక్కడి నుంచి', how: 'ఎలా', bought: 'కొన్నది', order: 'ఆర్డర్', where: 'ఎక్కడ', called: 'బ్యాంక్‌లో పేరు', told: 'చెప్పింది', ref: 'రిఫరెన్స్' },
  bank: (name, by) => (name ? `${name} ${by}` : `బ్యాంక్ ${by}`),
  by: { text: 'మెసేజ్', mail: 'ఈమెయిల్', both: 'మెసేజ్, ఈమెయిల్' },
  told: { statement: 'మీ స్టేట్‌మెంట్', receipt: 'మీ రసీదు', upi_lite: 'మీ UPI Lite హిస్టరీ', you: 'మీరు' },
  split: (paid, people) => knowCopy.part(paid, people),
  again: (n, of, month, total, person) => `${te(month, 'లో')} ${person ? '' : 'ఇక్కడ '}${n === of ? `${n}వ సారి` : `${of} సార్లలో ${n}వది`}, మొత్తం ${rupees(total)}`,
};
