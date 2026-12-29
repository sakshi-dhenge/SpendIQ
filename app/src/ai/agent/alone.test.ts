import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import { server, watch } from './pretend.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { useStore } = await import('../../state/store.ts');

/**
 * What the public demo answers, with no AI behind it. Each row is one conversation about the sample month, and what the last
 * answer has to say. They came from people who had never seen the app.
 */
const NOW = new Date(DEMO_NOW);
const start = () => useStore.setState({ categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, goal: seedGoal, profile: seedProfile, told: seedTold, choices: {}, demo: true, demoClock: DEMO_NOW, ready: true } as never);
async function last(questions: string[]) {
  start();
  server.mode = 'mock';
  const talk = newTalk();
  const ledger = () => ({ ...useStore.getState(), watches: [] }) as never;
  let out = '';
  for (const q of questions) {
    const { turn } = await watch((on, signal) => agentFor({ talk, lang: 'en-IN', ai: false, ledger, now: () => NOW })(q, on, signal));
    const done = turn!.cards.flatMap((c) => (c.is === 'done' ? [c.line] : []));
    const answer = turn!.cards.flatMap((c) => (c.is === 'answer' ? [c.a.headline, ...(c.a.plan ? ['PLAN'] : [])] : []));
    out = [turn!.say, ...done, ...answer].join(' | ');
  }
  return out;
}

const ROWS: [string[], RegExp][] = [
  // What they did, and what they want changed.
  [['maine na kal doston ke saath bahar khaya tha, 650 maine pay kiya tha, wo add karna zara'], /₹650 for Food on 25 December/],
  [['That last Uber ride was 250, please correct it'], /Uber is ₹250 now, not ₹259/],
  [['Can you set my shopping budget to 3000 a month?'], /Shopping is ₹3,000 a month now/],
  [['Paid 160 cash for an auto to work', 'Sorry it was 180, not 160'], /Auto is ₹180 now, not ₹160/],
  [['Paid 160 cash for an auto to work', 'Sorry it was 180, not 160', 'Actually don\u2019t add it, my office paid'], /Removed Auto, ₹180/],
  [['Log 350 for lunch at Vaishali today', 'Can you put that under food?'], /is under Food/],
  [['Delete my most recent Swiggy payment'], /came from your bank, so I don’t take it out/],
  [['kal chai pe 40 diye the add kar de'], /Added ₹40 for chai on 25 December$/],
  [['Set my food budget to 7000', 'undo it'], /Taken back: Food is ₹7,000/],
  // What only sounds like something to buy.
  [['I covered dinner, 1200 for me and two friends. How much do they each owe me?'], /₹400/],
  [['Riya owes me 450 for lunch, can you keep track of that?'], /can’t keep track of what others owe you/],
  [['Send 500 rupees to Aman on UPI'], /never send money/],
  [['Is food over 9000?'], /₹840/],
  // Money that was spent, by card, by day and by shop.
  [['How much of this month\u2019s spend was on my credit card?'], /₹980.*BigBasket ₹580, Zepto ₹400/],
  [['What did I spend between 20 and 25 December?'], /₹3,360/],
  [['How much did I spend yesterday?', 'And the day before that?'], /₹730/],
  [['How much did I spend last weekend?', 'Was that more than the weekend before?'], /₹420.*less/],
  [['या महिन्यात किराण्यावर किती खर्च झाला?', 'मागच्या महिन्यात किती झाला होता?'], /₹4,440/],
  [['How much did I spend on Swiggy?', 'Same for Zomato please', 'And both together?'], /₹2,731/],
  [['Which shop got the most money from me this month?', 'How many times did I pay them?'], /6 payments.*Swiggy/],
  [['Show my grocery spending for the last 7 days', 'Which store was the biggest chunk?'], /Blinkit got the most/],
  [['Uber ka last payment kitne ka tha?'], /₹259.*23 December/],
  [['What\u2019s the biggest UPI payment I\u2019ve made this month?'], /₹951/],
  // What is still to come, and what is left.
  [['Is my credit card bill paid or do I still owe something?', 'When\u2019s the due date?'], /₹6,320 of it is due on 5 January/],
  [['Any bills due before New Year?'], /₹299.*due by 31 December.*₹6,320.*5 January/],
  [['What subscriptions am I still paying for?'], /₹1,748/],
  [['What subscriptions am I still paying for?', 'How much do those cost me in a year?'], /₹20,976/],
  [['Which budgets have I crossed already?'], /None of your budgets is over/],
  [['How much money is in my bank account?', 'So how much of that can I actually spend?'], /₹4,190/],
  [['It\u2019s nearly the end of the month, can you just tell me where most of my money went and how much I\u2019ve still got to play with?'], /₹14,260.*₹4,190/s],
  [['माझ्याकडे अजून किती पैसे उरलेत?'], /₹4,190/], [['या महिन्यात किती उरतील?'], /₹4,190/],
  [['Can I order dinner?'], /^Yes, up to \*\*₹840/],
  // The goal.
  [['What am I saving for again?'], /₹13,250/],
  [['What am I saving for again?', 'How much more do I need?', 'What if I put in another 2000 today?'], /₹11,250/],
  [['I want to go to Goa in March, help me save 15000 by then'], /₹15,000 would cover all of it/],
  // Who she is, and what she can’t do.
  [['Hey Savvy, who am I talking to?'], /I’m Savvy/], [['What can I ask you without connecting my bank?'], /I’m Savvy/],
  [['Are you seeing my real payments right now?'], /These payments are invented/], [['How do you know what I spent?'], /These payments are invented/],
  [['Can you check if my train to Mumbai is running late?'], /can’t look that up/], [['No, leave it as it is'], /Nothing was changed/],
  // Before they pay, a price with no verb asks what it would leave.
  [['Biryani, paanch sau'], /PLAN/], [['chai 20'], /Added ₹20/],
  // A second set of people, and the answers that had been about something else.
  [['How much do I still owe on my HDFC card?'], /Nothing is owed on your HDFC card.*₹3,499, is paid/], [['How much do I still owe on my HDFC card?', 'And the SBI one?'], /₹8,460.*SBI card/],
  [['What\u2019s my available credit limit on SBI?'], /₹91,540/], [['What\u2019s the minimum due on my SBI credit card?'], /₹320.*₹6,320/],
  [['How much did I charge to my SBI card after the last statement?'], /₹2,140/], [['How much did I spend on my SBI card this month?'], /₹980/],
  [['How much would be left in my bank after I pay the card?'], /₹24,270/], [['jo bank mein pada hai usmein se card ka pura paisa side mein rakh ke kitna bachega'], /₹24,270/],
  [['Which subscriptions have already been charged this month?'], /₹1,449.*Video streaming/], [['Which subscriptions have already been charged this month?', 'How much was the gym alone?'], /₹1,200/],
  [['How much did I save by skipping things this month?', 'How much of that was food?'], /₹1,028/],
  [['If I cut my shopping budget to 2500 how much will I have left?'], /₹150.*stays ₹4,000/],
  [['Set my travel budget to 3200', 'Actually make that 2800', 'How much is my travel budget?'], /the budget is ₹2,800/],
  [['Raise my food budget by 500 rupees'], /Food is ₹6,500 a month now/], [['Increase groceries limit by 10%'], /Groceries is ₹5,500/],
  [['Add 300 for petrol on 23 December'], /₹300 for petrol on 23 December/], [['Add 300 for petrol on 23 December', 'How much went on travel on 23 December?'], /₹559/],
  [['I bought shoes for 900 on Monday'], /₹900 for shoes on 21 December/],
  [['Log yesterday\u2019s dinner for 460, actually sorry, it was 640'], /₹640 for dinner on 25 December/],
  [['Log 200 for lunch', 'Add 70 for an auto', 'Delete the lunch entry'], /Removed Lunch, ₹200/], [['Log 200 for lunch', 'Add 70 for an auto', 'Delete the lunch entry', 'What did I spend today?'], /₹70/],
  [['swiggy aur zomato mila ke kitna gaya is mahine', 'dono mein zyada kisko diya'], /₹931.*Swiggy/],
  [['Remind me on January 3 to pay my credit card bill'], /^ \| Pay my credit card bill$/], [['Please remind me tomorrow evening to buy milk'], /Buy milk/],
  [['Pay my electricity bill for me now'], /never send money/],
  [['बैंक में कितने पैसे बचे हैं और महीने के आखिर तक कितना खर्च कर सकती हूँ?'], /₹32,730.*₹4,190/s],
  [['फोन की ईएमआई कितनी है और अगली किस तारीख को कटेगी?'], /₹2,400.*7 जनवरी/],
  [['Give me a quick breakdown of December so far'], /₹14,260.*Food/],
  [['EMI aur SIP mein kya difference hai?'], /splits a price.*mutual fund/s],
  [['What is a SIP?'], /fixed amount that goes into a mutual fund/], [['SIP or FD, which is better?'], /By when you need it/], [['FD क्या है?'], /फिक्स्ड डिपॉज़िट/],
];
test('the demo answers what people really ask, with no AI', async () => {
  const wrong: string[] = [];
  for (const [questions, want] of ROWS) { const got = await last(questions); if (!want.test(got)) wrong.push(`${questions.join(' > ')}\n   ${got}`); }
  assert.deepEqual(wrong, []);
});
