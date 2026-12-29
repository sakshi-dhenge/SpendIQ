import { rupees } from '../../core/format.ts';
import type { storyCopy as Copy } from '../story.ts';

export const storyCopy: (typeof Copy)['en-IN'] = {
  row: (month) => `તમારો ${month}, 30 સેકન્ડમાં`,
  rowNote: 'ચાણક્ય સંભળાવશે, તમારા પોતાના પેમેન્ટ સાથે',
  nudge: (month) => ({ title: `તમારો ${month}, 30 સેકન્ડમાં`, body: 'તમારા પેમેન્ટની વાત ચાણક્યના અવાજમાં સાંભળો.' }),
  all: (month, count, amount, soFar) => (soFar ? `${month} માં અત્યાર સુધી ${count} પેમેન્ટ થયા, કુલ ${rupees(amount)}.` : `${month} માં ${count} પેમેન્ટ થયા, કુલ ${rupees(amount)}.`),
  where: (first, amount, then, most, monthly) => `${most ? '' : 'જે ઓળખી શકાયું, તેમાંથી '}સૌથી વધુ ${first}: ${rupees(amount)}.${then.length ? ` તે પછી ${then.join(' અને ')}.` : ''}${monthly ? ` દર મહિને જતા ${rupees(monthly)} આનાથી અલગ છે.` : ''}`,
  changed: (by, more, before, sameDay) => (sameDay ? `આ ${before} ના આ જ દિવસ સુધીના ખર્ચ કરતાં ${rupees(by)} ${more ? 'વધુ' : 'ઓછું'} છે.` : `આ ${before} કરતાં ${rupees(by)} ${more ? 'વધુ' : 'ઓછું'} છે.`),
  reason: (name, by, more, _sameDay) => `એકલા ${name} પર ${rupees(by)} ${more ? 'વધુ' : 'ઓછા'} ગયા.`,
  reasonGone: (name, by, month) => `આમાંથી ${rupees(by)} ${name} ના છે, જ્યાં ${month ? `${month} માં` : 'આ વખતે'} તમારું જવાનું થયું નહોતું.`,
  reasonNew: (name, by, before) => `આમાંથી ${rupees(by)} ${name} ના છે, જે ${before} માં ન હતું.`,
  monthly: 'દર મહિને',
  short: { people: 'લોકો', bills: 'બિલ', health: 'આરોગ્ય', fun: 'મનોરંજન', cash: 'રોકડ', local: 'નજીકની દુકાનો' },
  wentBack: (name, count, amount) => `${name} પર ${count} વાર પેમેન્ટ થયું, કુલ ${rupees(amount)}.`,
  next: (month, what, keeps) => `${month} માટે એક વાત: ${what}. તેનાથી દર મહિને ${rupees(keeps)} રહેશે.`,
  nextGoal: (month, what, keeps, goal, days) => `${month} માટે એક વાત: ${what}. તેનાથી દર મહિને ${rupees(keeps)} રહેશે, અને ${goal} ${days} દિવસ વધુ નજીક આવશે.`,
  stop: '.',
  kept: 'રહેશે',
  days: (till, month) => `1–${till} ${month}`,
  ask: 'ચાણક્યને પૂછો',
  plan: (month) => ({ label: `${month} નો પ્લાન કરો`, ask: `મારા માટે ${month} નો પ્લાન બનાવો` }),
  question: (what) => `આવતા મહિને આ કેવી રીતે શરૂ કરું: ${what}?`,
  close: 'બંધ કરો',
  sound: (on) => (on ? 'અવાજ બંધ કરો' : 'અવાજ ચાલુ કરો'),
  part: (n, of) => `${of} માંથી ભાગ ${n}`,
  hint: 'આગળના ભાગ માટે જમણી બાજુ ટેપ કરો, પાછલા માટે ડાબી બાજુ. રોકવા માટે દબાવી રાખો.',
};
