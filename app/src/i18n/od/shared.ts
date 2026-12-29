import { rupees } from '../../core/format.ts';
import type { shareCopy as Copy } from '../shared.ts';

export const shareCopy: (typeof Copy)['en-IN'] = {
  compare: (item, price) => (price ? `${rupees(price)}-ରେ · ସେହିଭଳି ${item}-ର ଦାମ୍ ତୁଳନା` : `${item}-ର ଦାମ୍ ତୁଳନା`),
  lowest: 'ଏହାଠାରୁ କମ୍ ଦାମ୍ ମିଳିଲା ନାହିଁ।',
  others: (n, shop) => `ସବୁଠୁ ପାଖ ଦାମ୍ ${shop}-ରେ ${rupees(n)}।`,
  less: (n) => `ଆପଣ ପଠାଇଥିବା ଦାମଠାରୁ ${rupees(n)} କମ୍।`,
  ask: 'କ’ଣ ଦେଖୁଛନ୍ତି ଆଉ ଦାମ୍ କେତେ?',
};
