import { rupees } from '../../core/format.ts';
import type { whatIfCopy as Copy } from '../whatIf.ts';

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ଓ ${names.at(-1)}` : names[0] ?? '');

export const whatIfCopy: (typeof Copy)['en-IN'] = {
  title: 'ମାସକୁ ହାତରେ ରହିବ',
  list,
  lead: (a, how) => {
    if (typeof how === 'object') return a.is === 'orders' ? `${how.fewer}ଟି ଅର୍ଡର୍ କମାଇଲେ` : a.is === 'cabs' ? `${how.fewer}ଟି କ୍ୟାବ୍ କମାଇଲେ` : a.is === 'names' ? `${list(a.names)}-ରେ ${how.fewer}ଟି ପେମେଣ୍ଟ୍ କମାଇଲେ` : `${a.on} ${how.fewer}ଟି ପେମେଣ୍ଟ୍ କମାଇଲେ`;
    if (a.is === 'orders') return how === 'half' ? 'ଅର୍ଡର୍ ଅଧା କଲେ' : 'ଫୁଡ୍ ଡେଲିଭରି ବନ୍ଦ କଲେ';
    if (a.is === 'cabs') return how === 'half' ? 'ଅଧା ଥର କ୍ୟାବ୍ ନେଲେ' : 'କ୍ୟାବ୍ ନ ନେଲେ';
    if (a.is === 'names') return how === 'half' ? `${list(a.names)}-ରେ ଅଧା ଖର୍ଚ୍ଚ କଲେ` : `${list(a.names)} ବନ୍ଦ କଲେ`;
    return how === 'half' ? `${a.on} ଅଧା ଖର୍ଚ୍ଚ କଲେ` : `${a.on} କିଛି ଖର୍ଚ୍ଚ ନ କଲେ`;
  },
  label: (a) => (a.is === 'orders' ? 'ଅର୍ଡର୍' : a.is === 'cabs' ? 'କ୍ୟାବ୍' : a.is === 'names' ? list(a.names) : a.name),
  keeps: (lead, n) => `${lead} ମାସକୁ ${n} ହାତରେ ରହିବ`,
  none: (name, date) => `କିଛି ବାଦ୍ ନ ଦେଲେ କିଛି ବଦଳିବ ନାହିଁ${name ? `: ${name} ${date}-ରେ ହିଁ ରହିବ` : ''}।`,
  more: (n) => `ମାସକୁ ଆଉ ${n}`,
  goal: (name, sooner, date) => `, ଆଉ ${name} ${sooner} ଆଗରୁ ହୋଇଯିବ, ${date}।`,
  moreGoal: (name, sooner, date) => ` ରଖିଲେ ${name} ${sooner} ଆଗରୁ ହୋଇଯିବ, ${date}।`,
  same: (name, date) => `। ${name} ${date}-ରେ ହିଁ ରହିବ: ଫରକ ଗୋଟିଏ ଦିନରୁ କମ୍।`,
  short: (n) => `। ସାଧାରଣ ମାସରେ ଖର୍ଚ୍ଚ ଆପଣଙ୍କ ଆୟଠାରୁ ${rupees(n)} ଅଧିକ ହୁଏ, ତେଣୁ ଏହା ଆଗ ସେଠାକୁ ଯିବ।`,
  year: (n) => `, ବର୍ଷକରେ ${rupees(n)}।`,
  moreYear: (n) => ` ରଖିଲେ ବର୍ଷକରେ ${rupees(n)} ହେବ।`,
  span: (days) => (days >= 14 ? `${Math.round(days / 7)} ସପ୍ତାହ` : `${days} ଦିନ`),
  basis: (months, usual) => (!months ? 'ଏହି ମାସର ଏଯାଏଁ ହିସାବ ଅନୁସାରେ।' : months === 1 ? (usual ? `ଗତ ମାସରେ ${rupees(usual)} ଲାଗିଥିଲା।` : 'ଗତ ମାସରେ ଯେତିକି ଲାଗିଥିଲା ସେତିକି।') : `ଗତ ${months} ମାସର ହାରାହାରି${usual ? ` ${rupees(usual)}` : ''}।`),
  card: {
    aMonth: 'ମାସକୁ ହାତରେ ରହିବ',
    moreAMonth: 'ମାସକୁ ଆଉ',
    count: (month, out, all) => `${month}: ${all}ଟିରୁ ${out}ଟି ବାଦ୍ ଦିଆଗଲା।`,
    hint: 'ବଦଳାଇବାକୁ ଯେକୌଣସିଟିରେ ଟାପ୍ କରନ୍ତୁ।',
    kept: 'ରହିବ',
    today: 'ଆଜି',
    was: (date) => `ଆଗରୁ ଥିଲା ${date}`,
    sooner: (span) => `${span} ଆଗରୁ`,
    sameDay: 'ସେହି ଦିନ',
    short: 'ସାଧାରଣ ମାସରେ କମ୍ ପଡ଼େ',
    shortNote: 'ଯାହା ହାତରେ ରହିବ ତାହା ଆଗ ଏଠାକୁ ଯିବ।',
    year: 'ବର୍ଷକରେ',
    payment: (n, out) => `${rupees(n)}, ${out ? 'ବାଦ୍' : 'ଦିଆଯାଇଛି'}`,
    do: (month) => `${month} ମାସରେ ଏହା କରନ୍ତୁ`,
    sets: (w, n, usual) => `${w.budget} ହେବ ${rupees(n)}: ସାଧାରଣତଃ ଖର୍ଚ୍ଚ ହେଉଥିବା ${rupees(usual)}ରୁ ଯାହା ରଖିବେ ତାହା ବାଦ୍ ଦେଇ`,
    set: (w, n, date) => `${date}-ରୁ ${w.budget} ${rupees(n)}`,
  },
};
