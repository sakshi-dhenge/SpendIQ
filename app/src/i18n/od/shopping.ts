import { rupees } from '../../core/format.ts';
import type { packUnits as Units, productNames as Names, shoppingCopy as Copy } from '../shopping.ts';

export const productNames: (typeof Names)['en-IN'] = {
  milk: 'କ୍ଷୀର', eggs: 'ଅଣ୍ଡା', bread: 'ବ୍ରେଡ୍', atta: 'ଅଟା', rice: 'ଚାଉଳ', dal: 'ଡାଲି', paneer: 'ପନିର୍', curd: 'ଦହି', butter: 'ଲହୁଣୀ', oil: 'ତେଲ', sugar: 'ଚିନି', tea: 'ଚା ପତି',
  coffee: 'କଫି', salt: 'ଲୁଣ', onions: 'ପିଆଜ', potatoes: 'ଆଳୁ', tomatoes: 'ଟମାଟୋ', bananas: 'କଦଳୀ', apples: 'ସେଓ', poha: 'ଚୁଡ଼ା', soap: 'ସାବୁନ୍', detergent: 'ଡିଟରଜେଣ୍ଟ୍',
  biscuits: 'ବିସ୍କୁଟ୍', pizza: 'ପିଜ୍ଜା', shoes: 'ଜୋତା', headphones: 'ହେଡଫୋନ୍', earbuds: 'ଇୟରବଡ୍', phone: 'ଫୋନ୍', shirt: 'ସାର୍ଟ୍', backpack: 'ବ୍ୟାକପ୍ୟାକ୍', running: 'ରନିଂ',
};

export const packUnits: (typeof Units)['en-IN'] = {
  g: ['ଗ୍ରାମ୍', 'କେଜି'],
  ml: ['ମିଲି', 'ଲିଟର୍'],
  pc: ['', ''],
};

const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ଓ ${xs.at(-1)}` : xs[0] ?? '');

export const shoppingCopy: (typeof Copy)['en-IN'] = {
  idea: 'କ୍ଷୀର, ଅଣ୍ଡା ଓ ବ୍ରେଡ୍ କେଉଁଠି ସବୁଠୁ ଶସ୍ତା?',
  list,
  size: (s) => `ସାଇଜ୍ ${s}`,
  sample: 'ନମୁନା ଦାମ୍',
  live: 'ଏବେକାର ଦାମ୍',
  choices: (n, from) => (n === 1 ? `ଗୋଟିଏ ମିଳିଲା, ${rupees(from)}।` : `${n}ଟି ବିକଳ୍ପ ଅଛି, ${rupees(from)}-ରୁ ଆରମ୍ଭ।`),
  leftAt: (price, left, w) => `${rupees(price)} ହେଲେ ${w.for} ${rupees(left)} ବାକି ରହିବ।`,
  checking: (n) => (n ? `${n}ଟି ଦୋକାନରେ ଦାମ୍ ଦେଖୁଛି` : 'ଦୋକାନଗୁଡ଼ିକରେ ଦାମ୍ ଦେଖୁଛି'),
  delivered: (shop, n) => `${shop}-ରେ ${rupees(n)}, ଡେଲିଭରି ସହ।`,
  at: (shop, noFees) => `${shop}-ରେ, ${noFees ? 'ଫି ଅଲଗା' : 'ଡେଲିଭରି ସହ'}`,
  beforeFees: (shop, n) => `${shop}-ରେ ${rupees(n)}, ଫି ଅଲଗା।`,
  row: {
    waiting: 'ଦେଖୁଛି',
    ready: 'ଦାମ୍ ମିଳିଲା',
    fees: (n) => `ଏଥିରେ ${rupees(n)} ଫି`,
    free: 'ମାଗଣା ଡେଲିଭରି',
    noFees: 'ଫି ଦେଖାଯାଇନାହିଁ',
    missing: (items) => `${items} ନାହିଁ`,
    failed: 'ଦେଖିପାରିଲି ନାହିଁ',
    other: (size) => `କେବଳ ${size}`,
  },
  dearerByFees: (shop) => `ଫି ମିଶାଇଲେ ${shop}-ରେ ଆଉ ଶସ୍ତା ପଡ଼େନି।`,
  unknownFees: (shop) => `${shop} ଫି ଦେଖାଏ ନାହିଁ, ତେଣୁ ସେଠାରେ ଆହୁରି କମ୍ ବି ହୋଇପାରେ।`,
  leaves: (n, w) => `ଏହା ପରେ ${w.for} ${rupees(n)} ବାକି ରହିବ।`,
  over: (n, w) => `${w.for} ଯେତିକି ବାକି ଅଛି, ଏହା ତାଠାରୁ ${rupees(n)} ଅଧିକ।`,
  notNow: 'ଏବେ ନୁହେଁ',
  open: (shop) => `${shop} ଖୋଲନ୍ତୁ`,
  opened: (shop) => `${shop} ଖୋଲିଗଲା।`,
  openedNote: 'ସେଠାରେ ଖୋଜିବାକୁ ପ୍ରତିଟିରେ ଟାପ୍ କରନ୍ତୁ। ଯାଞ୍ଚ ଓ ପେମେଣ୍ଟ୍ ସେମାନଙ୍କ ଆପ୍‌ରେ ହେବ।',
  now: { title: 'ଏହା କି ଏବେ ଦରକାର?', body: (left, w, date) => `${date} ପର୍ଯ୍ୟନ୍ତ ${w.for} ${rupees(left)} ଅଛି।`, wait: 'ଅପେକ୍ଷା କରିପାରିବ', need: 'ଏବେ ଦରକାର' },
  later: { title: (month) => `${month} ମାସରେ କିଣିଲେ ଭଲ ହେବ।`, body: 'ଦାମ୍ ଉପରେ ନଜର ରଖିବି, ଆଉ ମାସର ବଜେଟରେ ହେଲେ ଥରେ ଜଣାଇବି।', no: 'ନା, ଥାଉ', watch: 'ନଜର ରଖନ୍ତୁ' },
  watching: { title: (item) => `${item} ଦାମ୍ ଉପରେ ନଜର ରଖିଛି।`, under: (n) => `${rupees(n)}-ରୁ କମ୍`, body: 'ବଜେଟରେ ହେଲେ ଥରେ ଜଣାଇବି। ସେତେବେଳ ଯାଏଁ କିଛି କରିବାର ନାହିଁ।', see: 'ମୋ ତାଲିକା ଦେଖନ୍ତୁ' },
  noneUnder: (n) => `ଏଯାଏଁ ${rupees(n)}-ରୁ କମରେ କିଛି ନାହିଁ।`,
  lowest: (shop, n) => `ସବୁଠୁ କମ୍ ${rupees(n)}, ${shop}-ରେ।`,
  notFound: (item) => `${item} ଖୋଜିପାଇଲି ନାହିଁ।`,
  notHere: 'ସେଠାରେ ନାହିଁ',
  notFoundNote: 'ଯେଉଁ ଦୋକାନ ଦେଖିପାରେ, ସେଥିରୁ କୌଣସିଟିରେ ଏବେ ନାହିଁ।',
  cannot: (item) => `${item} ଦାମ୍ ଏବେ ଦେଖିପାରୁନାହିଁ।`,
  cannotNote: 'ଏବେ କେବଳ ସଉଦା ଦାମ୍ ତୁଳନା କରିପାରେ।',
  unclear: 'କ’ଣ ଖୋଜିବି?',
  unclearNote: 'ଏମିତି କୁହନ୍ତୁ: “କ୍ଷୀର, ଅଣ୍ଡା ଓ ବ୍ରେଡ୍” ବା “3,000-ରୁ କମରେ ରନିଂ ଜୋତା”।',
  failed: 'ଦୋକାନଗୁଡ଼ିକ ପାଖରେ ପହଞ୍ଚିପାରିଲି ନାହିଁ।',
  failedNote: 'କିଛି ସମୟ ପରେ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
  again: 'ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ',
  done: 'ହୋଇଗଲା',
};
