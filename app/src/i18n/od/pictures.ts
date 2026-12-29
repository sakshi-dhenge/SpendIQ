import { rupees } from '../../core/format.ts';
import type { pictureCopy as Copy, pictureHours as Hours } from '../pictures.ts';

export const pictureHours: (typeof Hours)['en-IN'] = {
  morning: 'ସକାଳେ',
  afternoon: 'ଅପରାହ୍ନରେ',
  evening: 'ସନ୍ଧ୍ୟାରେ',
  night: 'ରାତିରେ',
  no_time: 'ସମୟ ନଥିବା ପେମେଣ୍ଟରେ',
};

const odMost = (when: string, times: boolean) => `ସବୁଠୁ ଅଧିକ ${times ? 'ପେମେଣ୍ଟ୍' : 'ଖର୍ଚ୍ଚ'} ${when}`;

export const pictureCopy: (typeof Copy)['en-IN'] = {
  below: (month, since) => (since ? `${since}-ରୁ ${month}-ଠାରୁ କମ୍` : `ପୂରା ମାସ ${month}-ଠାରୁ କମ୍`),
  above: (month, since) => (since ? `${since}-ରୁ ${month}-ଠାରୁ ଅଧିକ` : `ପୂରା ମାସ ${month}-ଠାରୁ ଅଧିକ`),
  near: (month) => `${month} ପାଖାପାଖି`,
  ahead: (n, date) => `${date} ସୁଦ୍ଧା ଆଉ ପ୍ରାୟ ${rupees(n)}`,
  about: (n) => `ପ୍ରାୟ ${rupees(n)}`,
  topDay: (_day, on, times) => odMost(on, times),
  topWeekday: (day, times) => odMost(`${day}-ରେ`, times),
  topHour: (part, times) => odMost(pictureHours[part], times),
  topMonth: (month, times) => odMost(`${month} ମାସରେ`, times),
  already: (month) => `${month} ଏବେ ହିଁ ସବୁଠୁ ଅଧିକ`,
  usual: (n) => `ସାଧାରଣତଃ ${rupees(n)}`,
  cut: 'ଜାଗା ପାଇଁ ଏହି ସ୍ତମ୍ଭ ଛୋଟ ଦେଖାଯାଇଛି',
  most: (name, half) => `${half ? 'ଅଧାରୁ ଅଧିକ' : 'ସବୁଠୁ ଅଧିକ'}: ${name}`,
  reason: (name) => `ସବୁଠୁ ବଡ଼ ଫରକ: ${name}`,
  times: (name, n) => `${name}: ${n} ଗୁଣ`,
  higher: (name) => `${name} ଅଧିକ`,
  alike: 'ପ୍ରାୟ ସମାନ',
  only: (name) => `କେବଳ ${name}`,
  leaves: (n, date) => `${date} ସୁଦ୍ଧା ${rupees(n)} କଟିବ`,
  allLeaves: (date) => `ସବୁତକ ${date} ସୁଦ୍ଧା କଟିବ`,
  left: (p) => (p ? `${p}% ବାକି ଅଛି` : 'କିଛି ବାକି ନାହିଁ'),
  free: (p) => `ଏଥିରୁ ${p}% ଜମାଇପାରିବେ`,
  saved: (p) => `${p}% ପୂରଣ`,
  goes: (from, to) => `${from}%-ରୁ ${to}%-କୁ`,
  over: (p) => `ବଜେଟଠାରୁ ${p}% ଅଧିକ`,
  plan: {
    now: 'ଏବେ',
    after: 'ତା’ପରେ',
    short: (n) => `${rupees(n)} କମ୍`,
    room: 'ବଜେଟରେ ଟଙ୍କା ଅଛି',
    all: 'ଯାହା ବାକି ଅଛି ସବୁ ଲାଗିବ',
    over: 'ବଜେଟରେ ଯେତିକି ବାକି ତାଠାରୁ ଅଧିକ',
    from: (from) => `${from.budgetOf}ରୁ ନେଇହେବ`,
  },
  stays: (p) => `ଆୟର ${p}% ରହିବ`,
  overPay: 'ଆୟଠାରୁ ଅଧିକ',
};
