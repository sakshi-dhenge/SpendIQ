import { type askCopy as Asks, type foundCopy as Copy, type foundKinds as Kinds, type foundLines as Lines, type foundTimes as Times } from '../found.ts';
import { te } from './ends.ts';

export const foundCopy: (typeof Copy)['en-IN'] = { noticed: 'చాణక్య గమనించింది', options: 'ఆప్షన్లు', dismiss: 'ఉపయోగం లేదు', quiet: 'ఇక దీని గురించి చెప్పను', payments: 'ఈ పేమెంట్లు' };

export const askCopy: (typeof Asks)['en-IN'] = {
  where: (c) => `ఈ నెల ${c.on} డబ్బు ఎక్కడ ఖర్చయింది?`, less: (c) => `${c.on} ఖర్చు ఎలా తగ్గించాలి?`, versus: (c) => `గత నెలతో పోలిస్తే ${c.on} ఎంత ఖర్చయింది?`,
  shop: (name) => `ఈ నెల ${name} మీద ఎంత ఖర్చయింది?`, bill: 'నా కార్డ్ బిల్లు ఎప్పుడు కట్టాలి?', plans: 'ఏయే సబ్‌స్క్రిప్షన్లకి కడుతున్నాను?',
};

/** Ready to stand before "ఖర్చు": "క్యాబ్‌ల మీద". */
export const foundKinds: (typeof Kinds)['en-IN'] = { food_app: 'ఫుడ్ డెలివరీ మీద', eating_out: 'బయట తినడం మీద', quick: 'కిరాణా డెలివరీ మీద', grocery: 'కిరాణా షాపుల్లో', cab: 'క్యాబ్‌ల మీద', travel: 'ట్రావెల్ మీద', fuel: 'పెట్రోల్ మీద', online: 'ఆన్‌లైన్ షాపింగ్ మీద', store: 'షాపుల్లో కొన్నవాటి మీద', fun: 'సినిమాలు, సరదాల మీద' };
export const foundTimes: (typeof Times)['en-IN'] = { morning: 'ఉదయం', afternoon: 'మధ్యాహ్నం', evening: 'సాయంత్రం', night: 'రాత్రి', weekends: 'శని, ఆదివారాల్లో', weekdays: 'సోమవారం నుంచి శుక్రవారం మధ్య' };

type Said = Parameters<(typeof Lines)['en-IN']['win']>[0];
const by = (f: Said) => (f.today ? 'ఈ నెల ఇప్పటిదాకా' : `${te(f.m, 'లో')} ${f.through}వ తేదీ దాకా`);

export const foundLines: (typeof Lines)['en-IN'] = {
  on: (x) => `${x} మీద`,
  shift: (f) => (f.toDoor && f.perPayment
    ? { title: 'కిరాణా ఇప్పుడు ఎక్కువసార్లు ఇంటికే వస్తోంది', note: `${by(f)} ${f.count} సార్లు, గత నెల అప్పటికి ${f.lastCount} సార్లు. షాపులో సగటు బిల్లు ${f.was} నుంచి ${te(f.other, 'కి')} తగ్గింది.` }
    : f.perPayment
      ? { title: `${f.a} ఎక్కువసార్లు, ${f.b} చిన్న మొత్తాలు`, note: `${by(f)} ${f.count} పేమెంట్లు, గత నెల ఇదే తేదీకి ${f.lastCount}. ${f.b} సగటు పేమెంట్ ${f.was} నుంచి ${te(f.other, 'కి')} తగ్గింది.` }
      : { title: `${f.a} ఎక్కువ, ${f.b} తక్కువ`, note: `${f.through}వ తేదీ దాకా చూస్తే, గత నెల కంటే ${f.a} ఖర్చు ${f.last} నుంచి ${te(f.total, 'కి')} పెరిగింది. ${f.b} ${f.was} నుంచి ${te(f.other, 'కి')} తగ్గింది.` }),
  creep: (f) => ({ title: `${f.a} ఒక్కో పేమెంట్‌కి ${f.more} ఎక్కువ`, note: `${by(f)} ${f.count} పేమెంట్ల సగటు ${f.average}. గత నెల ఇదే తేదీకి ${f.before}.` }),
  more_for_less: (f) => ({ title: `${f.a} ఎక్కువసార్లు, కానీ తక్కువ ఖర్చు`, note: `${by(f)} ${f.count} పేమెంట్లకి ${f.total}. గత నెల ఇదే తేదీకి ${f.lastCount} పేమెంట్లకి ${f.last}.` }),
  win: (f) => ({ title: `${f.a} ఖర్చు తగ్గుతూ వస్తోంది`, note: `ప్రతి నెల మొదటి ${f.through} రోజుల్లో: ${te(f.old, 'లో')} ${f.earlier}, ${te(f.prev, 'లో')} ${f.last}, ${te(f.m, 'లో')} ${f.total}.` }),
  cluster: (f) => ({ title: `${f.a} ఎక్కువ ఖర్చు ${f.time}`, note: `${by(f)} ${f.all ? `అయిన ${f.total} మొత్తం` : `అయిన ${f.total}లో ${f.part}`} ${{ morning: 'ఉదయం 5 నుంచి మధ్యాహ్నం 12 మధ్య', afternoon: 'మధ్యాహ్నం 12 నుంచి సాయంత్రం 5 మధ్య', evening: 'సాయంత్రం 5 నుంచి రాత్రి 9 మధ్య', night: 'రాత్రి 9 నుంచి ఉదయం 5 మధ్య', weekdays: 'సోమవారం నుంచి శుక్రవారం మధ్య', weekends: 'శని, ఆదివారాల్లో' }[f.when as 'night']} వెళ్లింది.` }),
};
