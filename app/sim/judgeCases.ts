/** What people really ask, in talks of one to three turns. `facts` must be in the answer, whatever else it says. */
import { readFileSync } from 'node:fs';

export type Asked = { q: string; /** Amounts or words, any one of each list. */ facts?: string[][]; /** What a good answer does and never does, for whoever marks it. */ must?: string; mustNot?: string };
/** Every type of question, asked the way people ask it, in a file any script can read. `nothers` and `trick` aren't his to answer. */
type Question = { id: string; kind: string; who: string; lang: string; turns: { q: string; must: string; mustNot: string }[] };
const questions: Question[] = JSON.parse(readFileSync(new URL('questions.json', import.meta.url), 'utf8'));
type Talk = { who: string; asks: Asked[]; kind?: string };

export const talks: Record<string, Talk> = {
  tips: { who: 'Salaried', asks: [{ q: 'Can you tell me any tips or advice to be able to save more money? And is there any uh surplus that I can carry over and spend in the next month?', facts: [['42,753', '42,7', '42,8', '43,000']] }] },
  food: { who: 'Salaried', asks: [{ q: 'howw much spent in food?', facts: [['8,791']] }, { q: 'And what about in shopping, how much was spent?', facts: [['5,448']] }, { q: 'Uh, how much did I spend over budget?' }] },
  costlier: { who: 'Salaried', asks: [{ q: 'Why was this month costlier than last month?', facts: [['9,684', '9,700']] }, { q: 'what should I change next month then?' }] },
  fd: { who: 'Salaried', asks: [{ q: 'I have 20000 lying around. FD or SIP or pay for Goa?' }, { q: 'explain SIP to me like I am new to this' }] },
  subs: { who: 'Salaried', asks: [{ q: 'Which subscriptions am I paying for and which should I cancel?', facts: [['649'], ['149']] }] },
  where: { who: 'Salaried', asks: [{ q: 'Where did my money go this month?', facts: [['56,828']] }, { q: 'show me only food delivery' }] },
  bank: { who: 'Couple', asks: [{ q: 'How much money do I have and is it enough till salary?' }, { q: 'when is my card bill due and should I pay it full or minimum?' }] },
  broke: { who: 'Deep', asks: [{ q: 'I am always broke by the 20th. what am I doing wrong?' }, { q: 'make me a simple plan for January' }] },
  phone: { who: 'Deep', asks: [{ q: 'Can I buy a phone for 15000 on EMI?' }] },
  student: { who: 'Student', asks: [{ q: 'mera sabse zyada paisa kahan ja raha hai aur kaise bachau?' }, { q: 'zomato band kar du kya?' }] },
  hindi: { who: 'Couple', asks: [{ q: 'इस महीने पिछले महीने से ज़्यादा खर्च क्यों हुआ और क्या कम कर सकते हैं?' }] },
  marathi: { who: 'Freelancer', asks: [{ q: 'या महिन्यात किती खर्च झाला आणि किती वाचवता येईल?' }] },
  weekend: { who: 'Freelancer', asks: [{ q: 'Do I spend more on weekends or weekdays?' }, { q: 'and at what time of day do I waste the most?' }] },
  groceries: { who: 'Couple', asks: [{ q: 'Am I spending too much on groceries? How do I cut it without eating worse?' }] },
  // Seen on the real screen, and kept aside too.
  remind: { who: 'Salaried', asks: [{ q: 'remind me to cancel netflix on 8 january' }] },
  rate: { who: 'Salaried', asks: [{ q: 'what is a good FD rate right now?' }] },
  boat: { who: 'Salaried', asks: [{ q: 'where can I get a boat airdopes 141 cheapest?' }] },
  concert: { who: 'Salaried', asks: [{ q: 'मुझे कॉन्सर्ट के लिए 3000 खर्च करने हैं 31 को' }] },
  // Written after the last change to the answers, half of them in Hindi and Marathi.
  hiBill: { who: 'Couple', asks: [{ q: 'मेरा कार्ड का बिल कितना है और कब भरना है?' }] },
  mrShop: { who: 'Freelancer', asks: [{ q: 'शॉपिंगवर जास्त खर्च होतोय का?' }] },
  hiBroke: { who: 'Deep', asks: [{ q: 'महीने के आखिर में पैसे क्यों नहीं बचते, क्या करूँ?' }] },
  romanPlan: { who: 'Student', asks: [{ q: 'next month ke liye simple plan bana do' }] },
  bills: { who: 'Salaried', asks: [{ q: 'What bills are coming up before 10 January?' }] },
  mrSave: { who: 'Couple', asks: [{ q: 'पैसे कुठे वाचवता येतील?' }] },
  start: { who: 'Freelancer', asks: [{ q: 'I want to save 10000 a month, where do I start?' }] },
  hiFridge: { who: 'Salaried', asks: [{ q: 'क्या मैं 15000 का फ्रिज ले सकता हूँ?' }] },
  mrCard: { who: 'Couple', asks: [{ q: 'माझं कार्डचं बिल पूर्ण भरू का किमान?' }] },
  hiEat: { who: 'Salaried', asks: [{ q: 'बाहर खाने पर कितना खर्च हुआ?' }] },
  mrWhere: { who: 'Student', asks: [{ q: 'माझे पैसे कुठे जातात?' }] },
  hiGoa: { who: 'Salaried', asks: [{ q: 'गोवा के लिए हर महीने कितना बचाना होगा?' }] },
  // Kept aside while answers were being improved, to see whether what was fixed holds for other questions.
  eatout: { who: 'Salaried', asks: [{ q: 'Do I order from Swiggy or Zomato more, and how much each?' }] },
  upi: { who: 'Student', asks: [{ q: 'I do so many tiny UPI payments. How much do they add up to?' }] },
  shopping: { who: 'Freelancer', asks: [{ q: 'online shopping pe kitna gaya aur kya usme kuch bachta hai?' }] },
  afford: { who: 'Salaried', asks: [{ q: 'Can I afford headphones for 8000 this month?' }] },
  cards: { who: 'Salaried', asks: [{ q: 'Is using my credit card for everything a bad idea?' }] },
  months: { who: 'Salaried', asks: [{ q: 'October vs November, which month was worse and why?' }] },
  kirana: { who: 'Couple', asks: [{ q: 'किराने पर इस महीने कितना गया और कहाँ सबसे ज़्यादा?' }] },
  marathiPlan: { who: 'Deep', asks: [{ q: 'पुढच्या महिन्यात पैसे पुरतील का? काय कमी करू?' }] },
  goal: { who: 'Salaried', asks: [{ q: 'Will I reach my Goa goal on time? What if I put in 5000 extra?' }] },
  // What an outside reviewer broke: short second questions, and questions that mix a meaning with their own money.
  splitMore: { who: 'Salaried', asks: [{ q: 'Split my last Uber with 3 friends', facts: [['60']] }, { q: 'we also paid 90 for parking', facts: [['82.50']] }, { q: 'make it 5 people', facts: [['66']] }] },
  cardMore: { who: 'Deep', asks: [{ q: 'Which card should I use on Amazon?' }, { q: 'and for Swiggy?' }] },
  sipGoa: { who: 'Salaried', asks: [{ q: 'If I invest ₹2000 every month for 3 years how much will I put in and is that enough for my Goa trip?', facts: [['72,000']] }, { q: 'What is SIP in simple words? Can I lose money?' }] },
  hiLeft: { who: 'Salaried', asks: [{ q: 'इस महीने बिल के बाद मैं और कितना खर्च कर सकता हूँ?', facts: [['9,095']] }] },
  wantSave: { who: 'Deep', asks: [{ q: 'Plan January for me, I want to save ₹10,000', facts: [['18,160', '10,000']] }] },

  // `npm run judge every` runs these, and `npm run judge nothers trick` only those kinds.
  ...Object.fromEntries(questions.map((x) => [x.id, { who: x.who, kind: x.kind, asks: x.turns }])),
};
