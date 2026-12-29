import { rupees } from '../../core/format.ts';
import type { plainFactCopy as Copy } from '../plainFacts.ts';

export const plainFactCopy: (typeof Copy)['en-IN'] = {
  rent: {
    after: 'ପ୍ରତି ମାସରେ ଯାଏ, ବୋଧହୁଏ ଆପଣଙ୍କ ଭଡ଼ା',
    next: (date) => `ପରବର୍ତ୍ତୀ ପ୍ରାୟ ${date}-ରେ।`,
    share: (percent) => `ଏହା ଆପଣଙ୍କ ଆୟର ${percent}%।`,
    none: 'ଭଡ଼ାର କୌଣସି ପେମେଣ୍ଟ୍ ଏଯାଏଁ ଦେଖିନାହିଁ।',
    noneText: 'ଦୁଇଥର ଦେବା ପରେ ଏଠାରେ ଦେଖାଯିବ।',
  },
  pay: {
    after: 'ଆପଣଙ୍କ ମାସିକ ଆୟ',
    leaves: (n) => `ସାଧାରଣ ମାସରେ ଏଥିରୁ ${rupees(n)} ରହେ।`,
    short: (n) => `ସାଧାରଣ ମାସରେ ଏହାଠାରୁ ${rupees(n)} ଅଧିକ ଲାଗେ।`,
    none: 'ଆପଣଙ୍କ ଆୟ ଏଯାଏଁ ଜାଣିନାହିଁ।',
    noneText: '“ଆପଣଙ୍କ ବିଷୟରେ ଯାହା ଜାଣିଛି” ପୃଷ୍ଠାରେ ଯୋଡ଼ିଲେ ମୁଁ ଆପଣଙ୍କ ମାସର ପ୍ଲାନ୍ କରିପାରିବି।',
  },
  lasts: {
    yes: 'ହଁ, ଦରମା ଆସିବା ଯାଏଁ ଚାଲିଯିବ।',
    yesMonth: 'ହଁ, ମାସଟି ଚାଲିଯିବ।',
    no: (n) => `ପୂରା ହେବ ନାହିଁ: ${rupees(n)} କମ୍ ପଡ଼ୁଛି।`,
    due: (n, date) => `${date} ଆଗରୁ ${rupees(n)}-ର ବିଲ୍ ଓ ନିୟମିତ ପେମେଣ୍ଟ୍ କଟିବ।`,
    nothing: (date) => `${date} ଆଗରୁ କୌଣସି ବିଲ୍ ନାହିଁ।`,
    stays: (n) => `ଯେଉଁ ଟଙ୍କାର କାମ ଠିକ୍ ହୋଇଛି, ତାହା ପରେ ${rupees(n)} ଜମାଇପାରିବେ।`,
    extra: (n) => `କାର୍ଡ୍, ନିୟମିତ ପେମେଣ୍ଟ୍ ଓ ବଜେଟ୍ ପରେ ${rupees(n)} ଜମାଇପାରିବେ।`,
    cut: 'ବଜେଟଠାରୁ କମ୍ ଖର୍ଚ୍ଚ କରନ୍ତୁ, ଆଉ ଆଗ ବିଲ୍ ଭରନ୍ତୁ।',
  },
  over: {
    none: 'ଆପଣଙ୍କ କୌଣସି ବଜେଟ୍ ସୀମା ଟପିନାହିଁ।',
    after: 'ଏହି ମାସରେ ବଜେଟଠାରୁ ଅଧିକ',
    left: (name, n) => `${name}: ${rupees(n)} ବାକି`,
    by: (name, n) => `${name}: ${rupees(n)} ଅଧିକ`,
  },
  onCard: {
    after: 'ଏହି ମାସରେ ଆପଣଙ୍କ ଖର୍ଚ୍ଚର ଏତିକି କାର୍ଡରେ ଗଲା',
    none: 'ଏହି ମାସରେ କାର୍ଡରେ କିଛି ଖର୍ଚ୍ଚ ହୋଇନାହିଁ।',
    made: (n, rows) => `${n}ଟି ପେମେଣ୍ଟ୍: ${rows}।`,
  },
  newEmi: {
    after: 'ପ୍ରତି ମାସରେ EMI-ରେ ଯିବ',
    aYear: (n) => `ବର୍ଷେ ପାଇଁ ମାସକୁ, ସୁଧ ବିନା ମୋଟ ${rupees(n)}`,
    others: (n) => `ଅନ୍ୟ EMI-ରେ ମାସକୁ ${rupees(n)} ଆଗରୁ ଯାଉଛି।`,
    already: (n) => `ଏଥିରୁ ${rupees(n)} ଆଗରୁ ଯାଉଛି।`,
    fits: (left) => `ଏହା ପରେ ବି ସାଧାରଣ ମାସରେ ${rupees(left)} ହାତରେ ରହିବ।`,
    short: (n) => `ସାଧାରଣ ମାସରେ ଯେତିକି ହାତରେ ରହେ, ଏହା ତାଠାରୁ ${rupees(n)} ଅଧିକ।`,
  },
  aDay: {
    after: 'ଏହି ମାସରେ ଦିନକୁ ହାରାହାରି',
    before: 'ଗତ ମାସରେ ଦିନକୁ ହାରାହାରି',
    from: (spent, days, n) => `${days} ଦିନରେ ${rupees(spent)}, ${n}ଟି ପେମେଣ୍ଟରେ। ପ୍ରତିଦିନ ଖର୍ଚ୍ଚ ବଦଳେ। ପୂରା ମାସ ଦେଖିଲେ ଭଲ ବୁଝିହୁଏ।`,
  },
  cushion: {
    range: (low, high) => `${rupees(low)}-ରୁ ${rupees(high)}`,
    after: 'ଆପଣଙ୍କ ପାଇଁ ଭଲ ଇମର୍ଜେନ୍ସି ଫଣ୍ଡ୍',
    from: (month) => `ଏହା ଆପଣଙ୍କ ତିନିରୁ ଛଅ ମାସର ସାଧାରଣ ଖର୍ଚ୍ଚ ସହ ସମାନ, ବିଲ୍ ଓ EMI ଧରି ମାସକୁ ପ୍ରାୟ ${rupees(month)}। ବ୍ୟାଙ୍କ୍ ବା FD-ରେ ରଖନ୍ତୁ, ଯେପରି ଦରକାର ବେଳେ ଉଠାଇପାରିବେ।`,
  },
  arrived: {
    title: 'ଆପଣଙ୍କ ଦରମା କେବେ ଆସେ ମୁଁ ହିସାବ ରଖେ ନାହିଁ।',
    text: (n) => `ମୋ ଜାଣିବାରେ ଏହା ମାସକୁ ${rupees(n)}।`,
  },
  due: {
    after: (date) => `${date} ସୁଦ୍ଧା ଦେବାର ଅଛି`,
    none: (date) => `${date} ସୁଦ୍ଧା କୌଣସି ନିୟମିତ ବିଲ୍ ନାହିଁ।`,
    card: 'କାର୍ଡ୍ ବିଲ୍',
    cardNext: (n, date) => `କାର୍ଡ୍ ବିଲ୍ ${rupees(n)}, ଦେବାର ଅଛି ${date}।`,
  },
  remindCard: (date) => `${date} ସୁଦ୍ଧା କାର୍ଡ୍ ବିଲ୍ ଦିଅନ୍ତୁ`,
  remindBill: (name, date) => `${name}, ଦେବାର ଅଛି ${date}`,
  topBill: {
    card: 'କାର୍ଡ୍ ବିଲ୍',
    after: (name) => `${name} ପାଇଁ, ଆଗାମୀ ସବୁଠୁ ବଡ଼ ବିଲ୍`,
    on: (date) => `ଦେବାର ଅଛି ${date}।`,
    then: (name, n) => `ତାପରେ ଆସୁଛି ${name}, ${rupees(n)}।`,
  },
  year: 'ବର୍ଷକର ସବସ୍କ୍ରିପସନ୍',
  charged: {
    after: (n) => `ଏହି ମାସରେ କଟିଛି, ${n}ଟି ସବସ୍କ୍ରିପସନ୍`,
    none: 'ଏହି ମାସରେ କୌଣସି ସବସ୍କ୍ରିପସନ୍ କଟିନାହିଁ।',
    line: (name, n, date) => `${name}, ${rupees(n)}, ${date}`,
    next: (name, n, date) => `ଆଉ କଟିବ: ${name}, ${rupees(n)}, ପ୍ରାୟ ${date}।`,
  },
  nextOne: {
    after: (name) => `ପ୍ରତିଥର ${name}-କୁ ଯାଏ`,
    next: (date) => `ପରବର୍ତ୍ତୀ ପ୍ରାୟ ${date}-ରେ।`,
    all: (n) => `${n}ଟି ନିୟମିତ ପେମେଣ୍ଟରେ`,
    line: (name, n, date) => `${name}, ${rupees(n)}, ପରବର୍ତ୍ତୀ ପ୍ରାୟ ${date}`,
  },
  ifLimit: {
    left: (w) => `${w.for} ବାକି ରହିଥାଆନ୍ତା`,
    over: (w) => `ଅଧିକ: ${w.on} ଆଗରୁ ଏହା ଟପିସାରିଛି`,
    spent: (n) => `ଏଯାଏଁ ${rupees(n)} ଖର୍ଚ୍ଚ ହୋଇଛି।`,
    stays: (n) => `ଆପଣ ବଦଳାଇବାକୁ ନ କହିବା ଯାଏଁ ବଜେଟ୍ ${rupees(n)} ହିଁ ରହିବ।`,
  },
  skipped: {
    after: (w) => `ଏହି ମାସରେ ${w.on} ବାଦ୍ ଦେଇ ଖର୍ଚ୍ଚ ହେଲା ନାହିଁ`,
    none: (w) => `ଏଥିରୁ କୌଣସିଟି ${w.on} ନଥିଲା।`,
    line: (item, n) => `${item}, ${n}`,
  },
};
