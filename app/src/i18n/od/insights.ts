import { rupees } from '../../core/format.ts';
import { date, feeFor, words, type feeWords as Fees, type insightCopy as Copy } from '../insights.ts';

const OD = 'od-IN';

export const feeWords: (typeof Fees)['en-IN'] = {
  bounced: 'ବାଉନ୍ସ ହୋଇଥିବା ପେମେଣ୍ଟ୍ ପାଇଁ',
  late: 'ବିଳମ୍ବରେ ଦେବା ପାଇଁ',
  balance: 'କମ୍ ବାଲାନ୍ସ ପାଇଁ',
  sms: 'SMS ଆଲର୍ଟ ପାଇଁ',
  limit: 'ଲିମିଟ୍ ଟପିବା ପାଇଁ',
  foreign: 'ବିଦେଶୀ ମୁଦ୍ରାରେ ପେମେଣ୍ଟ୍ ପାଇଁ',
  interest: 'ସୁଧ ଭାବେ',
  cash: 'ନଗଦ ଉଠାଇବା ପାଇଁ',
  card: 'କାର୍ଡ୍ ରଖିବା ଚାର୍ଜ୍',
};

export const insightCopy: (typeof Copy)['en-IN'] = {
  double: (f) => ({ title: `${f.place}-ରେ ଦୁଇଥର ପେମେଣ୍ଟ୍ ହେଲା କି?`, note: `${date(f.on, OD)}, ${f.minutes} ମିନିଟ୍ ବ୍ୟବଧାନରେ ଦୁଇଥର ${rupees(f.amount)}। ଗୋଟିଏ ଭୁଲ୍ ହୋଇଥିଲେ ଫେରସ୍ତ ମାଗିପାରିବେ।`, action: 'ପେମେଣ୍ଟ୍ ଦେଖନ୍ତୁ' }),
  short: (f) => ({ title: `${date(f.by, OD)} ସୁଦ୍ଧା ଆଉ ${rupees(f.need)} ଦରକାର`, note: `ସେତେବେଳ ସୁଦ୍ଧା ${f.bank || 'ଆପଣଙ୍କ ବ୍ୟାଙ୍କ୍'}-ରୁ ${rupees(f.leaves)} କଟିବ, ଆଉ ଏବେ ଅଛି ${rupees(f.has)}।`, action: 'କ’ଣ କଟିବ ଦେଖନ୍ତୁ' }),
  part_paid: (f) => ({ title: `କାର୍ଡ୍ ବିଲର ${rupees(f.left)} ବାକି ଅଛି`, note: `${f.card}, ଶେଷ ତାରିଖ ${date(f.due, OD)}${f.late ? ' ଥିଲା' : ''}। ପରବର୍ତ୍ତୀ ବିଲ୍ ଯାଏଁ ରଖିଲେ ପ୍ରାୟ ${rupees(f.interest)} ସୁଧ ଲାଗିବ।`, action: 'କାର୍ଡ୍ ଦେଖନ୍ତୁ' }),
  fees: (f) => ({ title: `ବ୍ୟାଙ୍କ୍ ଚାର୍ଜରେ ${rupees(f.all)} ଗଲା`, note: `${f.count === 1 ? `${feeFor(f.name, OD)}, ${date(f.on, OD)}।` : `ନିକଟରେ ${f.count}ଟି ଚାର୍ଜ୍। ସବୁଠୁ ବଡ଼ ${rupees(f.most)}, ${feeFor(f.name, OD)}।`} ବ୍ୟାଙ୍କକୁ ଏହା ଫେରାଇବାକୁ କହିପାରିବେ।`, action: 'ପେମେଣ୍ଟ୍ ଦେଖନ୍ତୁ' }),
  twice: (f) => ({ title: `ଏକାଥରେ ${f.count}ଟି ${{ music: 'ମ୍ୟୁଜିକ୍', video: 'ଷ୍ଟ୍ରିମିଂ', storage: 'ଷ୍ଟୋରେଜ୍', ai: 'AI' }[f.job]} ପ୍ଲାନ୍`, note: `${f.names}: ମାସକୁ ${rupees(f.all)}। ${f.least} ବାଦ୍ ଦେଲେ ଏଥିରୁ ${rupees(f.saves)} ରହିବ।`, action: 'ନିୟମିତ ପେମେଣ୍ଟ୍ ଦେଖନ୍ତୁ' }),
  price_up: (f) => ({ title: `${f.name} ${rupees(f.more)} ବଢ଼ିଲା`, note: `ଆଗରୁ ଥିଲା ${rupees(f.was)}, ଏବେ ${rupees(f.now)}। ବର୍ଷକୁ ଏହା ${rupees(f.year)} ଅଧିକ।`, action: 'ନିୟମିତ ପେମେଣ୍ଟ୍ ଦେଖନ୍ତୁ' }),
  orders: (f) => ({ title: `ଏହି ମାସରେ ଖାଇବାର ${f.count}ଟି ଅର୍ଡର୍`, note: `ମୋଟ ${rupees(f.all)}, ପ୍ରତିଥର ପ୍ରାୟ ${rupees(f.each)}। ଆସନ୍ତା ମାସରେ ଦୁଇଟି କମାଇଲେ ପ୍ରାୟ ${rupees(f.saves)} ରହିବ।`, action: 'ଖାଇବା ଖର୍ଚ୍ଚ ଦେଖନ୍ତୁ' }),
  visits: (f) => ({ title: `${f.app} ${f.opened} ଥର ଖୋଲିଲେ, ପେମେଣ୍ଟ୍ ${f.paid ? `${f.paid} ଥର` : 'ଥରେ ବି ନୁହେଁ'}`, note: 'ଗତ 7 ଦିନରେ, ମୁଁ ଦେଖିଥିବା ପେମେଣ୍ଟରୁ।', action: 'ପେମେଣ୍ଟ୍ ଦେଖନ୍ତୁ' }),
  baskets: (f) => ({ title: `ସଉଦାର ${f.count}ଟି ଛୋଟ ଡେଲିଭରି`, note: `ଏହି ମାସରେ ପ୍ରତିଥର ପ୍ରାୟ ${rupees(f.each)}। ପ୍ରତିଥର ଅଲଗା ଫି ଲାଗିପାରେ, ଗୋଟିଏ ବଡ଼ ଅର୍ଡରରେ ଫି ଥରେ ଲାଗେ।`, action: 'ସଉଦା ଦେଖନ୍ତୁ' }),
  cabs: (f) => ({ title: `${f.count}ଟି କ୍ୟାବ୍ ରାଇଡ୍, ${rupees(f.all)}`, note: `ପ୍ରତି ରାଇଡରେ ପ୍ରାୟ ${rupees(f.each)}, ଆଉ ଆପଣଙ୍କ ମେଟ୍ରୋ ଯାତ୍ରା ପ୍ରାୟ ${rupees(f.fare)}। ଦୁଇଟି ବଦଳାଇଲେ ${rupees(f.keeps)} ରହିବ।`, action: 'ଯାତାୟାତ ଦେଖନ୍ତୁ' }),
  big_one: (f) => ({ title: `ଗୋଟିଏ ପେମେଣ୍ଟରେ ${words(OD, f).budget} ଟପିଲା`, note: `${f.place}, ${rupees(f.amount)}। ${f.without ? `ଏହା ନଥିଲେ ${rupees(f.without)} ବାକି ରହିଥାଆନ୍ତା।` : 'ଏହା ନଥିଲେ ଠିକ୍ ବଜେଟ୍ ଭିତରେ ରହିଥାଆନ୍ତେ।'}`, action: 'ବଜେଟ୍ ଦେଖନ୍ତୁ' }),
  month: (f) => ({ title: `${words(OD, f).on} ସାଧାରଣଠାରୁ ${rupees(f.by)} ${f.way === 'less' ? 'କମ୍' : 'ଅଧିକ'}`, note: `${f.spent ? `ଏଯାଏଁ ${rupees(f.spent)}` : 'ଏଯାଏଁ କିଛି ନାହିଁ'}। ଗତ ଦୁଇ ମାସରେ ଏହି ଦିନ ସୁଦ୍ଧା ପ୍ରାୟ ${rupees(f.usual)} ଥିଲା।`, action: 'ବଜେଟ୍ ଦେଖନ୍ତୁ' }),
  free: (f) => ({ title: `ଏବେ ${f.goal}-ରେ ${rupees(f.amount)} ରଖିପାରିବେ`, note: `${f.all ? 'ଆଉ ଏତିକି ହିଁ ବାକି।' : `ଏଥିରେ ${f.days} ଦିନ ଆଗରୁ ହୋଇଯିବ।`}${f.of > f.amount ? ` ଜମାଇବା ପାଇଁ ଥିବା ମୋଟ ${rupees(f.of)}-ରୁ।` : ''} ଆପଣଙ୍କ କାର୍ଡ୍, ନିୟମିତ ପେମେଣ୍ଟ୍ ଓ ବଜେଟ୍ ଆଗରୁ ଅଲଗା ରଖାଯାଇଛି।`, action: 'କିପରି ଦେଖନ୍ତୁ' }),
  ahead: (f) => ({ title: `${f.goal} ${f.days} ଦିନ ଆଗରେ ଅଛି`, note: `ପ୍ଲାନ୍ ଉପରେ ବି ଆପଣ ${rupees(f.extra)} ଜମାଇଛନ୍ତି ବା ବାଦ୍ ଦେଇଛନ୍ତି। ଏବେ ଏହା ${date(f.by, OD)} ସୁଦ୍ଧା ହୋଇପାରେ।`, action: 'ଲକ୍ଷ୍ୟ ଦେଖନ୍ତୁ' }),
  refund: (f) => ({ title: `${f.place}-ରୁ ${rupees(f.amount)} ଫେରି ଆସିଲା`, note: f.budget ? `ଏହା ଆପଣଙ୍କ ${words(OD, f).budgetOf}ରେ ଫେରି ଯୋଡ଼ି ହୋଇଛି।` : 'ଏହା ଆଉ ଖର୍ଚ୍ଚରେ ଗଣାଯାଉନାହିଁ।', action: 'ପେମେଣ୍ଟ୍ ଦେଖନ୍ତୁ' }),
};
