import { rupees } from '../../core/format.ts';
import type { nudgeWords as Copy } from '../nudges.ts';
import { shoppingCopy } from './shopping.ts';

export const nudgeWords: (typeof Copy)['en-IN'] = {
  plan: (amount, what) => ({ title: `ଆଜି ${what} ${rupees(amount)} ଅଲଗା ରଖିଥିଲେ`, body: 'ଏହା ଆପଣଙ୍କ ବଜେଟରେ ଆଗରୁ ଧରା ଅଛି।' }),
  watch: (items, prices, sample) => ({ title: `ଆଜି ପାଇଁ ରଖିଥିଲେ: ${shoppingCopy.list(items)}`, body: prices.length ? `${sample ? 'ନମୁନା ଦାମ୍। ' : ''}ଶେଷ ଦେଖା ଦାମ୍: ${shoppingCopy.list(prices)}।` : 'ଏବେ ଦେଖିବା କି?' }),
  wish: (item, amount) => ({ title: `${item} ଏବେ ବି କିଣିବାକୁ ଚାହାନ୍ତି କି?`, body: `24 ଘଣ୍ଟା ଅପେକ୍ଷା କଲେ। ବାଦ୍ ଦେଲେ ${rupees(amount)} ଖର୍ଚ୍ଚ ହେବ ନାହିଁ।` }),
  reached: (cat, amount) => ({ title: `${cat.name} ${rupees(amount)} ଛୁଇଁଲା`, body: 'ଆପଣ ଜଣାଇବାକୁ କହିଥିଲେ। କେଉଁଠି ଗଲା ଦେଖିବେ?' }),
  month: (month, goal) => ({ title: `${month} ସରିଗଲା`, body: `କିଛି ବାକି ଥିଲେ ଗୋଟିଏ ଟାପରେ ${goal} ପାଇଁ ଭର୍ଚୁଆଲ୍ ୱାଲେଟରେ ରଖିପାରିବେ।` }),
  debit: (merchant, amount) => ({ title: `କାଲି ${merchant}-ର ${rupees(amount)} କଟିବ`, body: 'ଏବେ ବି ବ୍ୟବହାର କରନ୍ତି? UPI ବା କାର୍ଡ୍ ଆପ୍‌ରେ ବନ୍ଦ କରିବାକୁ ଏବେ ବି ସମୟ ଅଛି।' }),
  over: (cat, by, from) => ({ title: `${cat.budgetOf}ଠାରୁ ${rupees(by)} ଅଧିକ ଖର୍ଚ୍ଚ`, body: `ଶେଷ ଥର ଦେଖିଲା ବେଳେ ${from.budgetOf}ରେ ଟଙ୍କା ବଳିଥିଲା। ହଁ କହିଲେ ଘୁଞ୍ଚାଇଦେବି।` }),
  tight: (cat, left) => ({ title: `${cat.budget} ପ୍ରାୟ ସରିଗଲା`, body: `ଶେଷ ଥର ଦେଖିଲା ବେଳେ ${rupees(left)} ବାକି ଥିଲା। ପରବର୍ତ୍ତୀ କିଣାକିଣି ଆଗରୁ ପଚାରନ୍ତୁ।` }),
  used: (cat) => ({ title: `ଏହି ମାସରେ ${cat.budget} ସରିଯାଇଛି`, body: 'ପରବର୍ତ୍ତୀ କିଣାକିଣି ଆଗରୁ ପଚାରିଲେ କେଉଁ ବଜେଟରେ ଟଙ୍କା ଅଛି ଦେଖିବି।' }),
  channel: 'କାମର ସୂଚନା',
  settings: {
    title: 'କାମର ସୂଚନା',
    on: 'ଆପଣ ଯାହା କହିଛନ୍ତି, ଆଉ କେବେ କେବେ ଦରକାରୀ କିଛି',
    off: 'ବନ୍ଦ ଅଛି। ମୁଁ ଚୁପ୍ ରହିବି।',
    blocked: 'ଆପଣଙ୍କ ଫୋନ୍ ଏଗୁଡ଼ିକୁ ଅଟକାଇଛି। ଅନୁମତି ଦେବାକୁ ଟାପ୍ କରନ୍ତୁ।',
    show: 'ଗୋଟିଏ ସୂଚନା ଦେଖାନ୍ତୁ',
    showNote: 'ପ୍ରାୟ 5 ସେକେଣ୍ଡରେ ଆସିବ',
    coming: 'ଆସୁଛି',
    nothing: 'ଆଜି କହିବା ଭଳି କିଛି ନାହିଁ, ତେଣୁ ଚୁପ୍ ରହିବି',
    close: 'ହଟାନ୍ତୁ',
  },
};
