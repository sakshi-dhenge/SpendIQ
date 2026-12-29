import { rupees } from '../../core/format.ts';
import type { nudgeWords as Words } from '../nudges.ts';
import { listed, te } from './ends.ts';

export const nudgeWords: (typeof Words)['en-IN'] = {
  plan: (amount, what) => ({ title: `ఈరోజు ${what} ${rupees(amount)} పక్కన పెట్టారు`, body: 'దీన్ని మీ బడ్జెట్‌లో ముందే లెక్కించాను.' }),
  watch: (items, prices, sample) => ({ title: `${listed(items)}: ఈరోజు చూద్దామనుకున్నారు`, body: prices.length ? `${sample ? 'శాంపిల్ ధరలు. ' : ''}చివరిగా చూసిన ${prices.length > 1 ? 'ధరలు' : 'ధర'}: ${listed(prices)}.` : 'ఇప్పుడు చూద్దామా?' }),
  wish: (item, amount) => ({ title: `${item} ఇంకా కావాలా?`, body: `మీరు 24 గంటలు ఆగారు. స్కిప్ చేస్తే ${rupees(amount)} మీ దగ్గరే ఉంటుంది.` }),
  reached: (cat, amount) => ({ title: `${cat.name} ఖర్చు ${te(rupees(amount), 'కి')} చేరింది`, body: 'చెప్పమని అడిగారు. ఎక్కడికి వెళ్లిందో చూస్తారా?' }),
  month: (month, goal) => ({ title: `${month} అయిపోయింది`, body: `ఏమైనా మిగిలితే, ఒక్క ట్యాప్‌తో ${goal} కోసం వర్చువల్ వాలెట్‌లో వేయొచ్చు.` }),
  debit: (merchant, amount) => ({ title: `రేపు ${te(merchant, 'కి')} ${rupees(amount)} కట్ అవుతుంది`, body: 'ఇంకా వాడుతున్నారా? మీ UPI లేదా కార్డ్ యాప్‌లో ఆపడానికి టైమ్ ఉంది.' }),
  over: (cat, by, from) => ({ title: `${cat.budget} కంటే ${rupees(by)} ఎక్కువైంది`, body: `చివరిగా చూసినప్పుడు ${te(from.budgetOf, 'లో')} డబ్బు మిగిలింది. సరే అంటే మారుస్తాను.` }),
  tight: (cat, left) => ({ title: `నెలాఖరు దాకా ${cat.budget} టైట్‌గా ఉంది`, body: `చివరిగా చూసినప్పుడు ${rupees(left)} ఉంది. తర్వాతి ఖర్చుకి ముందు నన్ను అడగండి.` }),
  used: (cat) => ({ title: `ఈ నెల ${cat.budget} అయిపోయింది`, body: 'తర్వాతి ఖర్చుకి ముందు నన్ను అడగండి, ఎక్కడి నుంచి సర్దొచ్చో చూద్దాం.' }),
  channel: 'సూచనలు',
  settings: {
    title: 'సూచనలు',
    on: 'మీరు చెప్పమన్నవి, అంతకుమించి చాలా తక్కువ',
    off: 'ఆఫ్. ఏమీ పంపను.',
    blocked: 'మీ ఫోన్ వీటిని ఆపుతోంది. అనుమతించడానికి ట్యాప్ చేయండి.',
    show: 'ఒక సూచన చూపించండి',
    showNote: 'సుమారు 5 సెకన్లలో వస్తుంది',
    coming: 'వస్తోంది',
    nothing: 'ఈరోజు చెప్పదగ్గది ఏమీ లేదు, కాబట్టి ఏమీ పంపను',
    close: 'మూసేయండి',
  },
};
