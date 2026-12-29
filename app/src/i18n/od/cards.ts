import { rupees } from '../../core/format.ts';
import type { cardsCopy as Copy, cardWord as Word } from '../cards.ts';

export const cardWord: (typeof Word)['en-IN'] = 'କାର୍ଡ୍';

export const cardsCopy: (typeof Copy)['en-IN'] = {
  pay: (card, back) => `${card}-ରେ ଦିଅନ୍ତୁ। ପ୍ରାୟ ${rupees(back)} ଫେରସ୍ତ ମିଳିବ।`,
  which: (bank) => `ଏହା କେଉଁ ${bank}?`,
  whichNote: 'ତାହେଲେ ଜଣାଇପାରିବି ଏଥିରୁ କେତେ ଫେରସ୍ତ ମିଳେ।',
  other: 'ଅନ୍ୟ ଗୋଟିଏ',
  another: (bank) => `ଅନ୍ୟ ${bank}`,
  unknown: 'ଏଥିରୁ କେତେ ଫେରସ୍ତ ମିଳେ ମତେ ଜଣା ନାହିଁ।',
  gives: 'କେତେ ଫେରସ୍ତ ଦିଏ',
  where: { online: 'ଅନଲାଇନ୍', shops: 'ଦୋକାନରେ', eat: 'ଖାଇବା ଓ ସଉଦା', rest: 'ବାକି ସବୁ' },
  upTo: (n) => `ମାସକୁ ସର୍ବାଧିକ ${rupees(n)}`,
  from: (n) => `${rupees(n)} ବା ଅଧିକ ଅର୍ଡରରେ`,
  none: 'ଆପଣ ଯେଉଁଠି କିଣାକିଣି କରନ୍ତି ସେଠାରେ ଅତିରିକ୍ତ କିଛି ନାହିଁ।',
  source: (site, when, bank) => (bank ? `${site}-ରୁ, ${when}-ରେ ଦେଖାଯାଇଛି।` : `${site}-ରୁ, ବ୍ୟାଙ୍କ୍ ସାଇଟ୍ ନୁହେଁ। ${when}-ରେ ଦେଖାଯାଇଛି।`),
};
