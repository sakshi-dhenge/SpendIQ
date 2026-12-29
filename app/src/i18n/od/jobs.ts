import { onDate } from '../../core/format.ts';
import type { jobsCopy as Copy } from '../jobs.ts';
import { categoryWords } from '../words.ts';

type Budget = 'groceries' | 'shopping';
const budget = (id: Budget) => categoryWords('od-IN', { id, name: id === 'groceries' ? 'Groceries' : 'Shopping' });

export const jobsCopy: (typeof Copy)['en-IN'] = {
  cards: {
    listed: (d) => (d ? `${d} ଦିନ ହେଲା ଆପଣଙ୍କ ତାଲିକାରେ` : 'ଆଜିଠୁ ଆପଣଙ୍କ ତାଲିକାରେ'),
    listedSample: (d) => `${d} ଦିନ ହେଲା ଆପଣଙ୍କ ତାଲିକାରେ, ନମୁନା ଦାମ୍`,
    was: (n, was, sample) => [n, was && `ଆଗରୁ ${was}`, sample && 'ନମୁନା ଦାମ୍'].filter(Boolean).join(', '),
    fits: (x, _many, sure) => (sure ? `${x} ଏବେ ବଜେଟରେ ହେବ` : `${x} ଏବେ ବଜେଟରେ ହୋଇପାରେ`),
    price: (n, was, plus) => `${n}${plus ? ', ଡେଲିଭରି ଅଲଗା' : ''}${was ? `, ଆଗରୁ ${was} ଥିଲା` : ''}।`,
    left: (n, id) => `ଏହି ମାସରେ ${budget(id).for} ଆପଣଙ୍କ ପାଖରେ ${n} ଅଛି।`,
    bought: (x) => `${x} କିଣିନେଲେ କି?`,
    boughtNote: 'କିଣିନେଇଥିଲେ ଦାମ୍ ଉପରେ ନଜର ରଖିବା ବନ୍ଦ କରିଦେବି।',
    notYet: 'ଏଯାଏଁ ନୁହେଁ',
    notAnyMore: 'ଆଉ ଦରକାର ନାହିଁ',
    yes: 'ହଁ, କିଣିଲି',
    open: (shop) => `${shop} ଖୋଲନ୍ତୁ`,
    see: 'ମୋ ତାଲିକା ଦେଖନ୍ତୁ',
  },
  page: {
    title: 'କିଣାକିଣି ସାହାଯ୍ୟକାରୀ',
    does: 'ଆପଣଙ୍କ ପାଇଁ ଦୋକାନ ଦାମ୍ ମିଳାଏ ଓ ଦାମ୍ ଉପରେ ନଜର ରଖେ',
    none: 'ତାଲିକାରେ ଏଯାଏଁ କିଛି ନାହିଁ',
    start: { basket: 'ଯେଉଁ ସବୁ ଦୋକାନ ଦେଖିପାରେ, ଡେଲିଭରି ସହ', watch: 'ରନିଂ ଜୋତା 2,000-ରୁ କମ୍ ହେଲେ ମତେ ଜଣାଇବେ', watchNote: 'ମୁଁ ଦେଖୁଥିବି, ଆଉ ହେଲେ ଥରେ ଜଣାଇବି' },
    at: (n, shop, plus, checked) => `${shop}-ରେ ${n}${plus ? ', ଡେଲିଭରି ଅଲଗା' : ''}, ${checked}`,
    checked: (h) => (h < 1 ? 'ଏଇମାତ୍ର' : h < 24 ? `${h} ଘଣ୍ଟା ଆଗରୁ` : `${Math.floor(h / 24)} ଦିନ ଆଗରୁ`),
    unchecked: 'ଏଯାଏଁ କୌଣସି ଦାମ୍ ମିଳିନାହିଁ',
    waits: {
      limit: (n, inclusive) => (inclusive ? `${n} ବା ତା’ଠାରୁ କମ୍ ହେଲେ ଜଣାଇବି` : `${n}-ରୁ କମ୍ ହେଲେ ଜଣାଇବି`),
      date: (d) => `ସେତେବେଳେ ବି ବଜେଟରେ ହେଲେ ${onDate(d, 'od-IN')} ଜଣାଇବି`,
      money: (id) => `ଦାମ୍ ଠିକ୍ ଅଛି, କିନ୍ତୁ ଏହି ମାସର ${budget(id).budgetOf}ରେ ଜାଗା ହେଉନାହିଁ`,
      nothing: 'ଏହି ମାସରେ ହୋଇଯିବ',
      perhaps: 'ଡେଲିଭରି ଯୋଡ଼ିବା ପରେ ବି ହୋଇପାରେ',
    },
    seen: (checked) => `ଦେଖାଯାଇଛି ${checked}`,
    stop: 'ରୋକନ୍ତୁ',
    stopLabel: (x) => `${x}-ରେ ନଜର ରଖିବା ବନ୍ଦ କରନ୍ତୁ`,
    stopped: (x) => `ବନ୍ଦ କରାଗଲା: ${x}`,
    undo: 'ଫେରାଇ ଆଣନ୍ତୁ',
    alone: 'ଆପଣଙ୍କୁ ନ ପଚାରି',
    rules: [
      { title: 'ଦାମ୍ ଦେଖିବା', note: 'ମୁଁ କେବଳ ଦାମ୍ ପଢ଼େ', may: 'ହଁ' },
      { title: 'କାର୍ଟ ଭରିବା', note: 'ମୁଁ ଦୋକାନ ଖୋଲେ, ଆପଣ ବାଛିବେ', may: 'କେବେ ନୁହେଁ' },
      { title: 'ଅର୍ଡର୍ ବା ପେମେଣ୍ଟ୍', note: 'ଏହା ସବୁବେଳେ ଆପଣ ହିଁ କରନ୍ତି', may: 'କେବେ ନୁହେଁ' },
    ],
    sample: 'ଏହି ତାଲିକା ଓ ଦାମ୍ ନମୁନା ମାସ ପାଇଁ ତିଆରି।',
  },
};
