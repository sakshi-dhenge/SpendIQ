import { rupees } from '../../core/format.ts';
import type { homeCopy as Copy } from '../home.ts';
import { days, listed, many } from './ends.ts';

export const homeCopy: (typeof Copy)['en-IN'] = {
  parts: { morning: 'ఉదయం', day: 'మధ్యాహ్నం', evening: 'సాయంత్రం', night: 'రాత్రి' },
  low: (w) => `${listed(w.map((x) => x.for))} కొంచెమే మిగిలింది`,
  todo: 'చేయాల్సినవి', know: 'తెలుసుకోండి',
  calm: { title: 'ఈరోజు చేయాల్సింది ఏమీ లేదు', note: 'ఏదైనా ఉంటే నేను చెప్తాను.' },
  more: (n) => `మరో ${n} చూడండి`, less: 'తక్కువ చూపించండి',
  known: {
    renews: (name) => `${name} రెన్యూ అవుతుంది`, every: { week: 'ప్రతి వారం', month: 'ప్రతి నెల', quarter: 'మూడు నెలలకోసారి', year: 'ఏడాదికోసారి' },
    goal: (saved, early) => `${early > 0 ? `${days(early)} ముందుగా` : 'సరిగ్గా వెళ్తోంది'}, ${rupees(saved)} సేవ్ అయింది`,
    goalWaits: 'ఈ నెల వీలు దొరికేదాకా ఆగొచ్చు',
    skipped: (n, d) => `${many(n, 'ఖర్చు', 'ఖర్చులు')} స్కిప్ చేసినందుకు ${days(d)} ముందుగా`,
  },
  pill: { debit: 'క్యాన్సిల్ చేద్దాం', how: 'ఎలా ఆపాలి', learn: 'యాడ్ చేయండి', reached: 'ఎంచుకోండి', move: (n) => `${rupees(n)} మార్చండి`, put: (n) => `${rupees(n)} వేయండి`, yes: 'ఒకటే' },
  guess: { title: 'మొదటి బడ్జెట్లు నా అంచనా మాత్రమే', note: 'మీరు మామూలుగా ఖర్చు చేసేంత పెట్టండి', action: 'పెట్టండి' },
  starting: (more) => `ఇది నా మొదటి అంచనా. దీన్ని ఈ బడ్జెట్లకి పంచాను. ${more ? `మరో ${rupees(more)} ఇంకా ఏ బడ్జెట్‌లోనూ లేదు. ` : ''}మార్చడానికి ఒకదాన్ని ట్యాప్ చేయండి.`,
  leftFor: (what) => `${what} మిగిలింది`,
  budgets: 'ఈ నెల ఒక్కో బడ్జెట్‌లో ఎంత మిగిలింది',
  budgetLeft: (n) => `ఈ నెల ${rupees(n)} మిగిలింది`,
  budgetOver: (n) => `ఈ నెల ${rupees(n)} ఎక్కువ`,
  goalPlan: (saved, target) => `${rupees(target)}లో ${rupees(saved)}, లెక్కలో మాత్రమే`,
  goalDone: 'మొత్తం సేవ్ అయింది',
  hintSay: '31న ఫ్రెండ్స్‌తో డిన్నర్, 1200',
  thenShops: 'ఇప్పుడు ధరలు పోల్చండి',
  start: { title: 'ప్రతి నెల ఎంత డబ్బు వస్తుంది?', text: 'అప్పుడు నెల గడిచేకొద్దీ ఎంత మిగిలిందో చూపిస్తాను.', action: 'శాలరీ యాడ్ చేయండి' },
  first: { title: 'ఈరోజు ఎంత ఖర్చయింది?', text: '“టీ 20, ఆటో 80, లంచ్ 150” ఇలా అన్నీ ఒకేసారి చెప్పండి.', action: 'చెప్పండి', pay: 'యాడ్' },
};
