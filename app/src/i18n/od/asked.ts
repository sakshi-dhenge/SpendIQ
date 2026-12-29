import { rupees } from '../../core/format.ts';
import type { askedCopy as Copy } from '../asked.ts';

export const askedCopy: (typeof Copy)['en-IN'] = {
  goal: {
    target: (name) => `${name}-ର ପୂରା ଲକ୍ଷ୍ୟ`,
    saved: (name) => `${name} ପାଇଁ ଏଯାଏଁ ଜମା`,
    when: (name) => `${name} ପାଇଁ ପୂରା ଟଙ୍କା ଜମା ହେବ`,
    pace: (name, date) => `ମାସକୁ ଜମାଇଲେ ${date} ସୁଦ୍ଧା ${name} ହୋଇଯିବ`,
    toGo: (n) => `ଆହୁରି ${rupees(n)} ଜମାଇବାର ଅଛି।`,
    has: (n) => `ଏଯାଏଁ ${rupees(n)} ଜମା ହୋଇଛି।`,
    by: (n, date) => `ମାସକୁ ${rupees(n)} ଜମାଇଲେ ${date} ସୁଦ୍ଧା ହୋଇଯିବ।`,
    days: (days, n) => `ଅର୍ଥାତ୍ ଆଜିଠୁ ${days} ଦିନ, ମାସକୁ ${rupees(n)} ହିସାବରେ।`,
  },
  keep: {
    from: (n, w) => `${w.budgetOf}ରୁ ${rupees(n)} ରଖାଯାଇପାରିବ।`,
    fromText: (left, till, stays, w) => (stays ? `ସେଠାରେ ${till} ${rupees(left)} ବାକି ଅଛି, ତେଣୁ ${w.for} ${rupees(stays)} ରହିବ।` : `ସେଠାରେ ${till} ଏତିକି ହିଁ ବାକି ଅଛି।`),
    few: (n) => `ଏକାଧିକ ବଜେଟ୍ ମିଶାଇ ${rupees(n)} ରଖାଯାଇପାରିବ।`,
    line: (name, n, left) => `${name}: ବାକି ${rupees(left)}-ରୁ ${rupees(n)}`,
    most: (n) => `ଏହି ମାସରେ ବଜେଟରୁ ସର୍ବାଧିକ ${rupees(n)} ରଖାଯାଇପାରିବ।`,
    mostText: (short) => `ଆପଣ ଯେତିକି ରଖିବାକୁ ଚାହାନ୍ତି ତାଠାରୁ ${rupees(short)} କମ୍।`,
    not: (w) => `କେବଳ ${w.budgetOf}ରୁ ହେବ ନାହିଁ।`,
    notText: (left, short, w) => `${w.for} ${rupees(left)} ବାକି ଅଛି, ଯେତିକି ଚାହାନ୍ତି ତାଠାରୁ ${rupees(short)} କମ୍।`,
    rest: (w, left) => `ବାକି ଟଙ୍କା ${w.budgetOf}ରୁ ଆସିପାରିବ, ଯେଉଁଠି ${rupees(left)} ବାକି ଅଛି।`,
  },
  due: {
    after: (card) => `${card} ବିଲ୍ ଭରିବାର ଶେଷ ଦିନ`,
    text: (n, least) => `${rupees(n)} ଦେବାର ଅଛି।${least ? ` ମିନିମମ୍ ${rupees(least)}।` : ''}`,
  },
  minimum: {
    after: (card) => `ଆପଣଙ୍କ ${card} ବିଲରେ ତା’ପରେ ବି ବାକି ରହିବ`,
    text: (least, on) => `ମିନିମମ୍ ${rupees(least)}, ${on} ସୁଦ୍ଧା। କେବଳ ତାହା ଦେଲେ ବାକି ଟଙ୍କାରେ ସୁଧ ଲାଗିବ। କେତେ ସୁଧ ତାହା ବ୍ୟାଙ୍କ୍ ମେସେଜରେ ନାହିଁ।`,
  },
  paidWith: {
    card: (card) => `ଆପଣ ${card} ବ୍ୟବହାର କରିଥିଲେ।`,
    bank: (bank) => `ଏହା ଆପଣଙ୍କ ${bank} ଆକାଉଣ୍ଟରୁ ଯାଇଛି।`,
    unknown: 'କେଉଁଥିରୁ ଗଲା ତାହା ବ୍ୟାଙ୍କ୍ ମେସେଜରେ ନଥିଲା।',
    row: (name, n, on) => `${name}, ${rupees(n)}, ${on}।`,
    line: (from, n) => `${from}: ${rupees(n)}`,
  },
  topOne: (name, n, on) => `ସବୁଠୁ ବଡ଼ ଥିଲା **${rupees(n)}**: ${name}, ${on}।`,
  thisOne: (name, n, on) => `${on}, ${name}-ରେ **${rupees(n)}**।`,
  skipped: {
    line: (what, n) => `${what} ବାଦ୍ ଦେଲେ, ${rupees(n)} ଖର୍ଚ୍ଚ ହେଲା ନାହିଁ`,
    note: (all, left) => `ଖର୍ଚ୍ଚରେ କିଛି ଗଣାଯାଇନାହିଁ। ${left ? `${left} ` : ''}ଏହି ମାସରେ ବାଦ୍ ଦେଇ ${all} ଖର୍ଚ୍ଚ କଲେ ନାହିଁ।`,
  },
  back: 'ଅନ୍ୟମାନଙ୍କଠାରୁ ପାଇବେ',
  inYear: 'ବର୍ଷକରେ ହାତରେ ରହିବ',
  sum: 'ମୋଟ ହେଲା',
  under: (what, w) => `${what} ଅଛି ${w.budgetOf}ରେ। ବଦଳାଇବାକୁ ଚାହିଁଲେ କୁହନ୍ତୁ “ସପିଂକୁ ଘୁଞ୍ଚାନ୍ତୁ”।`,
  noBudget: (what) => `${what} ଆପଣଙ୍କ କୌଣସି ବଜେଟରେ ନାହିଁ, ତେଣୁ ବଜେଟରୁ କିଛି କଟିନାହିଁ। ତଥାପି ମାସର ମୋଟ ଖର୍ଚ୍ଚରେ ଧରା ଅଛି। ବଦଳାଇବାକୁ ଚାହିଁଲେ କୁହନ୍ତୁ “ସପିଂକୁ ଘୁଞ୍ଚାନ୍ତୁ”।`,
};
