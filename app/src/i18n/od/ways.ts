import { rupees } from '../../core/format.ts';
import type { waysCopy as Copy } from '../ways.ts';

export const waysCopy: (typeof Copy)['en-IN'] = {
  title: 'ଜମାଇବାର ଉପାୟ',
  keep: 'ପ୍ରତି ମାସରେ ହାତରେ ରଖିପାରିବେ',
  sooner: (goal, days) => `ଏଭଳି ପ୍ରତି ମାସରେ ${goal} ପାଇଁ ତାରିଖ ${days} ଦିନ ଆଗେଇବ।`,
  then: 'ତାପରେ',
  also: 'ଏଗୁଡ଼ିକ ବି ଦେଖିବା ଯୋଗ୍ୟ',
  less: (of, n, week) => {
    const [when, many] = [week ? 'ସପ୍ତାହରେ' : 'ମାସରେ', n === 1 ? 'ଗୋଟିଏ' : 'ଦୁଇଟି'];
    return of === 'eating_out'
      ? `${when} ${n === 1 ? 'ଥରେ' : 'ଦୁଇଥର'} କମ୍ ବାହାରେ ଖାଇବା`
      : of === 'store'
        ? `${when} ${n === 1 ? 'ଥରେ' : 'ଦୁଇଥର'} କମ୍ ସପିଂ`
        : of === 'food_app'
          ? `${when} ଖାଇବାର ${many} ଅର୍ଡର୍ କମ୍`
          : `${when} ${many} ${of === 'cab' ? 'ରାଇଡ୍' : of === 'online' ? 'ଅନଲାଇନ୍ ଅର୍ଡର୍' : 'ଆଉଟିଂ'} କମ୍`;
  },
  seen: (month, count, each) => `${month} ମାସରେ ${count} ଥର, ପ୍ରତିଥର ପ୍ରାୟ ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${month} ମାସରେ ${count} ଥର, ମୋଟ ${rupees(all)}। ପ୍ରାୟ ${rupees(fees)} ପ୍ଲାଟଫର୍ମ ଫି।`,
  card: (name, places, month, missed) => ({ title: `${places.length ? `${places.join(' ଓ ')}-ରେ` : 'ଅନଲାଇନରେ'} ${name} ବ୍ୟବହାର କରନ୍ତୁ`, why: `${month} ମାସରେ ${rupees(missed)} ଅନ୍ୟ ଉପାୟରେ ଯାଇଥିଲା।` }),
  cabs: (month, count, each, fare) => ({ title: 'ଦୁଇଟି କ୍ୟାବ୍ ବଦଳରେ ମେଟ୍ରୋ', why: `${month} ମାସରେ ${count} ଥର, ପ୍ରତିଥର ପ୍ରାୟ ${rupees(each)}। ମେଟ୍ରୋ ପ୍ରାୟ ${rupees(fare)}।` }),
  twice: (job, names, all, least) => ({ title: `ଗୋଟିଏ ${{ music: 'ମ୍ୟୁଜିକ୍', video: 'ଷ୍ଟ୍ରିମିଂ', storage: 'ଷ୍ଟୋରେଜ୍', ai: 'AI' }[job]} ପ୍ଲାନ୍ ରଖନ୍ତୁ`, why: `${names}, ମିଶି ମାସକୁ ${rupees(all)}। ${least} ଛାଡ଼ିଦେଲେ ଏତିକି ହାତରେ ରହିବ।` }),
  plan: (name, when) => ({ title: `${name} ବନ୍ଦ କରନ୍ତୁ`, why: `ରିନ୍ୟୁ ହେବ ${when}। କେବଳ ଯଦି ଆଉ ବ୍ୟବହାର କରୁନାହାନ୍ତି।` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} କମାନ୍ତୁ`,
  lowered: (w, limit) => `${w.budget} ଏବେ ମାସକୁ ${rupees(limit)}`,
  see: 'ଦେଖନ୍ତୁ',
  plans: 'ଦୁଇଟି ପ୍ଲାନ୍ ଦେଖନ୍ତୁ',
  theCard: 'କାର୍ଡ୍ ଦେଖନ୍ତୁ',
  later: 'ଏବେ ନୁହେଁ',
  laterSaid: 'ଠିକ୍ ଅଛି, ଏହି ମାସରେ ନୁହେଁ',
  none: { title: 'ଏଯାଏଁ ଅଲଗା କିଛି ଦେଖାଯାଇନାହିଁ', note: 'ମାସ ଆଗକୁ ବଢ଼ିଲେ ଆପଣଙ୍କ ଅର୍ଡର୍, ରାଇଡ୍ ଓ ପ୍ଲାନ୍ ଦେଖୁଥିବି।' },
  now: (n) => `ଏହା ଛଡ଼ା ଆପଣଙ୍କ ବ୍ୟାଙ୍କରେ ${rupees(n)} ଅତିରିକ୍ତ ଅଛି, ଯାହା ଆଜି ହିଁ ସଞ୍ଚୟକୁ ଯାଇପାରିବ।`,
  home: (n) => `ମାସକୁ ${rupees(n)} ହାତରେ ରଖିପାରିବେ`,
  homeNote: (first, more) => (more ? `${first}, ଆଉ ${more}ଟି` : first),
  go: 'ଉପାୟ ଦେଖନ୍ତୁ',
  choose: 'ଆରମ୍ଭ କରିବାକୁ ଗୋଟିଏ ବାଛନ୍ତୁ',
  start: { title: 'ଜମାଇବା ଆରମ୍ଭ କେଉଁଥିରୁ କରିବି?', note: 'ଚାଣକ୍ୟଙ୍କ ସହ କଥା ହୁଅନ୍ତୁ' },
};
