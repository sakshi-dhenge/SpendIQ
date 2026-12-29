import { rupees } from '../../core/format.ts';
import type { whatIfCopy as Copy } from '../whatIf.ts';

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} আর ${names.at(-1)}` : names[0] ?? '');

export const whatIfCopy: (typeof Copy)['en-IN'] = {
  title: 'মাসে হাতে থাকবে',
  list,
  lead: (a, how) => {
    if (typeof how === 'object') return a.is === 'orders' ? `${how.fewer}টা অর্ডার কমালে` : a.is === 'cabs' ? `${how.fewer}টা ক্যাব কমালে` : a.is === 'names' ? `${list(a.names)}-এ ${how.fewer}টা পেমেন্ট কমালে` : `${a.on} ${how.fewer}টা পেমেন্ট কমালে`;
    if (a.is === 'orders') return how === 'half' ? 'অর্ডার অর্ধেক করলে' : 'ফুড ডেলিভারি বন্ধ করলে';
    if (a.is === 'cabs') return how === 'half' ? 'অর্ধেকবার ক্যাব নিলে' : 'ক্যাব না নিলে';
    if (a.is === 'names') return how === 'half' ? `${list(a.names)}-এ অর্ধেক খরচ করলে` : `${list(a.names)} বন্ধ করলে`;
    return how === 'half' ? `${a.on} অর্ধেক খরচ করলে` : `${a.on} কোনো খরচ না করলে`;
  },
  label: (a) => (a.is === 'orders' ? 'অর্ডার' : a.is === 'cabs' ? 'ক্যাব' : a.is === 'names' ? list(a.names) : a.name),
  keeps: (lead, n) => `${lead} মাসে ${n} হাতে থাকবে`,
  none: (name, date) => `কোনোটা বাদ না দিলে কিছুই বদলাবে না${name ? `: ${name} ${date}-এই থাকবে` : ''}।`,
  more: (n) => `মাসে আরও ${n}`,
  goal: (name, sooner, date) => `, আর ${name} ${sooner} আগে হয়ে যাবে, ${date}।`,
  moreGoal: (name, sooner, date) => ` রাখলে ${name} ${sooner} আগে হয়ে যাবে, ${date}।`,
  same: (name, date) => `। ${name} ${date}-এই থাকবে: তফাত এক দিনেরও কম।`,
  short: (n) => `। সাধারণ মাসে খরচ আপনার আয়ের চেয়ে ${rupees(n)} বেশি হয়, তাই এটা আগে সেখানেই যাবে।`,
  year: (n) => `, এক বছরে ${rupees(n)}।`,
  moreYear: (n) => ` রাখলে এক বছরে ${rupees(n)} হবে।`,
  span: (days) => (days >= 14 ? `${Math.round(days / 7)} সপ্তাহ` : `${days} দিন`),
  basis: (months, usual) => (!months ? 'এই মাসের এখন পর্যন্ত হিসাব ধরে।' : months === 1 ? (usual ? `গত মাসে ${rupees(usual)} লেগেছিল।` : 'গত মাসে যত লেগেছিল ততটাই।') : `গত ${months} মাসের গড়${usual ? ` ${rupees(usual)}` : ''}।`),
  card: {
    aMonth: 'মাসে হাতে থাকবে',
    moreAMonth: 'মাসে আরও',
    count: (month, out, all) => `${month}: ${all}টার মধ্যে ${out}টা বাদ দেওয়া হয়েছে।`,
    hint: 'বদলাতে যেকোনোটায় ট্যাপ করুন।',
    kept: 'থাকবে',
    today: 'আজ',
    was: (date) => `আগে ছিল ${date}`,
    sooner: (span) => `${span} আগে`,
    sameDay: 'একই দিন',
    short: 'সাধারণ মাসে ঘাটতি থাকে',
    shortNote: 'যা হাতে থাকবে তা আগে এখানেই যাবে।',
    year: 'এক বছরে',
    payment: (n, out) => `${rupees(n)}, ${out ? 'বাদ' : 'দেওয়া হয়েছে'}`,
    do: (month) => `${month} মাসে এটাই করুন`,
    sets: (w, n, usual) => `${w.budget} হবে ${rupees(n)}: সাধারণত যে ${rupees(usual)} খরচ হয়, তা থেকে যা রাখবেন সেটা বাদ দিয়ে`,
    set: (w, n, date) => `${date} থেকে ${w.budget} ${rupees(n)}`,
  },
};
