import { oneDecimal, rupees } from '../core/format.ts';
import type { Category, Lang } from '../core/types.ts';

type Copy = {
  budget: (cat: string) => string;
  daysToGo: (n: number) => string;
  left: string;
  over: string;
  leftOf: (n: number) => string;
  safe: string;
  aDay: (n: number) => string;
  looking: string;
  buying: string;
  listening: string;
  ask: string;
  thinking: string;
  cancel: string;
  done: string;
  type: string;
  /** Shown above the text box when the microphone couldn't help. */
  micOff: string;
  missed: string;
  speakAgain: string;
  whichBudget: string;
  typeHint: string;
  howMuch: string;
  ifYouBuy: string;
  budgetLeft: string;
  perDay: string;
  work: string;
  hours: (h: number) => string;
  closer: (goal: string, d: number) => [string, string, string];
  skip: (n: number) => string;
  wait: string;
  buy: string;
  skipped: string;
  added: (n: number, goal: string) => string;
  simulated: string;
  goalLeft: (n: number) => string;
  waiting: string;
  waitingWhy: string;
  bought: string;
  boughtWhy: (perDay: number) => string;
  /** The learned habit, said when it matters: as they are about to order. */
  lateHabit: (percent: number) => string;
  nowOver: (cat: string, n: number) => string;
  coverFrom: (cat: string) => string;
  covered: (cat: string) => string;
  /** What the coach says aloud on the decision card. */
  spoken: (a: { item: string; amount: number; hours: number; left: number; perDay: number; goal: string; days: number }) => string;
};

const NAMES: Record<string, Record<Lang, string>> = {
  food: { 'en-IN': 'Food', 'hi-IN': 'खाने', 'mr-IN': 'खाण्याचं' },
  shopping: { 'en-IN': 'Shopping', 'hi-IN': 'शॉपिंग', 'mr-IN': 'शॉपिंग' },
  groceries: { 'en-IN': 'Groceries', 'hi-IN': 'किराने', 'mr-IN': 'किराणा' },
  travel: { 'en-IN': 'Travel', 'hi-IN': 'सफ़र', 'mr-IN': 'प्रवास' },
};

/** Translates the built-in names. A name the user typed is left alone. */
export const nameIn = (lang: Lang, k: Category) => (NAMES[k.id]?.['en-IN'] === k.name ? NAMES[k.id][lang] : k.name);

const d1 = (n: number) => oneDecimal(n);

export const momentCopy: Record<Lang, Copy> = {
  'en-IN': {
    budget: (x) => `${x} budget`,
    daysToGo: (n) => (n === 1 ? 'Last day' : `${n} days to go`),
    left: 'left',
    over: 'over',
    leftOf: (n) => `left of ${rupees(n)}`,
    safe: 'Safe to spend',
    aDay: (n) => `${rupees(n)} a day`,
    looking: 'Just looking',
    buying: 'I’m buying',
    listening: 'Listening',
    ask: 'What are you buying, and for how much?',
    thinking: 'One second',
    cancel: 'Cancel',
    done: 'Done',
    type: 'Type instead',
    micOff: 'The microphone is off, so type it here.',
    missed: 'I didn’t catch that. Say it again or type it.',
    speakAgain: 'Say it',
    whichBudget: 'Which budget is this from?',
    typeHint: 'Biryani, 500',
    howMuch: 'How much is it?',
    ifYouBuy: 'If you buy this',
    budgetLeft: 'Budget left',
    perDay: 'Per day after today',
    work: 'Your working time',
    hours: (h) => `${d1(h)} hours`,
    closer: (g, d) => [`Skip it and ${g} comes `, `${d1(d)} ${d === 1 ? 'day' : 'days'} closer`, '.'],
    skip: (n) => `Skip and save ${rupees(n)}`,
    wait: 'Wait 24 hours',
    buy: 'Buy anyway',
    skipped: 'Skipped',
    added: (n, g) => `${rupees(n)} added to ${g}`,
    simulated: 'Simulated. No real money moved.',
    goalLeft: (n) => `${n} days to go`,
    waiting: 'On your wishlist',
    waitingWhy: 'I’ll ask you again this time tomorrow.',
    bought: 'Enjoy it',
    boughtWhy: (n) => `Plan updated. ${rupees(n)} a day keeps you on track.`,
    lateHabit: (n) => `${n}% of your food money goes after 8 pm`,
    nowOver: (x, n) => `${x} is ${rupees(n)} over now.`,
    coverFrom: (x) => `Cover it from ${x}`,
    covered: (x) => `${x} covers it. Your month is on plan.`,
    spoken: (a) =>
      a.left >= 0
        ? `${a.item} is ${d1(a.hours)} hours of work. It leaves ${a.perDay} rupees a day. Skip it, and ${a.goal} is ${d1(a.days)} days closer.`
        : `${a.item} takes you ${-a.left} rupees over. Skip it, and ${a.goal} is ${d1(a.days)} days closer.`,
  },
  'hi-IN': {
    budget: (x) => `${x} का बजट`,
    daysToGo: (n) => (n === 1 ? 'आख़िरी दिन' : `${n} दिन बाकी`),
    left: 'बाकी',
    over: 'ज़्यादा',
    leftOf: (n) => `बाकी, ${rupees(n)} में से`,
    safe: 'आराम से खर्च करें',
    aDay: (n) => `रोज़ ${rupees(n)}`,
    looking: 'बस देख रहे हैं',
    buying: 'कुछ लेना है',
    listening: 'सुन रहे हैं',
    ask: 'क्या ले रहे हैं, और कितने का?',
    thinking: 'एक सेकंड',
    cancel: 'रहने दें',
    done: 'हो गया',
    type: 'लिखकर बताएँ',
    micOff: 'माइक बंद है, यहाँ लिख दें।',
    missed: 'ठीक से सुन नहीं पाए। फिर से बोलें या लिख दें।',
    speakAgain: 'बोलकर बताएँ',
    whichBudget: 'यह किस बजट से है?',
    typeHint: 'बिरयानी, 500',
    howMuch: 'कितने का है?',
    ifYouBuy: 'अगर यह लिया',
    budgetLeft: 'बजट में बचेगा',
    perDay: 'कल से रोज़',
    work: 'आपकी मेहनत',
    hours: (h) => `${d1(h)} घंटे`,
    closer: (g, d) => [`छोड़ दें तो ${g} `, `${d1(d)} दिन और पास`, '।'],
    skip: (n) => `छोड़ें, ${rupees(n)} बचाएँ`,
    wait: '24 घंटे रुकें',
    buy: 'फिर भी लें',
    skipped: 'छोड़ दिया',
    added: (n, g) => `${g} में ${rupees(n)} जुड़े`,
    simulated: 'सिर्फ़ हिसाब में। असली पैसे नहीं हिले।',
    goalLeft: (n) => `${n} दिन बाकी`,
    waiting: 'विशलिस्ट में रख दिया',
    waitingWhy: 'कल इसी समय फिर पूछेंगे।',
    bought: 'मज़े लीजिए',
    boughtWhy: (n) => `प्लान बदल दिया। रोज़ ${rupees(n)} तक ठीक रहेगा।`,
    lateHabit: (n) => `खाने का ${n}% खर्च रात 8 के बाद होता है`,
    nowOver: (x, n) => `${x} का बजट ${rupees(n)} ज़्यादा हो गया।`,
    coverFrom: (x) => `${x} के बजट से लें`,
    covered: (x) => `${x} से पूरा हो गया। महीना प्लान पर है।`,
    spoken: (a) =>
      a.left >= 0
        ? `${a.item}, यानी ${d1(a.hours)} घंटे की मेहनत। इसके बाद रोज़ ${a.perDay} रुपये बचेंगे। छोड़ दें तो ${a.goal} ${d1(a.days)} दिन और पास।`
        : `${a.item} लेने पर बजट से ${-a.left} रुपये ज़्यादा हो जाएँगे। छोड़ दें तो ${a.goal} ${d1(a.days)} दिन और पास।`,
  },
  'mr-IN': {
    budget: (x) => `${x} बजेट`,
    daysToGo: (n) => (n === 1 ? 'शेवटचा दिवस' : `${n} दिवस बाकी`),
    left: 'शिल्लक',
    over: 'जास्त',
    leftOf: (n) => `शिल्लक, ${rupees(n)} पैकी`,
    safe: 'निवांत खर्च करा',
    aDay: (n) => `रोज ${rupees(n)}`,
    looking: 'फक्त बघतोय',
    buying: 'घ्यायचं आहे',
    listening: 'ऐकतोय',
    ask: 'काय घेताय, आणि कितीला?',
    thinking: 'एक सेकंद',
    cancel: 'राहू द्या',
    done: 'झालं',
    type: 'टाइप करा',
    micOff: 'माइक बंद आहे, इथे टाइप करा.',
    missed: 'नीट ऐकू आलं नाही. पुन्हा बोला किंवा टाइप करा.',
    speakAgain: 'बोलून सांगा',
    whichBudget: 'हे कोणत्या बजेटमधून?',
    typeHint: 'बिर्याणी, 500',
    howMuch: 'कितीला आहे?',
    ifYouBuy: 'हे घेतलं तर',
    budgetLeft: 'बजेटमध्ये उरेल',
    perDay: 'उद्यापासून रोज',
    work: 'तुमची मेहनत',
    hours: (h) => `${d1(h)} तास`,
    closer: (g, d) => [`सोडून दिलं तर ${g} `, `${d1(d)} दिवस जवळ`, '.'],
    skip: (n) => `सोडा, ${rupees(n)} वाचवा`,
    wait: '24 तास थांबा',
    buy: 'तरीही घ्या',
    skipped: 'सोडून दिलं',
    added: (n, g) => `${g} मध्ये ${rupees(n)} जमा`,
    simulated: 'फक्त हिशोबात. खरे पैसे हलले नाहीत.',
    goalLeft: (n) => `${n} दिवस बाकी`,
    waiting: 'विशलिस्टमध्ये ठेवलं',
    waitingWhy: 'उद्या याच वेळी पुन्हा विचारू.',
    bought: 'मजा करा',
    boughtWhy: (n) => `प्लॅन बदलला. रोज ${rupees(n)} पर्यंत ठीक आहे.`,
    lateHabit: (n) => `खाण्याचा ${n}% खर्च रात्री 8 नंतर होतो`,
    nowOver: (x, n) => `${x} बजेट ${rupees(n)} जास्त झालं.`,
    coverFrom: (x) => `${x} बजेटमधून घ्या`,
    covered: (x) => `${x} मधून भरलं. महिना प्लॅनवर आहे.`,
    spoken: (a) =>
      a.left >= 0
        ? `${a.item}, म्हणजे ${d1(a.hours)} तासांची मेहनत. यानंतर रोज ${a.perDay} रुपये उरतील. सोडून दिलं तर ${a.goal} ${d1(a.days)} दिवस जवळ.`
        : `${a.item} घेतलं तर बजेटपेक्षा ${-a.left} रुपये जास्त होतील. सोडून दिलं तर ${a.goal} ${d1(a.days)} दिवस जवळ.`,
  },
};
