import { rupees } from '../../core/format.ts';
import type { cardFactCopy as Copy } from '../cardFacts.ts';

export const cardFactCopy: (typeof Copy)['en-IN'] = {
  name: (bank) => `${bank} କାର୍ଡ୍`,
  owed: {
    after: (card) => `ଆପଣଙ୍କ ${card}-ରେ ବକେୟା ଅଛି`,
    none: (card) => `ଆପଣଙ୍କ ${card}-ରେ କିଛି ବକେୟା ନାହିଁ।`,
    paid: (n) => `ଏହାର ଶେଷ ବିଲ୍, ${rupees(n)}, ଭରା ହୋଇଛି।`,
    due: (n, on) => `ଏଥିରୁ ${rupees(n)} ଦେବାର ଅଛି ${on} ସୁଦ୍ଧା।`,
  },
  minimum: {
    after: (card) => `ଆପଣଙ୍କ ${card}-ରେ ଅତିକମରେ ଏତିକି ଦେବାକୁ ହେବ`,
    bill: (n, on) => `ପୂରା ବିଲ୍ ${rupees(n)}, ଦେବାର ଅଛି ${on} ସୁଦ୍ଧା। ପୂରା ଦେଲେ କୌଣସି ସୁଧ ଲାଗିବ ନାହିଁ।`,
    unknown: 'ବ୍ୟାଙ୍କ୍ ମେସେଜରେ ମିନିମମ୍ ଲେଖା ନଥିଲା।',
    none: 'କୌଣସି କାର୍ଡ୍ ବିଲ୍ ବାକି ନାହିଁ।',
  },
  limit: {
    after: (card) => `ଆପଣଙ୍କ ${card}-ରେ ଏବେ ବି ବ୍ୟବହାର ହୋଇପାରିବ`,
    said: (on) => `ବ୍ୟାଙ୍କ୍ ଏହା ${on}-ରେ ଜଣାଇଥିଲା।`,
    unknown: (card) => `ଆପଣଙ୍କ ${card}-ରେ କେତେ ଲିମିଟ୍ ବାକି ଅଛି ବ୍ୟାଙ୍କ୍ ଜଣାଇନାହିଁ।`,
    line: (card, n) => `${card}: ${rupees(n)}`,
  },
  since: {
    after: (card) => `ଶେଷ ବିଲ୍ ପରେ ଆପଣଙ୍କ ${card}-ରେ ଖର୍ଚ୍ଚ`,
    none: (card) => `ଶେଷ ବିଲ୍ ପରେ ଆପଣଙ୍କ ${card}-ରେ କିଛି କିଣାଯାଇନାହିଁ।`,
  },
  afterBill: {
    after: 'କାର୍ଡ୍ ବିଲ୍ ଭରିବା ପରେ ବ୍ୟାଙ୍କରେ ରହିବ',
    bill: (n, on) => `ବିଲ୍ ${rupees(n)}, ଦେବାର ଅଛି ${on} ସୁଦ୍ଧା।`,
  },
  afterCard: {
    after: 'ପୂରା କାର୍ଡ୍ ଟଙ୍କା ଭରିବା ପରେ ବ୍ୟାଙ୍କରେ ରହିବ',
    bill: (n, on) => `${on} ସୁଦ୍ଧା କାର୍ଡର କେବଳ ${rupees(n)} ଦେଲେ ଚଳିବ।`,
    card: 'ପୂରା କାର୍ଡ୍',
  },
};
