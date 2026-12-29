import { rupees } from '../../core/format.ts';
import type { detailsCopy as Copy } from '../details.ts';

export const detailsCopy: (typeof Copy)['en-IN'] = {
  title: {
    upi: 'UPI ପେମେଣ୍ଟ୍', upi_lite: 'UPI Lite ପେମେଣ୍ଟ୍', debit: 'କାର୍ଡ୍ ପେମେଣ୍ଟ୍', credit: 'କାର୍ଡ୍ ପେମେଣ୍ଟ୍', netbanking: 'ନେଟ୍ ବ୍ୟାଙ୍କିଂ ପେମେଣ୍ଟ୍', autopay: 'ଅଟୋ-ପେମେଣ୍ଟ୍',
    cash: 'ATM-ରୁ ନଗଦ', wallet: 'ୱାଲେଟ୍ ପେମେଣ୍ଟ୍', transfer: 'ବ୍ୟାଙ୍କ୍ ଟ୍ରାନ୍ସଫର୍',
  },
  payment: 'ବ୍ୟାଙ୍କ୍ ପେମେଣ୍ଟ୍',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'ଡେବିଟ୍ କାର୍ଡ୍', credit: 'କ୍ରେଡିଟ୍ କାର୍ଡ୍', netbanking: 'ନେଟ୍ ବ୍ୟାଙ୍କିଂ', autopay: 'ଅଟୋପେ', cash: 'ATM', wallet: 'ୱାଲେଟ୍', transfer: 'ବ୍ୟାଙ୍କ୍ ଟ୍ରାନ୍ସଫର୍' },
  kind: { food_app: 'ଫୁଡ୍ ଆପ୍', eating_out: 'ବାହାରେ ଖାଇବା', quick: 'ତ୍ୱରିତ ଡେଲିଭରି', grocery: 'ସଉଦା', online: 'ଅନଲାଇନ୍ ଦୋକାନ', store: 'ଦୋକାନ', cab: 'କ୍ୟାବ୍', travel: 'ଯାତାୟାତ', fuel: 'ଇନ୍ଧନ', health: 'ସ୍ୱାସ୍ଥ୍ୟ', subscription: 'ସବସ୍କ୍ରିପସନ୍', loan: 'ଲୋନ୍', insurance: 'ବୀମା', invest: 'ନିବେଶ' },
  pharmacy: 'ଔଷଧ ଦୋକାନ',
  bill: { power: 'ବିଜୁଳି', gas: 'ଗ୍ୟାସ୍', water: 'ପାଣି', internet: 'ଇଣ୍ଟରନେଟ୍', tv: 'ଟିଭି', phone: 'ଫୋନ୍ ଓ ଇଣ୍ଟରନେଟ୍' },
  card: (bank) => `${bank} କାର୍ଡ୍`,
  creditCard: (bank) => `${bank} କ୍ରେଡିଟ୍ କାର୍ଡ୍`,
  debitCard: (bank) => `${bank} ଡେବିଟ୍ କାର୍ଡ୍`,
  account: (bank) => `${bank} ଆକାଉଣ୍ଟ୍`,
  through: (x) => `${x} ଜରିଆରେ`,
  toId: (x) => `${x} ID-କୁ`,
  inApp: (x) => `${x} ଆପ୍‌ରେ`,
  label: { with: 'ଦେଇଛନ୍ତି', from: 'କେଉଁଠୁ', how: 'କିପରି', bought: 'କ’ଣ କିଣିଲେ', order: 'ଅର୍ଡର୍', where: 'କେଉଁଠି', called: 'ବ୍ୟାଙ୍କରେ ନାଁ', told: 'ତଥ୍ୟର ଉତ୍ସ', ref: 'ରେଫରେନ୍ସ' },
  bank: (name, by) => (name ? `${name}-ର ${by}` : `ବ୍ୟାଙ୍କର ${by}`),
  by: { text: 'ମେସେଜ୍', mail: 'ଇମେଲ୍', both: 'ମେସେଜ୍ ଓ ଇମେଲ୍' },
  told: { statement: 'ଆପଣଙ୍କ ଷ୍ଟେଟମେଣ୍ଟ୍', receipt: 'ଆପଣଙ୍କ ରସିଦ୍', upi_lite: 'ଆପଣଙ୍କ UPI Lite ହିଷ୍ଟ୍ରି', you: 'ଆପଣ' },
  split: (paid, _people) => `${_people} ଜଣରେ ${rupees(paid)}, ଆପଣଙ୍କ ଭାଗ`,
  again: (n, of, month, total, person) => `${month} ମାସରେ ${person ? '' : 'ଏଠାରେ '}${n === of ? `${n} ଥର` : `${of} ଥରରୁ ${n} ନମ୍ବର`}, ମୋଟ ${rupees(total)}`,
};
