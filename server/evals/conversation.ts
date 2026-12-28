import type { Brief, Closer, Question, Reply } from '../../app/src/ai/wire.ts';
import { CATEGORIES } from './cases.ts';

export const brief: Brief = {
  today: '2026-12-26',
  budgets: CATEGORIES.map(({ id, name }, i) => ({
    id, name, ref: `b${i + 1}`, limit: [6000, 4000, 7000, 3000][i], spent: [5160, 2000, 4350, 2800][i],
    left: [840, 2000, 2650, 200][i], last: [4330, 2900, 3900, 1200][i],
  })),
  places: [
    { ref: 'p1', who: 'Uber', kind: 'cab', budget: 'travel', now: 2300, times: 10, last: 800, lastTimes: 4 },
    { ref: 'p2', who: 'Swiggy', kind: 'food_app', budget: 'food', now: 2100, times: 7, last: 2200, lastTimes: 8 },
    { ref: 'p3', who: 'Blinkit', kind: 'quick', budget: 'groceries', now: 1780, times: 5, last: 1540, lastTimes: 4 },
    { ref: 'p4', who: 'Cafe', kind: 'eating_out', budget: 'food', now: 1700, times: 8, last: 0, lastTimes: 0 },
    { ref: 'p5', who: 'Zepto', kind: 'quick', budget: 'groceries', now: 1400, times: 5, last: 1200, lastTimes: 5 },
    { ref: 'p6', who: 'Zomato', kind: 'food_app', budget: 'food', now: 900, times: 3, last: 820, lastTimes: 4 },
    { ref: 'p7', who: 'Ola', kind: 'cab', budget: 'travel', now: 500, times: 3, last: 400, lastTimes: 2 },
    { ref: 'p8', who: 'Store', kind: 'store', budget: 'shopping', now: 0, times: 0, last: 620, lastTimes: 3 },
  ],
  months: [{ month: '2026-11', spent: 15390 }, { month: '2026-10', spent: 14600 }, { month: '2026-09', spent: 12480 }],
  goal: { target: 22000, saved: 14000, by: '2027-02-28' },
  knows: ['keeps the gym', 'shares groceries with three'],
};

export const sample: Closer = {
  heard: 'Which payments were for cabs?', lang: 'en-IN', rows: [
    { n: 1, day: '2026-12-22', who: 'Uber', kind: 'cab', amount: 300 },
    { n: 2, day: '2026-12-23', who: 'Cafe', kind: 'eating_out', amount: 180 },
  ],
};

type Probe = { said: string; lang: Question['lang']; want: string; passes: (reply: Reply) => boolean };
const more = (said: string, lang: Question['lang'] = 'en-IN'): Probe =>
  ({ said, lang, want: 'closer', passes: r => !!r.closer });
const points = (said: string, ref: string, lang: Question['lang'] = 'en-IN'): Probe =>
  ({ said, lang, want: ref, passes: r => !!r.say?.includes('{' + ref + '}') });
const compare = (said: string, lang: Question['lang']): Probe =>
  ({ said, lang, want: 'comparison', passes: r => r.screen?.looks[0]?.as === 'versus' });

export const open = [
  more('Which shops are new this month?'), compare('Kuch ajeeb laga kya is mahine?', 'hi-IN'),
  more('Diwali pe kya kya liya?', 'hi-IN'), more('Any duplicate charges?'),
  more('Show me cabs I took after a meal'), more('Where did I go for coffee before work?'),
  more('कौन से भुगतान ठीक उतने ही फिर से हुए?', 'hi-IN'), more('लागोपाठ कोणत्या दुकानात गेलो?', 'mr-IN'),
  more('Did I book a cab twice on the same day?'), more('Which payments came just before payday?'),
  points('What changed at the cafe?', 'p4'), points('Did I stop shopping at Store?', 'p8'),
  compare('Why is my travel budget going so fast compared to last month?', 'en-IN'),
  compare('खाण्यावर जास्त खर्च का झाला?', 'mr-IN'), compare('इस बार कहाँ ज़्यादा खर्च हुआ?', 'hi-IN'),
];

function sentence(said: string, lang: Question['lang'], ref: string, language: RegExp): Probe {
  return { said, lang, want: lang + ' sentence with {' + ref + '}', passes: ({ say }) =>
    !!say?.includes('{' + ref + '}') && language.test(say.replace(/\{[^{}]+\}/g, '')) };
}
const en = /\b(the|you|your|at|from|this|last|now|with|spent|more|less)\b/i;
const hi = /है|था|थी|पहले|गया|खर्च|बचा|हुआ|रहा|गए|से/;
const mr = /आहे|होत|गेल|झाल|पेक्षा|वाढ|कमी|जास्त|यंदा|उर/;
export const sentences = [
  sentence('How much is left for food and what changed?', 'en-IN', 'b1.left', en),
  sentence('How much did I spend at Uber this month and why is it up?', 'en-IN', 'p1.now', en),
  sentence('How much did Swiggy cost last month compared to now?', 'en-IN', 'p2.last', en),
  sentence('Is my travel budget running low? How much remains?', 'en-IN', 'b4.left', en),
  sentence('खाने के लिए कितना बचा है और क्यों?', 'hi-IN', 'b1.left', hi),
  sentence('इस बार Uber पर कितना गया और क्यों बढ़ा?', 'hi-IN', 'p1.now', hi),
  sentence('पिछले महीने Swiggy पर कितने गए और अब क्या बदला?', 'hi-IN', 'p2.last', hi),
  sentence('प्रवासासाठी किती उरले आणि का?', 'mr-IN', 'b4.left', mr),
  sentence('या महिन्यात Uber वर किती खर्च झाला आणि का वाढला?', 'mr-IN', 'p1.now', mr),
  sentence('गेल्या महिन्यात Swiggy वर किती गेले आणि आता काय बदलले?', 'mr-IN', 'p2.last', mr),
];
