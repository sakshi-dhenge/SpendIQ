import { rupees } from '../../core/format.ts';
import type { storyCopy as Copy } from '../story.ts';

export const storyCopy: (typeof Copy)['en-IN'] = {
  row: (month) => `ଆପଣଙ୍କ ${month}, 30 ସେକେଣ୍ଡରେ`,
  rowNote: 'ଚାଣକ୍ୟ ଶୁଣାଇବେ, ଆପଣଙ୍କ ନିଜ ପେମେଣ୍ଟ୍ ସହ',
  nudge: (month) => ({ title: `ଆପଣଙ୍କ ${month}, 30 ସେକେଣ୍ଡରେ`, body: 'ଚାଣକ୍ୟ ପଢ଼ି ଶୁଣାଇବେ, ଆପଣଙ୍କ ନିଜ ପେମେଣ୍ଟ୍ ସହ।' }),
  all: (month, count, amount, soFar) => (soFar ? `${month} ମାସରେ ଏଯାଏଁ ${count}ଟି ପେମେଣ୍ଟରେ ${rupees(amount)} ଖର୍ଚ୍ଚ ହୋଇଛି।` : `${month} ମାସରେ ${count}ଟି ପେମେଣ୍ଟରେ ${rupees(amount)} ଖର୍ଚ୍ଚ ହୋଇଛି।`),
  where: (first, amount, then, most, monthly) => `${most ? '' : 'ଯାହା ଚିହ୍ନିପାରିଲି ସେଥିରୁ '}ସବୁଠୁ ଅଧିକ ${first}-ରେ ଗଲା: ${rupees(amount)}।${then.length ? ` ତାପରେ ${then.join(' ଓ ')}।` : ''}${monthly ? ` ପ୍ରତି ମାସରେ ଯାଉଥିବା ${rupees(monthly)} ଏହା ବାହାରେ।` : ''}`,
  changed: (by, more, before, sameDay) => (sameDay ? `${before} ମାସରେ ଏହି ଦିନ ଯାଏଁ ଯାହା ହୋଇଥିଲା, ତାଠାରୁ ${rupees(by)} ${more ? 'ଅଧିକ' : 'କମ୍'}।` : `${before}-ଠାରୁ ${rupees(by)} ${more ? 'ଅଧିକ' : 'କମ୍'}।`),
  reason: (name, by, more, _sameDay) => `କେବଳ ${name}-ରେ ହିଁ ${rupees(by)} ${more ? 'ଅଧିକ' : 'କମ୍'} ଗଲା।`,
  reasonGone: (name, by, month) => `ଏଥିରୁ ${rupees(by)} ଥିଲା ${name}-ର, ଯେଉଁଠି ${month ? `${month} ମାସରେ` : 'ଏଥର'} ଯାଇନାହାନ୍ତି।`,
  reasonNew: (name, by, before) => `ଏଥିରୁ ${rupees(by)} ହେଲା ${name}-ର, ଯାହା ${before} ମାସରେ ନଥିଲା।`,
  monthly: 'ପ୍ରତି ମାସ',
  short: { people: 'ଲୋକମାନେ', bills: 'ବିଲ୍', health: 'ସ୍ୱାସ୍ଥ୍ୟ', fun: 'ମନୋରଞ୍ଜନ', cash: 'ନଗଦ', local: 'ପାଖ ଦୋକାନ' },
  wentBack: (name, count, amount) => `${name}-କୁ ${count} ଥର ଗଲେ, ମୋଟ ${rupees(amount)}।`,
  next: (month, what, keeps) => `${month} ମାସ ପାଇଁ ଗୋଟିଏ କଥା: ${what}। ଏଥିରେ ମାସକୁ ${rupees(keeps)} ହାତରେ ରହିବ।`,
  nextGoal: (month, what, keeps, goal, days) => `${month} ମାସ ପାଇଁ ଗୋଟିଏ କଥା: ${what}। ଏଥିରେ ମାସକୁ ${rupees(keeps)} ହାତରେ ରହିବ, ଆଉ ${goal} ${days} ଦିନ ପାଖକୁ ଆସିବ।`,
  stop: '।',
  kept: 'ରହିବ',
  days: (till, month) => `1–${till} ${month}`,
  ask: 'ଚାଣକ୍ୟଙ୍କୁ ପଚାରନ୍ତୁ',
  plan: (month) => ({ label: `${month} ପ୍ଲାନ୍`, ask: `ମୋ ପାଇଁ ${month} ମାସର ପ୍ଲାନ୍ ବନାଇଦିଅନ୍ତୁ` }),
  question: (what) => `ଆସନ୍ତା ମାସରେ ଏହା କିପରି ଆରମ୍ଭ କରିବି: ${what}?`,
  close: 'ବନ୍ଦ କରନ୍ତୁ',
  sound: (on) => (on ? 'ଶବ୍ଦ ବନ୍ଦ କରନ୍ତୁ' : 'ଶବ୍ଦ ଚାଲୁ କରନ୍ତୁ'),
  part: (n, of) => `${of}-ରୁ ଅଂଶ ${n}`,
  hint: 'ପରବର୍ତ୍ତୀ ଅଂଶ ପାଇଁ ଡାହାଣ ପଟେ ଓ ପୂର୍ବ ଅଂଶ ପାଇଁ ବାମ ପଟେ ଟାପ୍ କରନ୍ତୁ। ଅଟକାଇବାକୁ ଚିପି ଧରନ୍ତୁ।',
};
