import type { widgetCopy as Copy } from '../widget.ts';
import { days, te } from './ends.ts';

export const widgetCopy: (typeof Copy)['en-IN'] = {
  start: 'మొదలుపెట్టడానికి ట్యాప్ చేయండి', ask: 'SpendIQని అడగండి',
  pin: { title: 'హోమ్ స్క్రీన్‌కి యాడ్ చేయండి', note: 'SpendIQ తెరవకుండానే ఎంత మిగిలిందో చూడండి.' },
  over: 'ఈ నెల ఎక్కువ',
  plan: (item) => `ఈరోజు ${te(item, 'కి')}`, counted: 'ముందే బడ్జెట్‌లో ఉంది',
  kept: (n) => `${n} ఖర్చు కాలేదు`, saved: 'ఖర్చు కాలేదు', stays: 'ఇంకా మీ బడ్జెట్‌లోనే ఉంది',
  sooner: (goal, n) => (n ? `${goal} ${days(n)} ముందుగా` : `${goal} ఇంకాస్త దగ్గరైంది`),
};
