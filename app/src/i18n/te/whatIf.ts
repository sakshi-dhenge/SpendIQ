import { rupees } from '../../core/format.ts';
import type { whatIfCopy as Copy } from '../whatIf.ts';
import { listed, te } from './ends.ts';

type What = (typeof Copy)['en-IN'];

export const whatIfCopy: What = {
  title: 'నెలకి మిగిలేది',
  list: (names) => listed(names),
  lead: (a, how) => {
    if (typeof how === 'object') return a.is === 'orders' ? `${how.fewer} ఆర్డర్లు తగ్గిస్తే` : a.is === 'cabs' ? `${how.fewer} క్యాబ్‌లు తగ్గిస్తే` : a.is === 'names' ? `${listed(a.names)}: ${how.fewer} పేమెంట్లు తగ్గిస్తే` : `${a.on} ${how.fewer} పేమెంట్లు తగ్గిస్తే`;
    if (a.is === 'orders') return how === 'half' ? 'సగం ఆర్డర్లే చేస్తే' : 'ఫుడ్ డెలివరీ మానేస్తే';
    if (a.is === 'cabs') return how === 'half' ? 'క్యాబ్‌లు సగానికి తగ్గిస్తే' : 'క్యాబ్‌లు మానేస్తే';
    if (a.is === 'names') return how === 'half' ? `${listed(a.names)} మీద సగమే ఖర్చు చేస్తే` : `${listed(a.names)} ఆపేస్తే`;
    return how === 'half' ? `${a.on} సగమే ఖర్చు చేస్తే` : `${a.on} అసలు ఖర్చు చేయకపోతే`;
  },
  label: (a) => (a.is === 'orders' ? 'ఆర్డర్లు' : a.is === 'cabs' ? 'క్యాబ్‌లు' : a.is === 'names' ? listed(a.names) : a.name),
  keeps: (lead, n) => `${lead} నెలకి ${n} మిగులుతుంది`,
  none: (name, date) => `ఏదీ తగ్గించకపోతే ఏమీ మారదు${name ? `: ${name} ${date} నాటికే` : ''}.`,
  more: (n) => `నెలకి ఇంకో ${n}`,
  goal: (name, sooner, date) => `, ${name} ${sooner} ముందుగా, ${date} నాటికి పూర్తవుతుంది.`,
  moreGoal: (name, sooner, date) => ` వేస్తే ${name} ${sooner} ముందుగా, ${date} నాటికి పూర్తవుతుంది.`,
  same: (name, date) => `. ${name} తేదీ ${date} అలాగే ఉంటుంది: తేడా ఒక రోజు కంటే తక్కువ.`,
  short: (n) => `. మామూలు నెలలో ఖర్చు మీ శాలరీ కంటే ${rupees(n)} ఎక్కువ, కాబట్టి ముందు అది అక్కడికే వెళ్తుంది.`,
  year: (n) => `, ఏడాదికి ${rupees(n)}.`,
  moreYear: (n) => ` అంటే ఏడాదికి ${rupees(n)}.`,
  span: (d) => (d >= 14 ? `${Math.round(d / 7)} వారాలు` : d === 1 ? 'ఒక రోజు' : `${d} రోజులు`),
  basis: (months, usual) => (!months ? 'ఈ నెల ఇప్పటిదాకా ఖర్చుని బట్టి.' : months === 1 ? (usual ? `గత నెల ${rupees(usual)} అయింది.` : 'గత నెల అయినంత.') : `గత ${months} నెలల సగటు${usual ? ` ${rupees(usual)}` : ''}.`),
  card: {
    aMonth: 'నెలకి మిగులుతుంది', moreAMonth: 'నెలకి అదనంగా', count: (month, out, all) => `${month}: ${all}లో ${out} తీసేసినవి.`, hint: 'మార్చడానికి ట్యాప్ చేయండి.',
    kept: 'మిగిలేది', today: 'ఈరోజు', was: (date) => `ముందు ${date}`, sooner: (s) => `${s} ముందుగా`, sameDay: 'అదే రోజు',
    short: 'మామూలు నెలలో తక్కువయ్యేది', shortNote: 'మిగిలేది ముందు ఇక్కడికే వెళ్తుంది.', year: 'ఏడాదిలో',
    payment: (n, out) => `${rupees(n)}, ${out ? 'తీసేసింది' : 'కట్టారు'}`,
    do: (month) => `${te(month, 'లో')} ఇలాగే చేద్దాం`, sets: (w, n, usual) => `${w.budget} ${rupees(n)}: మామూలు ${rupees(usual)}లోంచి మిగిలేది తీసేసి`,
    set: (w, n, date) => `${date} నుంచి ${w.budget} ${rupees(n)}`,
  },
};
