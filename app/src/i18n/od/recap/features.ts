import type { featureCopy as Copy } from '../../recap/features.ts';

export const featureCopy: (typeof Copy)['en-IN'] = {
  label: 'ସଂଖ୍ୟାରେ',
  clock: { a: 'ଦ୍ୱିପହର ଆଗରୁ', b: 'ରାତି 9ଟା ପରେ', more: { a: (by) => `ରାତି 9ଟା ପରର ଖର୍ଚ୍ଚଠାରୁ ${by} ଅଧିକ।`, b: (by) => `ଦ୍ୱିପହର ଆଗର ଖର୍ଚ୍ଚଠାରୁ ${by} ଅଧିକ।` } },
  baskets: { a: 'ତ୍ୱରିତ ଡେଲିଭରି', b: 'ସଉଦା ଦୋକାନ', more: { a: (by) => `ସଉଦା ଦୋକାନଠାରୁ ${by} ଅଧିକ।`, b: (by) => `ତ୍ୱରିତ ଡେଲିଭରି ଆପଠାରୁ ${by} ଅଧିକ।` } },
  orders: { a: 'ଫୁଡ୍ ଆପ୍', b: 'ରେଷ୍ଟୁରାଣ୍ଟ', more: { a: (by) => `ରେଷ୍ଟୁରାଣ୍ଟଠାରୁ ${by} ଅଧିକ।`, b: (by) => `ଫୁଡ୍ ଆପଠାରୁ ${by} ଅଧିକ।` } },
  weekend: { a: 'ଶନି-ରବିବାର', b: 'ବାକି ଦିନ', more: { a: (by) => `ବାକି ସବୁ ଦିନର ମୋଟ ଖର୍ଚ୍ଚଠାରୁ ${by} ଅଧିକ।`, b: (by) => `ସବୁ ଶନି-ରବିବାରର ମୋଟ ଖର୍ଚ୍ଚଠାରୁ ${by} ଅଧିକ।` } },
  busy: { title: 'ସବୁଠୁ ବ୍ୟସ୍ତ ଦିନ', line: (count, places) => `ଗୋଟିଏ ଦିନରେ ${places}ଟି ଜାଗାରେ ${count}ଟି ପେମେଣ୍ଟ୍।` },
  gap: { title: 'ସବୁଠୁ ଲମ୍ବା ବିରତି', days: (n) => `${n} ଦିନ`, line: (from, to) => `${from}-ରୁ ${to} ଯାଏଁ ଫୁଡ୍ ଆପରେ କୌଣସି ପେମେଣ୍ଟ୍ ହୋଇନାହିଁ।` },
  journeys: { title: 'କ୍ୟାବର ମୋଟ ଖର୍ଚ୍ଚ', line: (count, each) => `${count}ଟି ପେମେଣ୍ଟ୍, ପ୍ରତିଥର ପ୍ରାୟ ${each}।` },
  repeat: { title: 'ସେଇ ଜାଗା, ସେଇ ଦାମ୍', line: (amount, times) => `ଗୋଟିଏ ଜାଗାରେ ${amount}, ${times} ଥର।`, named: (place, amount, times) => `${place}-ରେ ${amount}, ${times} ଥର।` },
  three: { title: 'ସବୁଠୁ ବଡ଼ ତିନିଟି ପେମେଣ୍ଟ୍', line: 'ଦୋକାନରେ ହୋଇଥିବା ଖର୍ଚ୍ଚର ଏତିକି ଅଂଶ କେବଳ ଏହି ପେମେଣ୍ଟଗୁଡ଼ିକର ଥିଲା।' },
  halfway: { title: 'ଏହି ଦିନ ସୁଦ୍ଧା ଅଧା ଖର୍ଚ୍ଚ', line: (days, rest) => `ଦୋକାନର ଅଧା ଖର୍ଚ୍ଚ ${days} ଦିନରେ ହେଲା, ବାକି ଅଧା ${rest} ଦିନରେ।` },
};
