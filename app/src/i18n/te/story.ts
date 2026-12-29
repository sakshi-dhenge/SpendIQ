import { rupees } from '../../core/format.ts';
import type { storyCopy as Copy } from '../story.ts';
import { days, te } from './ends.ts';

export const storyCopy: (typeof Copy)['en-IN'] = {
  row: (month) => `30 సెకన్లలో మీ ${month}`,
  rowNote: 'మీ పేమెంట్లతో, చాణక్య మాటల్లో',
  nudge: (month) => ({ title: `30 సెకన్లలో మీ ${month}`, body: 'మీ పేమెంట్ల ఆధారంగా చాణక్య మీ నెల కథ చెప్తుంది.' }),
  all: (month, count, amount, soFar) => `${te(month, 'లో')} ${soFar ? 'ఇప్పటిదాకా ' : ''}${count} పేమెంట్లు, మొత్తం ${rupees(amount)}.`,
  where: (first, amount, then, most, monthly) => `${most ? 'ఎక్కువగా వెళ్లింది' : 'నాకు పేరు తెలిసినవాటిలో ఎక్కువగా వెళ్లింది'} ${first}: ${rupees(amount)}.${then.length ? ` తర్వాత ${then.join(', ')}.` : ''}${monthly ? ` ప్రతి నెల వెళ్లే ${rupees(monthly)} ఇందులో లేదు.` : ''}`,
  changed: (by, more, before, sameDay) => `${sameDay ? `${te(before, 'లో')} ఇదే రోజు` : before} కంటే ఇది ${rupees(by)} ${more ? 'ఎక్కువ' : 'తక్కువ'}.`,
  reason: (name, by, more) => `అందులో ${name} ఒక్కటే ${rupees(by)} ${more ? 'ఎక్కువ' : 'తక్కువ'}.`,
  reasonGone: (name, by, month) => `అందులో ${rupees(by)} ${name}, ${month ? te(month, 'లో') : 'ఈసారి'} అక్కడికి వెళ్లలేదు.`,
  reasonNew: (name, by, before) => `అందులో ${rupees(by)} ${name}, అది ${te(before, 'లో')} లేదు.`,
  monthly: 'ప్రతి నెల',
  short: { people: 'మనుషులు', bills: 'బిల్లులు', health: 'హెల్త్', fun: 'సరదా', cash: 'క్యాష్', local: 'దగ్గరి షాపులు' },
  wentBack: (name, count, amount) => `${te(name, 'కి')} ${count} సార్లు వెళ్లారు, మొత్తం ${rupees(amount)}.`,
  next: (month, what, keeps) => `${te(month, 'కి')} ఒక్కటి: ${what}. దాంతో నెలకి ${rupees(keeps)} మిగులుతుంది.`,
  nextGoal: (month, what, keeps, goal, d) => `${te(month, 'కి')} ఒక్కటి: ${what}. దాంతో నెలకి ${rupees(keeps)} మిగులుతుంది, ${goal} ${days(d)} దగ్గరవుతుంది.`,
  stop: '.',
  kept: 'మిగిలేది',
  days: (till, month) => `1–${till} ${month}`,
  ask: 'చాణక్యని అడగండి',
  plan: (month) => ({ label: `${month} ప్లాన్`, ask: `నాకు ${month} ప్లాన్ చేసి ఇవ్వండి` }),
  question: (what) => `వచ్చే నెల దీన్ని ఎలా మొదలుపెట్టాలి: ${what}?`,
  close: 'మూసేయండి',
  sound: (on) => (on ? 'వాయిస్ ఆఫ్ చేయండి' : 'వాయిస్ ఆన్ చేయండి'),
  part: (n, of) => `${of}లో ${n}వ భాగం`,
  hint: 'తర్వాతి భాగానికి కుడివైపు, ముందుదానికి ఎడమవైపు ట్యాప్ చేయండి. ఆపడానికి నొక్కి పట్టుకోండి.',
};
