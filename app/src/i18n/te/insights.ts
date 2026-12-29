import { rupees } from '../../core/format.ts';
import { date, feeFor, words, type feeWords as Fees, type insightCopy as Copy } from '../insights.ts';
import { days, te } from './ends.ts';

const T = 'te-IN';

export const feeWords: (typeof Fees)['en-IN'] = { bounced: 'బౌన్స్ అయిన పేమెంట్‌కి', late: 'ఆలస్యంగా కట్టినందుకు', balance: 'బ్యాలెన్స్ తక్కువ ఉన్నందుకు', sms: 'SMS అలర్ట్‌లకి', limit: 'లిమిట్ దాటినందుకు', foreign: 'వేరే కరెన్సీలో కట్టినందుకు', interest: 'వడ్డీ', cash: 'క్యాష్ తీసినందుకు', card: 'కార్డ్ ఉన్నందుకు' };

export const insightCopy: (typeof Copy)['en-IN'] = {
  double: (f) => ({ title: `${te(f.place, 'లో')} రెండుసార్లు కట్టారా?`, note: `${date(f.on, T)}, ${f.minutes === 1 ? 'ఒక్క నిమిషం' : `${f.minutes} నిమిషాల`} తేడాలో ${rupees(f.amount)} చొప్పున రెండుసార్లు. ఒకటి పొరపాటైతే తిరిగి అడగొచ్చు.`, action: 'పేమెంట్ చూడండి' }),
  short: (f) => ({ title: `${date(f.by, T)} నాటికి ఇంకా ${rupees(f.need)} కావాలి`, note: `అప్పటికి ${f.bank || 'బ్యాంక్'} నుంచి ${rupees(f.leaves)} వెళ్తుంది, ఇప్పుడు అక్కడ ${rupees(f.has)} ఉంది.`, action: 'ఏవి కట్ అవుతాయో చూడండి' }),
  part_paid: (f) => ({ title: `కార్డ్ బిల్లులో ఇంకా ${rupees(f.left)} ఉంది`, note: `${f.card}, చివరి తేదీ ${date(f.due, T)}${f.late ? ' దాటింది' : ''}. తర్వాతి బిల్లు దాకా వదిలేస్తే సుమారు ${rupees(f.interest)} వడ్డీ పడుతుంది.`, action: 'కార్డ్ చూడండి' }),
  fees: (f) => ({ title: `బ్యాంక్ ఛార్జీలకి ${rupees(f.all)} పోయింది`, note: `${f.count === 1 ? `${feeFor(f.name, T)}, ${date(f.on, T)}.` : `ఇటీవల ${f.count} ఛార్జీలు. పెద్దది ${rupees(f.most)}, ${feeFor(f.name, T)}.`} తిరిగి ఇవ్వమని బ్యాంక్‌ని అడగొచ్చు.`, action: 'పేమెంట్ చూడండి' }),
  twice: (f) => ({ title: `ఒకేసారి ${f.count} ${{ music: 'మ్యూజిక్', video: 'స్ట్రీమింగ్', storage: 'స్టోరేజ్', ai: 'AI' }[f.job]} ప్లాన్లు`, note: `${f.names}: నెలకి ${rupees(f.all)}. ${f.least} లేకపోతే అందులో ${rupees(f.saves)} మిగులుతుంది.`, action: 'రిపీట్ పేమెంట్లు చూడండి' }),
  price_up: (f) => ({ title: `${f.name} ${rupees(f.more)} పెరిగింది`, note: `ముందు ${rupees(f.was)}, ఇప్పుడు ${rupees(f.now)}. ఏడాదికి ${rupees(f.year)} ఎక్కువ.`, action: 'రిపీట్ పేమెంట్లు చూడండి' }),
  orders: (f) => ({ title: `ఈ నెల ${f.count} ఫుడ్ ఆర్డర్లు`, note: `మొత్తం ${rupees(f.all)}, ఒక్కోటి సుమారు ${rupees(f.each)}. వచ్చే నెల రెండు తగ్గితే సుమారు ${rupees(f.saves)} మిగులుతుంది.`, action: 'ఫుడ్ చూడండి' }),
  visits: (f) => ({ title: `${f.app} ${f.opened} సార్లు తెరిచారు, ${f.paid ? `కట్టింది ${f.paid} సార్లు` : 'ఏమీ కట్టలేదు'}`, note: 'గత 7 రోజుల్లో, నాకు కనిపించే పేమెంట్లని బట్టి.', action: 'పేమెంట్లు చూడండి' }),
  baskets: (f) => ({ title: `${f.count} చిన్న కిరాణా డెలివరీలు`, note: `ఈ నెల ఒక్కోటి సుమారు ${rupees(f.each)}. ప్రతిదానికీ విడిగా ఛార్జీలు ఉండొచ్చు, ఒకే పెద్ద ఆర్డర్‌కి ఒక్కసారే.`, action: 'కిరాణా చూడండి' }),
  cabs: (f) => ({ title: `${f.count} క్యాబ్ రైడ్లు, ${rupees(f.all)}`, note: `ఒక రైడ్ సుమారు ${rupees(f.each)}, మీ మెట్రో ట్రిప్ సుమారు ${rupees(f.fare)}. రెండుసార్లు మెట్రోలో వెళ్తే ${rupees(f.keeps)} మిగులుతుంది.`, action: 'ట్రావెల్ చూడండి' }),
  big_one: (f) => ({ title: `ఒక్క పేమెంట్‌తో ${words(T, f).budget} దాటింది`, note: `${f.place}, ${rupees(f.amount)}. ${f.without ? `అది లేకపోతే ఇంకా ${rupees(f.without)} మిగిలేది.` : 'అది లేకపోతే సరిగ్గా బడ్జెట్‌లో ఉండేది.'}`, action: 'బడ్జెట్ చూడండి' }),
  month: (f) => ({ title: `${words(T, f).on} మామూలు కంటే ${rupees(f.by)} ${f.way === 'less' ? 'తక్కువ' : 'ఎక్కువ'}`, note: `ఇప్పటిదాకా ${f.spent ? rupees(f.spent) : 'ఏమీ లేదు'}. గత రెండు నెలల్లో ఇదే రోజుకి సుమారు ${rupees(f.usual)} అయింది.`, action: 'బడ్జెట్ చూడండి' }),
  free: (f) => ({ title: `${te(f.goal, 'కి')} ఇప్పుడు ${rupees(f.amount)} వేయొచ్చు`, note: `${f.all ? 'దానికి ఇక అంతే కావాలి' : `దాంతో అది ${days(f.days)} ముందుగా పూర్తవుతుంది`}${f.of > f.amount ? `. సేవ్ చేయొచ్చని లెక్కించిన ${rupees(f.of)}లో ఇది ఒక భాగం` : ''}. కార్డ్ బిల్లు, రెన్యువల్స్, బడ్జెట్ల డబ్బు ముందే పక్కన ఉంది.`, action: 'ఎలాగో చూడండి' }),
  ahead: (f) => ({ title: `${f.goal} ${days(f.days)} ముందుంది`, note: `ప్లాన్ కంటే అదనంగా స్కిప్ చేసిందీ, వేసిందీ కలిపి ${rupees(f.extra)}. ఇప్పుడు ${date(f.by, T)} నాటికి పూర్తవ్వొచ్చు.`, action: 'గోల్ చూడండి' }),
  refund: (f) => ({ title: `${f.place} నుంచి ${rupees(f.amount)} తిరిగి వచ్చింది`, note: f.budget ? `అది మళ్లీ మీ ${te(words(T, f).budgetOf, 'లో')} చేరింది.` : 'దాన్ని ఇక ఖర్చుగా లెక్కించను.', action: 'పేమెంట్ చూడండి' }),
};
