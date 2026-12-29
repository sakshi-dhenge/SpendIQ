import { rupees } from '../../core/format.ts';
import type { pictureCopy as Copy, pictureHours as Hours } from '../pictures.ts';
import { everyDay, te } from './ends.ts';

export const pictureHours: (typeof Hours)['en-IN'] = { morning: 'ఉదయం', afternoon: 'మధ్యాహ్నం', evening: 'సాయంత్రం', night: 'రాత్రి', no_time: 'టైమ్ తెలియని పేమెంట్లు' };
const most = (when: string, times: boolean) => `ఎక్కువ ${times ? 'పేమెంట్లు' : 'ఖర్చు'}: ${when}`;

export const pictureCopy: (typeof Copy)['en-IN'] = {
  below: (month, since) => (since ? `${since} నుంచి ${month} కంటే తక్కువ` : `నెలంతా ${month} కంటే తక్కువ`),
  above: (month, since) => (since ? `${since} నుంచి ${month} కంటే ఎక్కువ` : `నెలంతా ${month} కంటే ఎక్కువ`),
  near: (month) => `దాదాపు ${month} లాగే`,
  ahead: (n, date) => `${date} నాటికి ఇంకో ${rupees(n)} దాకా`, about: (n) => `సుమారు ${rupees(n)}`,
  topDay: (day, _on, times) => most(day, times), topWeekday: (day, times) => most(everyDay(day, 'ల్లో'), times), topHour: (part, times) => most(pictureHours[part], times), topMonth: (month, times) => most(month, times),
  already: (month) => `ఇప్పటికే ${month} అన్నిటికంటే ఎక్కువ`,
  usual: (n) => `మామూలుగా ${rupees(n)}`,
  cut: 'చోటు సరిపోక దీని కాలమ్ చిన్నగా చూపించాను',
  most: (name, half) => `${half ? 'సగానికి పైగా' : 'ఎక్కువగా వెళ్లింది'}: ${name}`,
  reason: (name) => `పెద్ద తేడా: ${name}`,
  times: (name, n) => `${name}: ${n} రెట్లు`,
  higher: (name) => `${name} ఎక్కువ`, alike: 'దాదాపు సమానం', only: (name) => `${name} మాత్రమే`,
  leaves: (n, date) => `${date} నాటికి ${rupees(n)} వెళ్తుంది`, allLeaves: (date) => `ఇదంతా ${date} నాటికి వెళ్తుంది`,
  left: (p) => (p ? `${p}% మిగిలింది` : 'ఏమీ మిగల్లేదు'), free: (p) => `ఇందులో ${p}% అందుబాటులో ఉంది`, saved: (p) => `${p}% పూర్తయింది`,
  goes: (from, to) => `${from}% నుంచి ${te(`${to}%`, 'కి')}`, over: (p) => `బడ్జెట్ కంటే ${p}% ఎక్కువ`,
  plan: {
    now: 'ఇప్పుడు', after: 'తర్వాత', short: (n) => `${rupees(n)} తక్కువ`,
    room: 'దీనికి సరిపడా ఉంది', all: 'మిగిలినదంతా దీనికే పోతుంది', over: 'బడ్జెట్‌లో అంత మిగల్లేదు',
    from: (from) => `${from.budgetOf} నుంచి సర్దొచ్చు`,
  },
  stays: (p) => `శాలరీలో ${p}% మిగులుతుంది`, overPay: 'శాలరీ కంటే ఎక్కువ',
};
