import { rupees, weekdayName } from '../../core/format.ts';
import type { placesCopy as Copy } from '../places.ts';
import { everyDay, many } from './ends.ts';

const T = 'te-IN';

export const placesCopy: (typeof Copy)['en-IN'] = {
  shop: {
    offer: 'ఈ రాత్రి డెలివరీ ఫ్రీ',
    added: 'యాడ్ అయింది',
    remove: (dish) => `${dish} తీసేయండి`,
    cart: (n, total) => `${many(n, 'ఐటమ్', 'ఐటమ్స్')}, ${rupees(total)}`,
    viewCart: 'కార్ట్ చూడండి',
    order: 'మీ ఆర్డర్',
    delivery: 'డెలివరీ',
    free: 'ఫ్రీ',
    toPay: 'కట్టాల్సింది',
    pay: (n) => `${rupees(n)} పే చేయండి`,
    pretend: 'ఉత్తుత్తి పేమెంట్. నిజమైన డబ్బు కదలదు.',
    placed: 'ఆర్డర్ అయింది',
    arriving: (mins) => `${mins} నిమిషాల్లో వస్తుంది`,
    done: 'అయింది',
    bank: {
      from: 'బ్యాంక్ మెసేజ్, శాంపిల్',
      body: (n) => `UPIతో Khaanaకి ${rupees(n)} కట్టారు.`,
      added: 'SpendIQ దీన్ని మీ నెలలో చేర్చింది.',
      notAdded: 'ఇది ఉత్తుత్తి పేమెంట్, కాబట్టి మీ సొంత నెల మారలేదు.',
    },
  },
  more: {
    month: 'మీ నెల',
    how: 'నేను ఎలా పనిచేస్తాను',
    pay: { title: 'శాలరీ, పని గంటలు', note: 'మీ ఒక గంట పని విలువ ఎంత' },
    income: 'సంపాదన, పని గంటలు',
    tryOut: { title: 'ట్రై చేసి చూడండి', note: 'ఉత్తుత్తి ఫుడ్ యాప్, ఒక శాంపిల్ నోటిఫికేషన్' },
    sample: { title: 'శాంపిల్ నెల చూడండి', note: 'ఒక కల్పిత వ్యక్తి నెల, చూడటానికి' },
    putAside: 'మీ సొంత నెల పక్కన ఉంటుంది, డిలీట్ అవ్వదు',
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
