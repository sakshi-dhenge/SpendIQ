import { onDate } from '../../core/format.ts';
import type { jobsCopy as Copy } from '../jobs.ts';
import { days, te } from './ends.ts';
import { budgetWords } from './words.ts';

export const jobsCopy: (typeof Copy)['en-IN'] = {
  cards: {
    listed: (d) => (d ? `మీ లిస్ట్‌లో ${days(d)}గా ఉంది` : 'ఈరోజు నుంచి మీ లిస్ట్‌లో ఉంది'), listedSample: (d) => `మీ లిస్ట్‌లో ${days(d)}గా ఉంది, శాంపిల్ ధర`,
    was: (n, was, sample) => [n, was && `ముందు ${was}`, sample && 'శాంపిల్ ధర'].filter(Boolean).join(', '),
    fits: (x, _many, sure) => `${x} ఇప్పుడు ${sure ? 'సరిపోతుంది' : 'సరిపోవచ్చు'}`,
    price: (n, was, plus) => `${n}${plus ? ', డెలివరీ కాకుండా' : ''}${was ? `, ముందు ${was}` : ''}.`,
    left: (n, id) => `ఈ నెల ${budgetWords[id].for} ${n} ఉంది.`,
    bought: (x) => `${x} కొన్నారా?`, boughtNote: 'కొని ఉంటే, ధర చూడటం ఆపేస్తాను.',
    notYet: 'ఇంకా లేదు', notAnyMore: 'ఇక వద్దు', yes: 'అవును, కొన్నాను', open: (shop) => `${shop} తెరవండి`, see: 'నా లిస్ట్ చూడండి',
  },
  page: {
    title: 'షాపింగ్ హెల్పర్',
    does: 'మీకోసం షాపులు పోల్చి, ధరలు గమనిస్తాను',
    none: 'మీ లిస్ట్‌లో ఇంకా ఏమీ లేదు',
    start: { basket: 'నేను చూడగలిగే అన్ని షాపులు, డెలివరీతో కలిపి', watch: 'రన్నింగ్ షూస్ 2,000 లోపు వస్తే చెప్పండి', watchNote: 'చూస్తూ ఉంటాను, ఒక్కసారి చెప్తాను' },
    at: (n, shop, plus, checked) => `${te(shop, 'లో')} ${n}${plus ? ', డెలివరీ కాకుండా' : ''}, ${checked}`,
    checked: (h) => (h < 1 ? 'ఇప్పుడే' : h < 24 ? `${h === 1 ? '1 గంట' : `${h} గంటల`} క్రితం` : `${Math.floor(h / 24) === 1 ? '1 రోజు' : `${Math.floor(h / 24)} రోజుల`} క్రితం`),
    unchecked: 'ధర ఇంకా దొరకలేదు',
    waits: {
      limit: (n, inclusive) => `${inclusive ? `${n} లేదా తక్కువ` : `${n} లోపు`} అయినప్పుడు చెప్తాను`,
      date: (d) => `అప్పటికీ సరిపోతే, ${onDate(d, 'te-IN')} చెప్తాను`,
      money: (id) => `ధర బాగుంది, కానీ ఈ నెల ${te(budgetWords[id].budgetOf, 'లో')} సరిపోదు`,
      nothing: 'ఈ నెల సరిపోతుంది',
      perhaps: 'డెలివరీ కలిపాక కూడా సరిపోవచ్చు',
    },
    seen: (checked) => `చూసింది ${checked}`,
    stop: 'ఆపండి', stopLabel: (x) => `${x} ధర చూడటం ఆపండి`, stopped: (x) => `ఆపేశాను: ${x}`, undo: 'అన్‌డూ',
    alone: 'మిమ్మల్ని అడగకుండా',
    rules: [
      { title: 'ధరలు చూడటం', note: 'చదువుతాను, అంతే', may: 'చేస్తాను' },
      { title: 'కార్ట్ నింపడం', note: 'షాపు తెరుస్తాను, మీరు ఎంచుకుంటారు', may: 'ఎప్పుడూ చేయను' },
      { title: 'ఆర్డర్, పేమెంట్', note: 'ఇవి ఎప్పుడూ మీరే చేస్తారు', may: 'ఎప్పుడూ చేయను' },
    ],
    sample: 'ఈ లిస్ట్, ధరలు శాంపిల్ నెల కోసం కల్పించినవి.',
  },
};
