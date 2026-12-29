import { rupees, weekdayName } from '../../core/format.ts';
import type { placesCopy as Copy } from '../places.ts';
import { everyDay, many } from './ends.ts';

const T = 'te-IN';

export const placesCopy: (typeof Copy)['en-IN'] = {
  shop: {
    remove: (dish) => `ఒక ${dish} తీసేయండి`,
    cart: (n, total) => `${many(n, 'ఐటమ్', 'ఐటమ్స్')} · ${rupees(total)}`,
    viewCart: 'కార్ట్ చూడండి', order: 'మీ ఆర్డర్', bill: 'బిల్లు వివరాలు',
    items: 'ఐటమ్స్ ధర', delivery: 'డెలివరీ ఫీజు', platform: 'ప్లాట్‌ఫామ్ ఫీజు', gst: 'GST', toPay: 'కట్టాల్సింది',
    pay: (n) => `${rupees(n)} పే చేయండి`,
    pretend: 'ఇది డెమో. Swiggyతో కనెక్ట్ కాలేదు, ఏదీ ఆర్డర్ అవ్వదు.',
    placed: 'డెమో ఆర్డర్ అయింది', done: 'సరే',
    after: (left) => `దీని తర్వాత ${rupees(Math.abs(left))} ${left < 0 ? 'ఎక్కువ' : 'మిగులుతుంది'}`,
    inCart: (left, total) => `${left < 0 ? `ఇప్పుడు ఫుడ్ బడ్జెట్ కంటే ${rupees(-left)} ఎక్కువ` : `ఇప్పుడు ఫుడ్‌కి ${rupees(left)} మిగిలింది`} · కార్ట్‌లో ${rupees(total)}`,
    bank: {
      from: 'బ్యాంక్ మెసేజ్, శాంపిల్',
      body: (n) => `UPIతో Swiggyకి ${rupees(n)} కట్టారు.`,
      added: 'SpendIQ దీన్ని ఈ నెల ఖర్చుల్లో చేర్చింది.',
      notAdded: 'ఇది డెమో పేమెంట్, కాబట్టి మీ నెల లెక్కలు మారలేదు.',
    },
  },
  more: {
    month: 'మీ నెల',
    how: 'నేను ఎలా పనిచేస్తాను',
    tryOut: { title: 'ట్రై చేసి చూడండి', note: 'Swiggy డెమో, ఒక శాంపిల్ నోటిఫికేషన్' },
    sample: { title: 'శాంపిల్ నెల చూడండి', note: 'డెమో కోసం తయారు చేసిన నెల లెక్కలు' },
    putAside: 'మీ నెల లెక్కలు అలాగే ఉంటాయి',
    putAsideNote: 'అది ఈ ఫోన్‌లో ఉన్నది ఉన్నట్టే ఉంటుంది. శాంపిల్ నెలలో మీరు ఏం చేసినా అది మారదు. ఈ స్క్రీన్ నుంచే తిరిగి తెచ్చుకోవచ్చు.',
    go: 'శాంపిల్ నెల చూడండి',
    stay: 'ఇప్పుడు కాదు',
    failed: 'మీ నెలని పక్కన పెట్టలేకపోయాను, కాబట్టి ఏమీ మారలేదు.',
    visiting: 'ఇది శాంపిల్ నెల. మీ సొంత నెల ఈ ఫోన్‌లోనే, మీరు వదిలినట్టే ఉంది.',
    back: 'నా సొంత నెలకి తిరిగి',
  },
  helper: {
    promise: 'నేను ధరలు మాత్రమే చూస్తాను. ఆర్డర్, పేమెంట్ మీ చేతుల్లోనే.',
  },
  add: {
    tell: 'ఏదైనా కొనబోతున్నాను',
  },
  calendar: {
    costly: (day) => `మామూలుగా ${everyDay(weekdayName(day, T), 'ల్లో')} ఎక్కువ ఖర్చవుతుంది.`,
    whyCostly: (day) => `${everyDay(weekdayName(day, T), 'ల్లో')} నాకు ఎందుకు ఎక్కువ ఖర్చవుతోంది?`,
    costlier: 'ఎక్కువ ఖర్చు',
    aside: 'పక్కన పెట్టింది',
    charge: 'కట్ అయ్యేది',
    asideDay: (n) => `${rupees(n)} పక్కన పెట్టింది`,
    chargeDay: (n) => `సుమారు ${rupees(n)} కట్ అవ్వబోతోంది`,
  },
};
