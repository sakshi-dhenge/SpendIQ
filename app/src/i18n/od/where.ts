import { rupees } from '../../core/format.ts';
import type { Kind } from '../../core/merchants.ts';
import type { whereCopy as Copy } from '../where.ts';

const ORDERS: Kind[] = ['food_app', 'quick', 'online'];
const pays = (kind: Kind, n: number) => `${n}ଟି ${ORDERS.includes(kind) ? 'ଅର୍ଡର୍' : kind === 'cab' ? 'ରାଇଡ୍' : 'ପେମେଣ୍ଟ୍'}`;

export const whereCopy: (typeof Copy)['en-IN'] = {
  title: 'ଟଙ୍କା କେଉଁଠି ଗଲା',
  all: 'ସବୁ ଜାଗା ଦେଖନ୍ତୁ',
  rest: 'ବାକି ସବୁ',
  none: 'ଏହି ମାସରେ ଏଯାଏଁ କିଛି ଖର୍ଚ୍ଚ ହୋଇନାହିଁ',
  spentIn: (month) => `${month} ମାସରେ ଖର୍ଚ୍ଚ`,
  times: pays,
  most: (name, total, times) => `ଦୋକାନ ଓ ଆପ୍ ମଧ୍ୟରେ ସବୁଠୁ ଅଧିକ ${name}-ରେ ଗଲା: ${times}-ରେ ${rupees(total)}।`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'ସ୍ୱାସ୍ଥ୍ୟ', fun: 'ସିନେମା ଓ ମନୋରଞ୍ଜନ', bills: 'ବିଲ୍', people: 'ଲୋକମାନେ', cash: 'ନଗଦ', local: 'ଅନ୍ୟ ଦୋକାନ', unsorted: 'ଏଯାଏଁ ସଜା ହୋଇନାହିଁ' },
  tag: {
    food_app: 'ଆପ୍', eating_out: 'ବାହାରେ ଖାଇବା', quick: 'ଡେଲିଭରି', grocery: 'ଦୋକାନ', online: 'ଅନଲାଇନ୍', store: 'ଦୋକାନ', cab: 'ରାଇଡ୍', travel: 'ଯାତାୟାତ', fuel: 'ଇନ୍ଧନ', health: '', fun: '', subscription: 'ସବସ୍କ୍ରିପସନ୍',
    bills: 'ବିଲ୍', loan: 'କିସ୍ତି', insurance: 'ପ୍ରିମିୟମ୍', invest: 'ନିବେଶ', person: '', cash: '', local: '',
  },
  outside: (n) => `ଏଥିରୁ ${rupees(n)} ଆପଣଙ୍କ ବଜେଟ୍ ବାହାରେ।`,
  move: {
    to: (name) => `${name}-କୁ ଏଠାକୁ ଘୁଞ୍ଚାନ୍ତୁ`,
    none: 'କୌଣସି ବଜେଟ୍ ନୁହେଁ',
    done: (name, to) => (to ? `${name} ଏବେ ${to}-ରେ ଅଛି, ଆଗକୁ ମଧ୍ୟ ଏଠାରେ ରହିବ।` : `${name} ଏବେ କୌଣସି ବଜେଟରେ ଗଣାଯିବ ନାହିଁ।`),
    hint: 'ଏହା କ’ଣ କହିବାକୁ ଟାପ୍ କରନ୍ତୁ, ମୁଁ ମନେ ରଖିବି।',
    ai: 'AI ସଜାଇଛି',
  },
  sheet: {
    other: 'ଅନ୍ୟାନ୍ୟ',
    none: 'ବଜେଟ୍ ନାହିଁ',
    invest: 'ନିବେଶ',
    loan: 'ଲୋନ୍',
    insurance: 'ବୀମା',
    once: (to) => `ଏହି ପେମେଣ୍ଟ୍ ଏବେ ${to}-ରେ ଅଛି।`,
    earlier: (n) => `ଆଉ ${n}ଟି, ଏହା ଆଗରୁ`,
    split: 'ଅନ୍ୟମାନଙ୍କ ସହ ଭାଗ',
    less: 'ଜଣେ କମ୍',
    more: 'ଜଣେ ଅଧିକ',
  },
  apartTitle: 'ଅଲଗା ରଖାଯାଇଛି',
  apartNote: 'ଏହି ପେମେଣ୍ଟଗୁଡ଼ିକ ଖର୍ଚ୍ଚରେ ଗଣାଯାଏ ନାହିଁ।',
  apart: { goal: 'ଆପଣଙ୍କ ଲକ୍ଷ୍ୟ ପାଇଁ ଦିଆ', invest: 'ନିବେଶ', loan: 'EMI ଓ ଲୋନ୍', insurance: 'ବୀମା', subscription: 'ନିୟମିତ ପେମେଣ୍ଟ୍' },
  paidFor: {
    invest: (when) => `${when} ନିବେଶ କଲେ`,
    loan: (when) => `${when} EMI ଓ ଲୋନରେ ଦେଲେ`,
    insurance: (when) => `${when} ବୀମା ପାଇଁ ଦେଲେ`,
  },
  included: 'ଖର୍ଚ୍ଚରେ ସାମିଲ୍',
  manage: 'ଆଗାମୀ ପେମେଣ୍ଟ୍ ଦେଖନ୍ତୁ',
  back: (n) => `${rupees(n)} ଫେରି ଆସିଲା`,
  at: (place, when) => `${when} ${place}-ରେ ଖର୍ଚ୍ଚ`,
};
