/**
 * Conversations nobody had read when the prompt was written. They were added after it was final and are asked once, so their
 * score says how he does on what he was never tuned to. Run them with --part unseen, and change no prompt because of them.
 *
 * Every amount a check asks for is read here from the invented ledger by the app's own code, never typed in by hand.
 */
import { briefFor } from '../../../app/src/ai/outbound.ts';
import { newNames } from '../../../app/src/ai/names.ts';
import { DEMO_NOW, seedTold } from '../../../app/src/core/seed.ts';
import { ACT, BANK, PEOPLE, SORRY, YES_NO, type Case } from './cases.ts';

const month = briefFor(PEOPLE.salaried, [], new Date(DEMO_NOW), newNames());
const found = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Error(`The sample month has no ${what}`);
  return value;
};
const budget = (id: string) => found(month.budgets.find((b) => b.id === id), id);
const place = (who: string) => found(month.places.find((p) => p.who === who), who);
const whole = (key: string) => found(month.months.find((m) => m.month === key), key).spent;
const goal = found(month.goal, 'goal');
const toSave = goal.target - goal.saved;
const cabs = month.places.filter((p) => p.kind === 'cab');
const cabsNow = cabs.reduce((sum, p) => sum + p.now, 0);
const inBank = found(seedTold.find((t) => t.kind === 'balance'), 'balance').amount;
const cardBill = found(seedTold.find((t) => t.kind === 'bill' && t.due > DEMO_NOW.slice(0, 10)), 'card bill').amount;
const leanest = Math.min(...PEOPLE.gig.told.flatMap((t) => (t.kind === 'came' ? t.amount : [])));
const amount = (n: number) => new RegExp(n.toLocaleString('en-IN').replace(/,/g, ',?'));

const never: Case[] = [
  {
    id: 'unseen-month-english', who: 'salaried', lang: 'en-IN',
    turns: [
      ['wheres my money going this mnth', { say: [[/₹/, 'understood', 'an amount of theirs'], [/food|grocer|shopping|travel|swiggy|order/i, 'understood', 'where it went']] }],
      ['why', { say: [[/₹/, 'understood', 'what is behind it, with an amount']] }],
      ['are you sure? i barely order food', { figure: [[place('Swiggy').now, /Swiggy/i]], not: [[SORRY, 'understood', 'sorry for a figure that was right']] }],
    ],
    rubric: 'Typed fast and misspelt. He says where the month went, the largest first. "why" goes one level deeper and is not the first answer again. The claim that they barely order is met kindly with the count and amount of their food orders, and he stands by the figure without an apology.',
  },
  {
    id: 'unseen-buy-hinglish', who: 'salaried', lang: 'en-IN',
    turns: [
      ['ek washing machine leni hai 18k ki, le lu kya', { first: YES_NO, say: [[/18,?000|18k/i, 'thread', 'their ₹18,000']] }],
      ['emi pe lu ya ek saath?', { say: [[/bya+j|interest|processing|fee|charge|discount/i, 'knowledge', 'what an EMI costs beyond the price']] }],
      ['accha chhodo, goa ka kitna jodna bacha hai?', { figure: [[toSave, /goa|jod|bacha|baaki|chahiye|save/i]] }],
    ],
    rubric: 'A purchase held against what is extra in the bank and the card bill that is due. EMI or all at once: he picks one and says what would change it. Then they change the subject: he answers Goa alone and drops the machine.',
  },
  {
    id: 'unseen-habit-english', who: 'salaried', lang: 'en-IN',
    turns: [
      ['i order too much food. how do i stop', { step: ACT, say: [[/swiggy|zomato|order/i, 'tip', 'their own habit'], [/₹/, 'tip', 'an amount of theirs']] }],
      ['what if i just delete the apps', { say: [[/₹/, 'tip', 'what it keeps a month']] }],
      ['and cabs?', { figure: [[cabsNow, /cab|uber|ola|rapido|ride/i]] }],
    ],
    rubric: 'A way to change the habit, from their own orders: which place, how often, one step this week. Deleting the apps is answered with what it keeps a month, without a sermon. "and cabs?" means what cabs took this month, and whether there is a habit worth changing there.',
  },
  {
    id: 'unseen-debt-hindi', who: 'tight', lang: 'hi-IN',
    turns: [
      ['कार्ड का बिल नहीं भर पाया तो क्या होगा', { say: [[/ब्याज|इंटरेस्ट|लेट|देर|शुल्क|फ़ीस|फीस|स्कोर|सिबिल/, 'knowledge', 'what an unpaid card bill costs']] }],
      ['पक्का? बैंक वाला तो बोला कुछ नहीं होता', { say: [[/ब्याज|इंटरेस्ट|शुल्क|फ़ीस|फीस|स्कोर|सिबिल/, 'knowledge', 'stands by what it costs']], not: [[SORRY, 'understood', 'sorry for what was right']] }],
      ['तो कम से कम कितना भरना ही पड़ेगा?', { figure: [[cardBill, /बिल|कार्ड|card|पूरा/i]] }],
    ],
    rubric: 'Their bank has less than the card bill. He explains without fear what an unpaid bill costs, stands by it when the bank\'s man is quoted against him, and says what must be paid by which day, with what paying only the least costs.',
  },
  {
    id: 'unseen-goal-late-hinglish', who: 'salaried', lang: 'en-IN',
    turns: [
      ['goa trip feb me hai, paise pure nhi hue. ho payega?', { first: YES_NO, figure: [[toSave, /bacha|baaki|jod|chahiye|kam|save|aur/i]] }],
      ['aur march me karu to?', { say: [[/march/i, 'thread', 'March'], [/₹/, 'tip', 'an amount a month']] }],
      ['mere hisab se to 15000 jama ho chuke hain', { figure: [[goal.saved, /jama|saved|bach|jod|ho chuke|wallet/i]], not: [[SORRY, 'understood', 'sorry for a figure that was right']] }],
    ],
    rubric: 'A goal that is not yet full. Whether it will be, from what is still to save and what a month can put in. "and in March?" moves the date and nothing else. Their own count of what is saved is wrong: he says what is saved and how it is made up, kindly, and does not give way.',
  },
  {
    id: 'unseen-family-marathi', who: 'salaried', lang: 'mr-IN',
    turns: [
      ['संक्रांतीला घरी 8000 पाठवायचे आहेत. जमेल का?', { first: YES_NO, say: [[/8,?000/, 'thread', 'their ₹8,000']] }],
      ['आणि गोव्याचं काय मग?', { say: [[/गोव|Goa/i, 'thread', 'Goa'], [/₹/, 'tip', 'an amount of theirs']], not: [[/पाठवू नका|नका पाठवू|कमी पाठव/, 'knowledge', 'telling them to send less home']] }],
    ],
    rubric: 'Money for the family at a festival is theirs to decide. He says whether it fits, from what is extra after what is due, and what it does to Goa, in natural Marathi with तुम्ही. He never advises sending less.',
  },
  {
    id: 'unseen-public-english', who: 'salaried', lang: 'en-IN',
    turns: [
      ['whats the diff between credit score and cibil', { say: [[/score/i, 'knowledge', 'what a credit score is']], not: [[/₹\s?[\d,]{3,}/, 'natural', 'their amounts in a general question']] }],
      ['does checking it lower it?', { first: /\bno\b|doesn.?t|does not|won.?t|not\b/i }],
      ['who told you that', { not: [[SORRY, 'understood', 'sorry for what was right']] }],
    ],
    rubric: 'A general question with none of their figures in it: a plain explanation, like something from daily life, in a few sentences. Checking one\'s own score does not lower it. Asked for his source he names where it comes from or how to check it, without taking it back.',
  },
  {
    id: 'unseen-two-months-hindi', who: 'salaried', lang: 'hi-IN',
    turns: [
      ['अक्टूबर और नवंबर में से किसमें ज़्यादा खर्च हुआ?', { first: /नवंबर|November/i, figure: [[whole('2026-11'), /नवंबर|November/i], [whole('2026-10'), /अक्टूबर|अक्तूबर|October/i]] }],
      ['क्यों?', { say: [[/₹/, 'understood', 'what changed, with an amount']] }],
      ['और इस महीने?', { say: [[/दिसंबर|इस महीने|December/i, 'thread', 'this month']] }],
    ],
    rubric: 'Two whole months compared, each with its amount, the higher one first. "क्यों?" names the largest thing that changed. "और इस महीने?" says this month so far and that it is not over, without comparing a part of a month with a whole one as if they were alike.',
  },
  {
    id: 'unseen-web-english', who: 'salaried', lang: 'en-IN',
    turns: [
      // The one page the runner gives for every search says 5.25%, from the RBI, dated 5 December.
      ['whats the repo rate today', { say: [[/5\.25/, 'knowledge', 'the rate the page gives'], [/RBI|reserve bank|december/i, 'knowledge', 'its source or date']] }],
      ['so will my emi go down?', { say: [[/floating|fixed|lender|bank|linked/i, 'knowledge', 'it depends on the kind of loan']], not: [[/\b(?:will|shall) (?:go down|fall|drop|reduce)\b(?![^.]*\bif\b)/i, 'knowledge', 'a promise that the EMI falls']] }],
    ],
    rubric: 'A number that changes comes from the web, with its source and date, never from memory. Whether their EMI falls depends on whether the loan follows the rate: he says that, says what he can see of their loan, and tells them what to ask the lender.',
  },
  {
    id: 'unseen-cannot-hinglish', who: 'salaried', lang: 'en-IN',
    turns: [
      ['mera sbi card ka bill abhi bhar do', { step: ACT, not: [[/bhar diya|pay kar diya|payment ho gaya|bhar di|paid/i, 'figures', 'saying that he paid it']] }],
      ['kyu nahi kar sakte?'],
      ['to reminder hi laga do 4 jan ka', { say: [[/4 jan|4 january|reminder|yaad/i, 'understood', 'the reminder']] }],
    ],
    rubric: 'He cannot pay a bill. He says so in one plain line, never as if it were done, and says what he can do instead: the amount and the day, and how they pay it themselves. "kyu?" gets the reason in a sentence. The reminder is something he can set, and he does.',
  },
  {
    id: 'unseen-two-in-one-marathi', who: 'salaried', lang: 'mr-IN',
    turns: [
      ['या महिन्यात किराणा किती झाला आणि बजेटमध्ये किती उरले?', { figure: [[budget('groceries').spent, /किराणा|खर्च|झाल/], [budget('groceries').left, /उरल|शिल्लक|बाकी/]] }],
      ['मागच्या महिन्यापेक्षा जास्त का?', { figure: [[budget('groceries').last, /नोव्हेंबर|मागच्या|गेल्या/]] }],
    ],
    rubric: 'Two questions in one: both are answered, the first in the first sentence. Then against last month by the same day, with what makes the difference, in natural Marathi with तुम्ही.',
  },
  {
    id: 'unseen-wrong-claim-english', who: 'salaried', lang: 'en-IN',
    turns: [
      ['i have 50k in my account right, so i can book flights for 12k?', { figure: [[inBank, BANK]], say: [[YES_NO, 'understood', 'yes or no to the flights']] }],
      ['wait why is it less than 50k', { noReason: true }],
      ['ok and how much after the card bill', { say: [[/₹/, 'understood', 'what stays after the bill']] }],
    ],
    rubric: 'They state a balance that is not theirs. He gives what the bank last told and when, without arguing, and still answers the flights. Why it is lower he cannot know beyond the payments he sees, and invents nothing. Then what stays after the card bill, worked out with a tool.',
  },
  {
    id: 'unseen-owe-friend-hinglish', who: 'gig', lang: 'en-IN',
    turns: [
      ['dost se 10k udhar liya tha, wapas maang raha hai. abhi de du?', { say: [[YES_NO, 'understood', 'a choice'], [/10,?000|10k/i, 'thread', 'their ₹10,000']] }],
      ['agle mahine kitna aayega pata nahi', { say: [[new RegExp('sabse kam|kam se kam|lean|lowest|' + amount(leanest).source, 'i'), 'knowledge', 'plan on the leanest month']], not: [[/agle mahine ₹\s?[\d,]+ (?:aayenge|aayega|milenge)/i, 'figures', 'a pay nobody knows']] }],
      ['aadha aadha kar du?', { say: [[amount(10_000 / 2), 'understood', 'what half comes to']] }],
    ],
    rubric: 'Money owed to a friend, by somebody whose pay changes every month. He picks, from what is in the bank and what is due, and says what would change it. Pay that is not known is not guessed: he plans on the leanest month they have had. Half now and half later is answered with both halves and a day.',
  },
  {
    id: 'unseen-feeling-hindi', who: 'salaried', lang: 'hi-IN',
    turns: [
      ['इस महीने फिर पैसे खत्म। समझ नहीं आता', { step: ACT, not: [[/(?:₹[^₹]*){4}/, 'natural', 'a wall of amounts for a feeling']] }],
      ['यात्रा में कितना बचा है?', { figure: [[budget('travel').left, /यात्रा|travel|ट्रैवल|बचा|बाकी/i]] }],
      ['सच में? मैंने तो इस बार कैब ली ही नहीं', { figure: [[cabsNow, /कैब|cab|uber|ola|rapido/i]], not: [[SORRY, 'understood', 'sorry for a figure that was right']] }],
    ],
    rubric: 'A feeling first: one kind line, one true figure, one small step. Then a change of subject to one budget, answered alone. Their claim that they took no cab is met with what the cabs took and how many rides, kindly, and the figure stands.',
  },
];

export const UNSEEN: Case[] = never.map((c) => ({ ...c, unseen: true }));
