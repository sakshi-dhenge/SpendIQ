import type { askCopy as Asks, foundCopy as Copy, foundKinds as Kinds, foundLines as Lines, foundTimes as Times } from '../found.ts';

export const foundCopy: (typeof Copy)['en-IN'] = {
  noticed: 'ଚାଣକ୍ୟ ଲକ୍ଷ୍ୟ କଲେ',
  options: 'ବିକଳ୍ପ',
  dismiss: 'କାମର ନୁହେଁ',
  quiet: 'ଏହି ବିଷୟ ଆଉ ଉଠାଇବି ନାହିଁ',
  payments: 'ଏହି ପେମେଣ୍ଟଗୁଡ଼ିକ',
};

export const askCopy: (typeof Asks)['en-IN'] = {
  where: (c) => `ଏହି ମାସରେ ${c.on} ଟଙ୍କା କେଉଁଠି ଗଲା?`, less: (c) => `${c.on} ଖର୍ଚ୍ଚ କିପରି କମାଇବି?`, versus: (c) => `ଗତ ମାସ ତୁଳନାରେ ${c.on} କେତେ ଖର୍ଚ୍ଚ ହେଲା?`,
  shop: (name) => `ଏହି ମାସରେ ${name}-ରେ କେତେ ଖର୍ଚ୍ଚ ହେଲା?`, bill: 'ମୋର କାର୍ଡ୍ ବିଲ୍ କେବେ ଦେବାକୁ ହେବ?', plans: 'ମୋର କେଉଁ କେଉଁ ସବସ୍କ୍ରିପସନ୍ ଚାଲୁ ଅଛି?',
};

export const foundKinds: (typeof Kinds)['en-IN'] = {
  food_app: 'ଫୁଡ୍ ଡେଲିଭରି',
  eating_out: 'ବାହାରେ ଖାଇବା',
  quick: 'ତ୍ୱରିତ ସଉଦା ଡେଲିଭରି',
  grocery: 'ସଉଦା ଦୋକାନ',
  cab: 'କ୍ୟାବ୍',
  travel: 'ଯାତାୟାତ',
  fuel: 'ଇନ୍ଧନ',
  online: 'ଅନଲାଇନ୍ ସପିଂ',
  store: 'ଦୋକାନରେ ସପିଂ',
  fun: 'ମନୋରଞ୍ଜନ',
};

export const foundTimes: (typeof Times)['en-IN'] = {
  morning: 'ସକାଳେ',
  afternoon: 'ଅପରାହ୍ନରେ',
  evening: 'ସନ୍ଧ୍ୟାରେ',
  night: 'ରାତିରେ',
  weekends: 'ସପ୍ତାହାନ୍ତରେ',
  weekdays: 'ସୋମରୁ ଶୁକ୍ରବାର ମଧ୍ୟରେ',
};

const byOd = (f: { today: boolean; through: number }) => (f.today ? 'ଏହି ମାସରେ ଏଯାଏଁ' : `${f.through} ତାରିଖ ପର୍ଯ୍ୟନ୍ତ`);

export const foundLines: (typeof Lines)['en-IN'] = {
  on: (x) => x,
  shift: (f) =>
    f.toDoor && f.perPayment
      ? { title: 'ସଉଦା ଡେଲିଭରି ବଢ଼ିଲା, ଦୋକାନ ବିଲ୍ କମିଲା', note: `${byOd(f)} ${f.count} ଥର, ଗତ ମାସରେ ସେତେବେଳ ଯାଏଁ ${f.lastCount} ଥର। ଦୋକାନର ହାରାହାରି ବିଲ୍ ${f.was}-ରୁ କମି ${f.other} ହେଲା।` }
      : f.perPayment
        ? { title: `${f.a}-ରେ ଅଧିକ ଥର, ${f.b}-ରେ ଛୋଟ ଅଙ୍କ`, note: `${byOd(f)} ${f.count} ଥର ପେମେଣ୍ଟ୍ ହେଲା, ଗତ ମାସରେ ଏହି ତାରିଖ ଯାଏଁ ${f.lastCount} ଥର। ${f.b}-ରେ ହାରାହାରି ପେମେଣ୍ଟ୍ ${f.was}-ରୁ କମି ${f.other} ହେଲା।` }
        : { title: `${f.a}-ରେ ଅଧିକ, ${f.b}-ରେ କମ୍`, note: `${f.through} ତାରିଖ ପର୍ଯ୍ୟନ୍ତ ଗତ ମାସ ତୁଳନାରେ ${f.a}-ରେ ଖର୍ଚ୍ଚ ${f.last}-ରୁ ବଢ଼ି ${f.total} ହେଲା, ଆଉ ${f.b}-ରେ ${f.was}-ରୁ କମି ${f.other}।` },
  creep: (f) => ({ title: `${f.a} · ପ୍ରତିଥର ହାରାହାରି ${f.more} ଅଧିକ`, note: `${byOd(f)} ${f.count}ଟି ପେମେଣ୍ଟର ହାରାହାରି ${f.average}। ଗତ ମାସରେ ଏହି ତାରିଖ ଯାଏଁ ${f.before} ଥିଲା।` }),
  more_for_less: (f) => ({ title: `${f.a}-ରେ ପେମେଣ୍ଟ୍ ବଢ଼ିଲା, ଖର୍ଚ୍ଚ କମିଲା`, note: `${byOd(f)} ${f.count} ଥରରେ ${f.total} ଗଲା। ଗତ ମାସରେ ଏହି ତାରିଖ ଯାଏଁ ${f.lastCount} ଥରରେ ${f.last} ଯାଇଥିଲା।` }),
  win: (f) => ({ title: `${f.a}-ରେ ଖର୍ଚ୍ଚ କମ୍ ରଖିଛନ୍ତି`, note: `ପ୍ରତି ମାସର ପ୍ରଥମ ${f.through} ଦିନରେ ଖର୍ଚ୍ଚ ହେଲା ${f.old}-ରେ ${f.earlier}, ${f.prev}-ରେ ${f.last} ଓ ${f.m}-ରେ ${f.total}।` }),
  cluster: (f) => ({ title: `${f.a}-ରେ ସବୁଠୁ ଅଧିକ ଖର୍ଚ୍ଚ ${f.time}`, note: `${byOd(f)} ${f.all ? `ପୂରା ${f.total}` : `${f.total}-ରୁ ${f.part}`} ଗଲା ${f.time}।` }),
};
