import { rupees } from '../../core/format.ts';
import type { waysCopy as Copy } from '../ways.ts';
import { days, listed, te } from './ends.ts';

export const waysCopy: (typeof Copy)['en-IN'] = {
  title: 'ఆదా చేసే మార్గాలు',
  keep: 'ప్రతి నెల మిగల్చొచ్చు',
  sooner: (goal, d) => `ఇలా ఒక్కో నెలకి ${goal} ${days(d)} దగ్గరవుతుంది.`,
  then: 'తర్వాత', also: 'ఇవి కూడా చూడొచ్చు',
  less: (of, n, week) => {
    const what = ({ food_app: ['ఫుడ్ ఆర్డర్', 'ఫుడ్ ఆర్డర్లు'], eating_out: ['బయట భోజనం', 'బయట భోజనాలు'], cab: ['రైడ్', 'రైడ్లు'], online: ['ఆన్‌లైన్ ఆర్డర్', 'ఆన్‌లైన్ ఆర్డర్లు'], store: ['షాపింగ్ ట్రిప్', 'షాపింగ్ ట్రిప్పులు'] } as Partial<Record<typeof of, string[]>>)[of] ?? ['ఔటింగ్', 'ఔటింగ్‌లు'];
    return `${week ? 'వారానికి' : 'నెలకి'} ${n === 1 ? `ఒక ${what[0]}` : `రెండు ${what[1]}`} తగ్గించండి`;
  },
  seen: (month, count, each) => `${te(month, 'లో')} ${count}, ఒక్కోటి సుమారు ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${te(month, 'లో')} ${count}, ${rupees(all)}. అందులో సుమారు ${rupees(fees)} ప్లాట్‌ఫామ్ ఫీజు.`,
  card: (name, places, month, missed) => ({ title: `${places.length ? te(listed(places), 'లో') : 'ఆన్‌లైన్‌లో'} ${name} వాడండి`, why: `${te(month, 'లో')} ${rupees(missed)} వేరే విధంగా కట్టారు.` }),
  cabs: (month, count, each, fare) => ({ title: 'రెండు క్యాబ్‌ల బదులు మెట్రో', why: `${te(month, 'లో')} ${count}, ఒక్కోటి సుమారు ${rupees(each)}. మెట్రో సుమారు ${rupees(fare)}.` }),
  twice: (job, names, all, least) => ({ title: `ఒక్క ${{ music: 'మ్యూజిక్', video: 'స్ట్రీమింగ్', storage: 'స్టోరేజ్', ai: 'AI' }[job]} ప్లాన్ ఉంచండి`, why: `${names}, కలిపి నెలకి ${rupees(all)}. ${least} ఆపేస్తే ఇంత మిగులుతుంది.` }),
  plan: (name, when) => ({ title: `${name} ఆపేయండి`, why: `రెన్యూ: ${when}. ఇక వాడకపోతేనే.` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} తగ్గించండి`,
  lowered: (w, limit) => `${w.budget} ఇప్పుడు నెలకి ${rupees(limit)}`,
  see: 'చూడండి', plans: 'రెండు ప్లాన్లూ చూడండి', theCard: 'కార్డ్ చూడండి',
  later: 'ఇప్పుడు కాదు', laterSaid: 'సరే, ఈ నెల వద్దు',
  none: { title: 'ఇంకా ప్రత్యేకంగా ఏదీ కనిపించలేదు', note: 'నెల గడిచేకొద్దీ మీ ఆర్డర్లు, రైడ్లు, ప్లాన్లు చూస్తుంటాను.' },
  now: (n) => `ఇది కాకుండా, మీ బ్యాంక్‌లో ${rupees(n)} అదనంగా ఉంది, దాన్ని ఈరోజే సేవింగ్స్‌లో వేయొచ్చు.`,
  home: (n) => `నెలకి ${rupees(n)} మిగల్చొచ్చు`,
  homeNote: (first, more) => (more ? `${first}, ఇంకో ${more}` : first),
  go: 'మార్గాలు చూడండి', choose: 'మొదలుపెట్టడానికి ఒకటి ఎంచుకోండి',
  start: { title: 'ఆదా చేయడం దేనితో మొదలుపెట్టాలి?', note: 'చాణక్యతో మాట్లాడి చూడండి' },
};
