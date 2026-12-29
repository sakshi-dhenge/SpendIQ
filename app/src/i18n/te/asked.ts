import { rupees } from '../../core/format.ts';
import type { askedCopy as Copy } from '../asked.ts';
import { te } from './ends.ts';

export const askedCopy: (typeof Copy)['en-IN'] = {
  goal: {
    target: (name) => `${name} గోల్ మొత్తం`, saved: (name) => `${te(name, 'కి')} ఇప్పటిదాకా సేవ్ అయింది`, when: (name) => `నాటికి ${te(name, 'కి')} మొత్తం సేవ్ అవుతుంది`, pace: (name, date) => `నెలకి వేస్తే ${name} ${date} నాటికి పూర్తవుతుంది`,
    toGo: (n) => `ఇంకా ${rupees(n)} కావాలి.`, has: (n) => `ఇప్పటిదాకా ${rupees(n)} సేవ్ అయింది.`, by: (n, date) => `నెలకి ${rupees(n)} వేస్తే ${date} నాటికి పూర్తవుతుంది.`, days: (d, n) => `అంటే ఇంకా ${d} రోజులు, నెలకి ${rupees(n)} చొప్పున.`,
  },
  keep: {
    from: (n, w) => `${w.budgetOf} నుంచి ${rupees(n)} మిగల్చొచ్చు.`, fromText: (left, till, stays, w) => (stays ? `${till} అక్కడ ${rupees(left)} ఉంది, కాబట్టి ${w.for} ఇంకా ${rupees(stays)} ఉంటుంది.` : `${till} అక్కడ మిగిలింది అంతే.`),
    few: (n) => `కొన్ని బడ్జెట్ల నుంచి కలిపి ${rupees(n)} మిగల్చొచ్చు.`, line: (name, n, left) => `${name}: ఉన్న ${rupees(left)}లో ${rupees(n)}`,
    most: (n) => `ఈ నెల మీ బడ్జెట్ల నుంచి ఎక్కువలో ఎక్కువ ${rupees(n)} మిగల్చొచ్చు.`, mostText: (short) => `మీరు అనుకున్నదాని కంటే ఇది ${rupees(short)} తక్కువ.`,
    not: (w) => `ఒక్క ${w.budgetOf} నుంచే కుదరదు.`, notText: (left, short, w) => `${w.for} ${rupees(left)} ఉంది, మీరు అనుకున్నదాని కంటే ${rupees(short)} తక్కువ.`, rest: (w, left) => `మిగతాది ${w.budgetOf} నుంచి తీసుకోవచ్చు, అక్కడ ${rupees(left)} ఉంది.`,
  },
  due: { after: (card) => `${card} బిల్లు కట్టడానికి చివరి రోజు`, text: (n, least) => `కట్టాల్సింది ${rupees(n)}.${least ? ` మినిమమ్ ${rupees(least)}.` : ''}` },
  minimum: { after: (card) => `${card} బిల్లులో ఇంకా బాకీ ఉంటుంది`, text: (least, on) => `మినిమమ్ ${rupees(least)}, చివరి తేదీ ${on}. అదొక్కటే కడితే మిగిలిన మొత్తం మీద వడ్డీ పడుతుంది. ఎంతో బ్యాంక్ మెసేజ్‌లో లేదు.` },
  paidWith: { card: (card) => `మీరు ${te(card, 'తో')} కట్టారు.`, bank: (bank) => `అది మీ ${bank} అకౌంట్ నుంచి వెళ్లింది.`, unknown: 'దేని నుంచి వెళ్లిందో బ్యాంక్ మెసేజ్‌లో లేదు.', row: (name, n, on) => `${name}, ${rupees(n)}, ${on}.`, line: (from, n) => `${from}: ${rupees(n)}` },
  topOne: (name, n, on) => `పెద్దది **${rupees(n)}**: ${name}, ${on}.`,
  thisOne: (name, n, on) => `${te(name, 'లో')} **${rupees(n)}**, ${on}.`,
  skipped: { line: (what, n) => `${what} స్కిప్ చేశారు, ${rupees(n)}`, note: (all, left) => `ఖర్చులో ఏమీ కలపలేదు. ${left ? `${left} ` : ''}ఈ నెల స్కిప్ చేసినందుకు ${all} ఖర్చు కాలేదు.` },
  back: 'మిగతావాళ్లు మీకు ఇవ్వాల్సింది',
  inYear: 'ఏడాదిలో మీకు మిగిలేది',
  sum: 'మొత్తం',
  under: (what, w) => `${what} ఇప్పుడు ${te(w.budgetOf, 'లో')} ఉంది. మార్చాలంటే “దీన్ని షాపింగ్‌లోకి మార్చండి” అనండి.`,
  noBudget: (what) => `${what} మీ బడ్జెట్లలో దేనిలోనూ లేదు, కాబట్టి వాటిలోంచి ఏమీ తగ్గదు. నెల మొత్తంలో మాత్రం లెక్కలో ఉంది. మార్చాలంటే “దీన్ని షాపింగ్‌లోకి మార్చండి” అనండి.`,
};
