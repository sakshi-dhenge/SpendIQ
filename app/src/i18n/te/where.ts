import type { Kind } from '../../core/merchants.ts';
import { rupees } from '../../core/format.ts';
import type { whereCopy as Copy } from '../where.ts';
import { many, pays, te } from './ends.ts';

const ORDERS: Kind[] = ['food_app', 'quick', 'online'];

export const whereCopy: (typeof Copy)['en-IN'] = {
  title: 'డబ్బు ఎక్కడికి వెళ్లింది',
  all: 'అన్ని చోట్లూ చూడండి',
  rest: 'మిగతావన్నీ',
  none: 'ఈ నెల ఇంకా ఖర్చు లేదు',
  spentIn: (month) => `${te(month, 'లో')} ఖర్చు`,
  times: (kind, n) => (ORDERS.includes(kind) ? many(n, 'ఆర్డర్', 'ఆర్డర్లు') : kind === 'cab' ? many(n, 'రైడ్', 'రైడ్లు') : pays(n)),
  most: (name, total, times) => `షాపులు, యాప్‌లలో ఎక్కువ ఖర్చు ${name} మీదే: ${times}, ${rupees(total)}.`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'హెల్త్', fun: 'సినిమాలు, సరదాలు', bills: 'బిల్లులు', people: 'మనుషులు', cash: 'క్యాష్', local: 'ఇతర షాపులు', unsorted: 'ఇంకా తేలనివి' },
  tag: {
    food_app: 'యాప్', eating_out: 'బయట తిన్నది', quick: 'డెలివరీ', grocery: 'షాపు', online: 'ఆన్‌లైన్', store: 'షాపు', cab: 'రైడ్', travel: 'ట్రావెల్', fuel: 'పెట్రోల్', health: '', fun: '', subscription: 'సబ్‌స్క్రిప్షన్',
    bills: 'బిల్లు', loan: 'వాయిదా', insurance: 'ప్రీమియం', invest: 'ఇన్వెస్ట్‌మెంట్', person: '', cash: '', local: '',
  },
  outside: (n) => `ఇందులో ${rupees(n)} మీ బడ్జెట్లలో లేదు.`,
  move: { to: (name) => `${name}: ఏ బడ్జెట్‌లోకి?`, none: 'బడ్జెట్ వద్దు', done: (name, to) => (to ? `${name} ఇప్పుడు ${te(to, 'లో')} ఉంది. ఇకముందూ అక్కడే ఉంటుంది.` : `${name} ఇక ఏ బడ్జెట్‌లోనూ లెక్కలోకి రాదు.`), hint: 'అది ఏంటో చెప్పడానికి ట్యాప్ చేయండి. నేను గుర్తుంచుకుంటాను.', ai: 'AI సర్దింది' },
  sheet: { other: 'ఇతర', none: 'బడ్జెట్ వద్దు', invest: 'ఇన్వెస్ట్‌మెంట్', loan: 'లోన్', insurance: 'ఇన్సూరెన్స్', once: (to) => `ఇది ఇప్పుడు ${te(to, 'లో')} ఉంది.`, earlier: (n) => `ముందువి ఇంకో ${n}`, split: 'ఇతరులతో పంచుకోండి', less: 'ఒకరిని తగ్గించండి', more: 'ఒకరిని పెంచండి' },
  apartTitle: 'విడిగా ఉంచినవి',
  apartNote: 'ఈ పేమెంట్లు ఖర్చులో కలపలేదు.',
  apart: { goal: 'గోల్‌కి కట్టింది', invest: 'ఇన్వెస్ట్‌మెంట్లు', loan: 'EMIలు, లోన్లు', insurance: 'ఇన్సూరెన్స్', subscription: 'రెగ్యులర్ పేమెంట్లు' },
  paidFor: { invest: (when) => `${when} ఇన్వెస్ట్ చేసింది`, loan: (when) => `${when} EMIలు, లోన్లకి కట్టింది`, insurance: (when) => `${when} ఇన్సూరెన్స్‌కి కట్టింది` },
  included: 'ఖర్చులో కలిపినవి',
  manage: 'రాబోయే పేమెంట్లు చూడండి',
  back: (n) => `${rupees(n)} తిరిగి వచ్చింది`,
  at: (place, when) => `${when} ${te(place, 'లో')} ఖర్చు`,
};
