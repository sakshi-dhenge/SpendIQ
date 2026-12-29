import { rupees } from '../../core/format.ts';
import type { waysCopy as Copy } from '../ways.ts';

export const waysCopy: (typeof Copy)['en-IN'] = {
  title: 'બચતના રસ્તા',
  keep: 'તમે દર મહિને બચાવી શકો',
  sooner: (goal, days) => `આવો દરેક મહિનો ${goal} ને ${days} દિવસ વધુ નજીક લાવશે.`,
  then: 'પછી',
  also: 'આ પણ જોવા જેવું છે',
  less: (of, n, week) => {
    const [when, many] = [week ? 'અઠવાડિયામાં' : 'મહિનામાં', n === 1 ? 'એક' : 'બે'];
    return of === 'eating_out'
      ? `${when} ${many} વાર ઓછું બહાર જમવાનું`
      : of === 'store'
        ? `${when} ${many} વાર ઓછું શોપિંગ`
        : of === 'food_app'
          ? `${when} ${many} ફૂડ ઓર્ડર ઓછા`
          : `${when} ${many} ${of === 'cab' ? 'રાઈડ' : of === 'online' ? 'ઓનલાઇન ઓર્ડર' : 'આઉટિંગ'} ઓછા`;
  },
  seen: (month, count, each) => `${month} માં ${count}, દર વખતે આશરે ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${month} માં ${count}, કુલ ${rupees(all)}. આશરે ${rupees(fees)} પ્લેટફોર્મ ફી હતી.`,
  card: (name, places, month, missed) => ({
    title: `${places.length ? `${places.join(' અને ')} પર` : 'ઓનલાઇન'} ${name} વાપરો`,
    why: `${month} માં ${rupees(missed)} બીજી રીતે ચૂકવાયા હતા.`,
  }),
  cabs: (month, count, each, fare) => ({
    title: 'બે કેબ રાઈડને બદલે મેટ્રો',
    why: `${month} માં ${count}, દરેક આશરે ${rupees(each)}. મેટ્રો આશરે ${rupees(fare)}.`,
  }),
  twice: (job, names, all, least) => ({
    title: `એક જ ${{ music: 'મ્યુઝિક', video: 'સ્ટ્રીમિંગ', storage: 'સ્ટોરેજ', ai: 'AI' }[job]} પ્લાન રાખો`,
    why: `${names}, મળીને મહિને ${rupees(all)}. ${least} છોડવાથી આટલા રહેશે.`,
  }),
  plan: (name, when) => ({
    title: `${name} બંધ કરો`,
    why: `${when} રિન્યુ થશે. હવે વાપરવાનું ન હોય તો જ બંધ કરો.`,
  }),
  lower: (w, n) => `${w.budget} ${rupees(n)} ઘટાડો`,
  lowered: (w, limit) => `${w.budget} હવે દર મહિને ${rupees(limit)} છે`,
  see: 'જુઓ',
  plans: 'બંને પ્લાન જુઓ',
  theCard: 'કાર્ડ જુઓ',
  later: 'અત્યારે નહીં',
  laterSaid: 'બરાબર, આ મહિને નહીં',
  none: { title: 'હજુ કંઈ ખાસ દેખાયું નથી', note: 'મહિનો આગળ વધે તેમ હું તમારા ઓર્ડર, રાઈડ અને પ્લાન જોતી રહીશ.' },
  now: (n) => `આ સિવાય તમારી બેંકમાં ${rupees(n)} વધારાના છે, જે આજે જ બચતમાં મૂકી શકાય.`,
  home: (n) => `તમે દર મહિને ${rupees(n)} બચાવી શકો`,
  homeNote: (first, more) => (more ? `${first}, અને વધુ ${more}` : first),
  go: 'રસ્તા જુઓ',
  choose: 'શરૂ કરવા એક પસંદ કરો',
  start: { title: 'બચત કેવી રીતે શરૂ કરું?', note: 'ચાણક્ય સાથે વાત કરો' },
};
