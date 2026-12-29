import { longDate, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { outcomeOf, type WhatIf } from '../core/whatIf.ts';
import { mr, type CategoryWords as W } from './words.ts';
import { inEvery } from './every.ts';

/**
 * "What if I order half as much?" The phone's own sentence for it, and the words on its card. A change is said as the start
 * of a sentence, in a form that needs no ending added to a shop's name.
 */

/** What the change is about: orders, cabs, shops by name, or a budget with its "on food" form. */
export type About = { is: 'orders' } | { is: 'cabs' } | { is: 'names'; names: string[] } | { is: 'budget'; name: string; on: string };
export type How = 'half' | 'none' | { fewer: number };

const en = {
  title: 'Kept a month',
  list: (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? ''),
  lead: (a: About, how: How): string => {
    if (typeof how === 'object') { const [n, s] = how.fewer === 1 ? ['One', ''] : [how.fewer, 's']; return a.is === 'orders' ? `${n} fewer order${s}` : a.is === 'cabs' ? `${n} fewer cab${s}` : `${n} fewer payment${s} ${a.is === 'names' ? `to ${en.list(a.names)}` : a.on}`; }
    if (a.is === 'orders') return how === 'half' ? 'Ordering half as much' : 'No food delivery';
    if (a.is === 'cabs') return how === 'half' ? 'Half as many cabs' : 'No cabs';
    if (a.is === 'names') return how === 'half' ? `Half as much on ${en.list(a.names)}` : `Stopping ${en.list(a.names)}`;
    return how === 'half' ? `Spending half as much ${a.on}` : `Spending nothing ${a.on}`;
  },
  /** Under the payments that stay. */
  label: (a: About): string => (a.is === 'orders' ? 'Orders' : a.is === 'cabs' ? 'Cabs' : a.is === 'names' ? en.list(a.names) : a.name),
  keeps: (lead: string, n: string) => `${lead} would keep ${n} a month`,
  /** They put every payment back. */
  none: (name?: string, date?: string) => `With none left out, nothing changes${name ? `: ${name} stays on ${date}` : ''}.`,
  more: (n: string) => `${n} more a month`,
  goal: (name: string, sooner: string, date: string) => `, and ${name} comes ${sooner} sooner, on ${date}.`,
  /** Nothing is cut: the money is extra, so it only brings the day nearer. */
  moreGoal: (name: string, sooner: string, date: string) => ` brings ${name} ${sooner} sooner, to ${date}.`,
  same: (name: string, date: string) => `. ${name} stays on ${date}: that moves it by less than a day.`,
  short: (n: number) => `. A usual month takes ${rupees(n)} more than your pay, so it goes there first.`,
  year: (n: number) => `, ${rupees(n)} in a year.`,
  moreYear: (n: number) => ` comes to ${rupees(n)} in a year.`,
  span: (days: number) => (days >= 14 ? `${Math.round(days / 7)} weeks` : days === 1 ? 'a day' : `${days} days`),
  /** What the amount is measured against: their average, said with its amount unless all of it is kept. */
  basis: (months: number, usual?: number): string => (!months ? 'Going by this month so far.' : months === 1 ? (usual ? `Last month took ${rupees(usual)}.` : 'As much as last month took.') : `Your average of the last ${months} months${usual ? ` is ${rupees(usual)}` : ''}.`),
  card: {
    aMonth: 'kept a month', moreAMonth: 'more a month', count: (month: string, out: number, all: number) => `${month}: ${out} of ${all} left out.`, hint: 'Tap one to change it.',
    kept: 'Kept', today: 'Today', was: (date: string) => `was ${date}`, sooner: (span: string) => `${span} sooner`, sameDay: 'Same day',
    short: 'A usual month is short by', shortNote: 'What you keep goes here first.', year: 'In a year',
    payment: (n: number, out: boolean) => `${rupees(n)}, ${out ? 'left out' : 'paid'}`,
    do: (month: string) => `Do this in ${month}`, sets: (w: W, n: number, usual: number) => `${w.name} gets ${rupees(n)}: the usual ${rupees(usual)}, less what you keep`,
    set: (w: W, n: number, date: string) => `${w.name} is ${rupees(n)} from ${date}`,
  },
};
type Copy = typeof en;

const hi: Copy = {
  title: 'महीने की बचत',
  list: (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} और ${names.at(-1)}` : names[0] ?? ''),
  lead: (a, how) => {
    if (typeof how === 'object') return a.is === 'orders' ? `${how.fewer} ऑर्डर कम करने` : a.is === 'cabs' ? `${how.fewer} कैब कम लेने` : a.is === 'names' ? `${hi.list(a.names)} के ${how.fewer} पेमेंट कम करने` : `${a.on} ${how.fewer} पेमेंट कम करने`;
    if (a.is === 'orders') return how === 'half' ? 'आधे ऑर्डर करने' : 'ऑर्डर बंद करने';
    if (a.is === 'cabs') return how === 'half' ? 'आधी कैब लेने' : 'कैब बंद करने';
    if (a.is === 'names') return how === 'half' ? `${hi.list(a.names)} पर आधा खर्च करने` : `${hi.list(a.names)} बंद करने`;
    return how === 'half' ? `${a.on} आधा खर्च करने` : `${a.on} कुछ खर्च न करने`;
  },
  label: (a) => (a.is === 'orders' ? 'ऑर्डर' : a.is === 'cabs' ? 'कैब' : a.is === 'names' ? hi.list(a.names) : a.name),
  keeps: (lead, n) => `${lead} से महीने के ${n} बचेंगे`,
  none: (name, date) => `कुछ नहीं छोड़ा, तो कुछ नहीं बदलेगा${name ? `: ${name} ${date} को ही रहेगा` : ''}।`,
  more: (n) => `हर महीने ${n} और`,
  goal: (name, sooner, date) => `, और ${name} ${sooner} पहले पूरा होगा, ${date} को।`,
  moreGoal: (name, sooner, date) => ` रखने से ${name} ${sooner} पहले पूरा होगा, ${date} को।`,
  same: (name, date) => `। ${name} ${date} को ही रहेगा: फ़र्क एक दिन से कम है।`,
  short: (n) => `। आम महीने में खर्च आपकी सैलरी से ${rupees(n)} ज़्यादा है, इसलिए ये पहले वहीं जाएँगे।`,
  year: (n) => `, साल भर में ${rupees(n)}।`,
  moreYear: (n) => ` रखने से साल भर में ${rupees(n)} होंगे।`,
  span: (days) => (days >= 14 ? `${Math.round(days / 7)} हफ़्ते` : `${days} दिन`),
  basis: (months, usual) => (!months ? 'इस महीने के अब तक के हिसाब से।' : months === 1 ? (usual ? `पिछले महीने ${rupees(usual)} गए थे।` : 'पिछले महीने जितने गए थे, उतने।') : `पिछले ${months} महीनों का औसत${usual ? ` ${rupees(usual)} है` : ''}।`),
  card: {
    aMonth: 'हर महीने बचेंगे', moreAMonth: 'हर महीने और', count: (month, out, all) => `${month}: ${all} में से ${out} छोड़े।`, hint: 'किसी को छूकर बदलें।',
    kept: 'बचेंगे', today: 'आज', was: (date) => `${date} की जगह`, sooner: (span) => `${span} पहले`, sameDay: 'वही दिन',
    short: 'आम महीने में कम पड़ते हैं', shortNote: 'जो बचेगा, पहले यहाँ जाएगा।', year: 'साल भर में',
    payment: (n, out) => `${rupees(n)}, ${out ? 'छोड़ा' : 'दिया'}`,
    do: (month) => `${month} में यही करें`, sets: (w, n, usual) => `${w.budget} ${rupees(n)} होगा: आम तौर पर ${rupees(usual)}, उसमें से बचत घटाकर`,
    set: (w, n, date) => `${date} से ${w.budget} ${rupees(n)}`,
  },
};

const mrCopy: Copy = {
  title: 'महिन्याची बचत',
  list: (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} आणि ${names.at(-1)}` : names[0] ?? ''),
  lead: (a, how) => {
    if (typeof how === 'object') return a.is === 'orders' ? `${how.fewer} ऑर्डर कमी केल्यास` : a.is === 'cabs' ? `${how.fewer} कॅब कमी घेतल्यास` : a.is === 'names' ? `${mr(mrCopy.list(a.names), 'ची')} ${how.fewer} पेमेंट कमी केल्यास` : `${a.on} ${how.fewer} पेमेंट कमी केल्यास`;
    if (a.is === 'orders') return how === 'half' ? 'निम्म्या ऑर्डर केल्यास' : 'ऑर्डर बंद केल्यास';
    if (a.is === 'cabs') return how === 'half' ? 'निम्म्या कॅब घेतल्यास' : 'कॅब बंद केल्यास';
    if (a.is === 'names') return how === 'half' ? `${mr(mrCopy.list(a.names), 'वर')} निम्मा खर्च केल्यास` : `${mrCopy.list(a.names)} बंद केल्यास`;
    return how === 'half' ? `${a.on} निम्मा खर्च केल्यास` : `${a.on} काहीच खर्च न केल्यास`;
  },
  label: (a) => (a.is === 'orders' ? 'ऑर्डर' : a.is === 'cabs' ? 'कॅब' : a.is === 'names' ? mrCopy.list(a.names) : a.name),
  keeps: (lead, n) => `${lead} महिन्याला ${n} वाचतील`,
  none: (name, date) => `काहीच वगळलं नाही, त्यामुळे काहीच बदलणार नाही${name ? `: ${name} ${mr(date!, 'लाच')} राहील` : ''}.`,
  more: (n) => `दर महिन्याला ${n} जास्त`,
  goal: (name, sooner, date) => `, आणि ${name} ${sooner} आधी पूर्ण होईल, ${mr(date, 'ला')}.`,
  moreGoal: (name, sooner, date) => ` ठेवल्यास ${name} ${sooner} आधी पूर्ण होईल, ${mr(date, 'ला')}.`,
  same: (name, date) => `. ${name} ${mr(date, 'लाच')} राहील: फरक एका दिवसापेक्षा कमी आहे.`,
  short: (n) => `. नेहमीच्या महिन्यात खर्च तुमच्या पगारापेक्षा ${rupees(n)} जास्त आहे, म्हणून ते आधी तिथेच जातील.`,
  year: (n) => `, वर्षभरात ${rupees(n)}.`,
  moreYear: (n) => ` ठेवल्यास वर्षभरात ${rupees(n)} होतील.`,
  span: (days) => (days >= 14 ? `${Math.round(days / 7)} आठवडे` : `${days} दिवस`),
  basis: (months, usual) => (!months ? 'या महिन्याच्या आतापर्यंतच्या हिशोबाने.' : months === 1 ? (usual ? `मागच्या महिन्यात ${rupees(usual)} गेले.` : 'मागच्या महिन्यात गेले तेवढे.') : `मागच्या ${months} महिन्यांची सरासरी${usual ? ` ${rupees(usual)} आहे` : ''}.`),
  card: {
    aMonth: 'महिन्याला वाचतील', moreAMonth: 'दर महिन्याला जास्त', count: (month, out, all) => `${month}: ${all} पैकी ${out} वगळली.`, hint: 'एखादं टॅप करून बदला.',
    kept: 'वाचतील', today: 'आज', was: (date) => `${date} ऐवजी`, sooner: (span) => `${span} आधी`, sameDay: 'तोच दिवस',
    short: 'नेहमीच्या महिन्यात कमी पडतात', shortNote: 'जे वाचेल ते आधी इथे जाईल.', year: 'वर्षभरात',
    payment: (n, out) => `${rupees(n)}, ${out ? 'वगळलं' : 'दिलं'}`,
    do: (month) => `${month}मध्ये हेच करा`, sets: (w, n, usual) => `${w.budget} ${rupees(n)} होईल: नेहमीच्या ${rupees(usual)} मधून बचत वजा करून`,
    set: (w, n, date) => `${date} पासून ${w.budget} ${rupees(n)}`,
  },
};

export const whatIfCopy = inEvery<Copy>('whatIfCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });

const DAY = 86_400_000;
/** The whole answer in one or two sentences, with the amount kept in bold for the chat. `about` is left out when nothing is cut. */
export function whatIfSay(w: WhatIf, about: About | undefined, lang: Lang, bold = false): string {
  const say = whatIfCopy[lang];
  const o = outcomeOf(w, w.keeps);
  const n = bold ? `**${rupees(w.keeps)}**` : rupees(w.keeps);
  const how: How = 'fewer' in w.change ? { fewer: w.change.fewer } : 'keep' in w.change ? w.change.keep : 'none';
  const head = about ? say.keeps(say.lead(about, how), n) : say.more(n);
  // A day most of a year away needs its year, or it reads as this one.
  const date = (d: Date) => longDate(d, lang) + (+d - +new Date(`${w.today}T00:00:00`) > 300 * DAY ? ` ${d.getFullYear()}` : '');
  if (about && !w.keeps) return say.none(o.goal?.name, o.goal && date(o.goal.was));
  if (o.short) return head + say.short(o.short.was);
  if (!o.goal) return head + (about ? say.year : say.moreYear)(o.year);
  if (o.goal.sooner < 1) return head + say.same(o.goal.name, date(o.goal.was));
  return head + (about ? say.goal : say.moreGoal)(o.goal.name, say.span(o.goal.sooner), date(o.goal.on));
}
