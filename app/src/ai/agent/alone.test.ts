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
  // What they did, and what they want changed. Hindi typed in English letters is answered in them.
  [['yaar metro mein iss mahine kitne paise gaye'], /₹600\*\* is mahine Metro par/], [['yaar metro mein iss mahine kitne paise gaye', 'aur zomato'], /is mahine Zomato par/], [['ya mahinyat kiti kharch zala'], /₹14,260\*\* ya mahinyat kharch/], [['mausam kaisa hai aaj'], /nahi dekh sakti/],
  [['maine na kal doston ke saath bahar khaya tha, 650 maine pay kiya tha, wo add karna zara'], /25 December ke kharch mein khan[ae] ke ₹650/],
  [['That last Uber ride was 250, please correct it'], /Uber is ₹250 now, not ₹259/],
  [['Can you set my shopping budget to 3000 a month?'], /Shopping is ₹3,000 a month now/],
  [['Paid 160 cash for an auto to work', 'Sorry it was 180, not 160'], /Auto is ₹180 now, not ₹160/],
  [['Paid 160 cash for an auto to work', 'Sorry it was 180, not 160', 'Actually don\u2019t add it, my office paid'], /Removed Auto, ₹180/],
  [['Log 350 for lunch at Vaishali today', 'Can you put that under food?'], /is under Food/],
  [['Delete my most recent Swiggy payment'], /came from your bank, so I don’t take it out/],
  [['kal chai pe 40 diye the add kar de'], /25 December ke kharch mein chai ke ₹40 jod diye$/],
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
  [['Is my credit card bill paid or do I still owe something?', 'When\u2019s the due date?'], /5 January.*₹6,320 is due/],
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
  [['EMI aur SIP mein kya difference hai?'], /^\*\*EMI kisi.*SIP yani/s],
  [['What is a SIP?'], /fixed amount that goes into a mutual fund/], [['SIP or FD, which is better?'], /By when you need it/], [['FD क्या है?'], /फिक्स्ड डिपॉज़िट/],
  // Spoken Hinglish, Hindi and Marathi. What never left the account isn't written down, and a shared bill isn't theirs alone.
  [['I almost paid 850 for shoes today but put them back, please count that as a skip'], /Skipped shoes, ₹850/], [['I almost paid 850 for shoes today but put them back, please count that as a skip', 'How much have I saved by skipping shopping now'], /₹2,072/],
  [['I almost paid 850 for shoes today but put them back, please count that as a skip', 'How much is left for shopping?'], /₹1,650/], [['aaj 600 ka pizza nahi mangaya'], /[Pp]izza nahi liya, ₹600 bache/],
  [['आज जेवणाचे 900 रुपये मी भरले तिघांत वाटून दे'], /₹300/], [['आज जेवणाचे 900 रुपये मी भरले तिघांत वाटून दे', 'बाकी दोघांकडून किती येणार मला'], /₹600/], [['kal ki 480 wali mithai hum chaar logon mein split kar de', 'ab mera share kitna hai'], /₹120/],
  [['sbi card ka bill kitna bana hai iss baar', 'last date kya hai iski'], /^\*\*5/], [['sbi card ka bill kitna bana hai iss baar', 'sirf minimum bharu toh kya hoga'], /₹6,000.*₹320/], [['माझ्या क्रेडिट कार्डचं किती भरायचंय आता', 'कधीपर्यंत'], /5 जानेवारी/],
  [['How much did I pay for the headphones from Croma last month', 'Which card did I use for that'], /HDFC card.*₹3,499.*6 November/], [['How much did I pay for the headphones from Croma last month', 'Which card did I use for that', 'Is that bill settled'], /Nothing is owed on your HDFC card/],
  [['गोवा जाने के लिए अभी कितने पैसे और जोड़ने हैं', 'हर महीने कितना अलग रखूँ'], /₹7,500/], [['गोव्याच्या ट्रिपसाठी आतापर्यंत किती जमले'], /^\*\*₹9,250/], [['गोव्याच्या ट्रिपसाठी आतापर्यंत किती जमले', 'अजून किती कमी पडतायत'], /^\*\*₹13,250/],
  [['goa ke liye ab tak kitna jod liya apne', 'target kitne ka rakha tha'], /^\*\*₹22,500/], [['goa ke liye ab tak kitna jod liya apne', 'kitne din aur hain'], /53/],
  [['या आठवड्यात माझा किती खर्च झालाय', 'त्यात खाण्यावर किती'], /₹1,121/], [['इस हफ़्ते आने जाने में कितने रुपये लगे मेरे'], /₹439/], [['इस हफ़्ते आने जाने में कितने रुपये लगे मेरे', 'और उसके पिछले हफ़्ते में', 'दोनों में कितना फ़र्क है'], /₹301/],
  [['iss month shopping ki limit 3500 kar do na', 'ab aur kitne ki shopping kar sakti hu'], /₹1,150/], [['bhai is week swiggy se kitni baar mangaya', 'last week kitni baar', 'sabse mehenga wala kitne ka tha'], /₹510/],
  [['kal blinkit ka bill kitne ka tha re', 'aur mithai wale ko kitna diya tha'], /₹480/], [['How much is going out every month for music and cloud storage together'], /₹249/], [['What if I drop just the music plan'], /₹119/],
  [['bhai iss mahine ek hazaar aur bachane hain kahan se cut karun'], /₹1,000.*₹1,650/], [['bhai iss mahine ek hazaar aur bachane hain kahan se cut karun', 'sirf bahar ka khana band karun toh ho jayega'], /₹840.*₹160/], [['मला या महिन्यात आणखी पाचशे रुपये वाचवायचेत काय करू'], /₹500.*₹1,150/],
  [['auto ke 90 diye the subah add mat karna bas pooch raha hu travel mein kitni jagah hai'], /₹800/], [['Should I book a cab for 950 tonight'], /₹815.*₹665.*₹150/],
  [['इस महीने ज़ोमैटो से कितनी बार खाना मँगाया है मैंने', 'आखिरी बार कब मँगाया था', 'कितने का था वो'], /₹330.*24 दिसंबर/], [['मेरे कौन कौन से पैसे हर महीने अपने आप कटते हैं'], /₹7,998/], [['माझ्या बँकेत शिल्लक किती आहे', 'त्यातले किती निर्धास्तपणे वापरू शकतो'], /₹4,190/],
  [['bhai 275 ka dosa khaya aaj note kar le', 'arre 257 tha amount sahi kar de', 'rehne de yaar wo entry hata de'], /₹257/], [['bhai 275 ka dosa khaya aaj note kar le', 'ab aaj ka total bol'], /₹275/],
];
test('the demo answers what people really ask, with no AI', async () => {
  const wrong: string[] = [];
  for (const [questions, want] of ROWS) { const got = await last(questions); if (!want.test(got)) wrong.push(`${questions.join(' > ')}\n   ${got}`); }
  assert.deepEqual(wrong, []);
});
