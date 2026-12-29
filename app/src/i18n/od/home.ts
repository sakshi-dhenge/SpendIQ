import { rupees } from '../../core/format.ts';
import type { homeCopy as Copy } from '../home.ts';

const listed = (names: string[], and: string) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}` : names[0]);

export const homeCopy: (typeof Copy)['en-IN'] = {
  parts: { morning: 'ସକାଳ', day: 'ଅପରାହ୍ନ', evening: 'ସନ୍ଧ୍ୟା', night: 'ରାତି' },
  low: (w) => `${listed(w.map((x) => x.inline), 'ଓ')} ପାଇଁ ଅଳ୍ପ ବାକି`,
  todo: 'କରିବାର ଅଛି',
  know: 'ଜାଣି ରଖନ୍ତୁ',
  calm: { title: 'ଆଜି କିଛି କରିବାର ନାହିଁ', note: 'କିଛି ଥିଲେ ମୁଁ ଜଣାଇବି।' },
  more: (n) => `ଆଉ ${n}ଟି ଦେଖନ୍ତୁ`,
  less: 'କମ୍ ଦେଖନ୍ତୁ',
  known: {
    renews: (name) => `${name} ରିନ୍ୟୁ ହେବ`,
    every: { week: 'ପ୍ରତି ସପ୍ତାହରେ', month: 'ପ୍ରତି ମାସରେ', quarter: 'ପ୍ରତି ତିନି ମାସରେ', year: 'ବର୍ଷକୁ ଥରେ' },
    goal: (saved, early) => `${early > 0 ? `${early} ଦିନ ଆଗରୁ` : 'ଠିକ୍ ଚାଲିଛି'}, ${rupees(saved)} ଜମା`,
    goalWaits: 'ଏ ମାସରେ ଟଙ୍କା ବଳିଲେ ଜମା କରିପାରିବେ',
    skipped: (n, days) => `${n}ଟି ଜିନିଷ ବାଦ୍ ଦେବାରୁ ${days} ଦିନ ଆଗରୁ`,
  },
  pill: { debit: 'ବନ୍ଦ କରିବାକୁ ଯାଆନ୍ତୁ', how: 'କିପରି ରୋକିବେ', learn: 'ଯୋଡ଼ନ୍ତୁ', reached: 'ବାଛନ୍ତୁ', move: (n) => `${rupees(n)} ଘୁଞ୍ଚାନ୍ତୁ`, put: (n) => `${rupees(n)} ଦିଅନ୍ତୁ`, yes: 'ସମାନ' },
  guess: { title: 'ପ୍ରଥମ ବଜେଟ୍ ଅନ୍ଦାଜ ଥିଲା', note: 'ସାଧାରଣତଃ ଯେତିକି ଖର୍ଚ୍ଚ ହୁଏ, ସେତିକି ରଖନ୍ତୁ', action: 'ରଖନ୍ତୁ' },
  starting: (more) => `ଏବେ ପାଇଁ ଅନ୍ଦାଜ କରି ବଜେଟଗୁଡ଼ିକରେ ଟଙ୍କା ବାଣ୍ଟିଛି। ${more ? `ଆଉ ${rupees(more)} ଏଯାଏଁ କୌଣସି ବଜେଟରେ ନାହିଁ। ` : ''}ବଦଳାଇବାକୁ ଯେକୌଣସିଟିରେ ଟାପ୍ କରନ୍ତୁ।`,
  leftFor: (what) => `${what} ବାକି`,
  budgets: 'ଏହି ମାସରେ ପ୍ରତି ବଜେଟରେ କେତେ ବାକି',
  budgetLeft: (n) => `ଏହି ମାସରେ ${rupees(n)} ବାକି`,
  budgetOver: (n) => `ଏହି ମାସରେ ${rupees(n)} ଅଧିକ`,
  goalPlan: (saved, target) => `${rupees(target)}-ରୁ ${rupees(saved)}, କେବଳ ହିସାବରେ`,
  goalDone: 'ପୂରା ଜମା ହୋଇଗଲା',
  hintSay: '31 ତାରିଖ ସାଙ୍ଗମାନଙ୍କ ସହ ଡିନର୍, 1200',
  thenShops: 'ଏବେ ଦାମ୍ ତୁଳନା କରନ୍ତୁ',
  start: { title: 'ପ୍ରତି ମାସରେ କେତେ ଟଙ୍କା ଆସେ?', text: 'ତାପରେ ପୂରା ମାସରେ କେତେ ବାକି ଅଛି ମୁଁ ଦେଖାଇପାରିବି।', action: 'ଦରମା ଯୋଡ଼ନ୍ତୁ' },
  first: { title: 'ଆଜି କେତେ ଖର୍ଚ୍ଚ ହେଲା?', text: 'ଏକାଥରେ କହିଦିଅନ୍ତୁ, ଯେପରି “ଚା 20, ଅଟୋ 80 ଓ ଲଞ୍ଚ୍ 150”।', action: 'କୁହନ୍ତୁ', pay: 'ଯୋଡ଼ନ୍ତୁ' },
};
