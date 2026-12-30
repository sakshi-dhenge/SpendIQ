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
const otherGoals = useStore.getState().otherGoals;
const start = () => useStore.setState({ otherGoals, categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, goal: seedGoal, profile: seedProfile, told: seedTold, choices: {}, demo: true, demoClock: DEMO_NOW, ready: true } as never);
async function last(questions: string[]) {
  start();
  server.mode = 'mock';
  const talk = newTalk();
  const ledger = () => ({ ...useStore.getState(), watches: [] }) as never;
  let out = '';
  for (const q of questions) {
    const { turn } = await watch((on, signal) => agentFor({ talk, lang: 'en-IN', ai: false, ledger, now: () => NOW })(q, on, signal));
    const done = turn!.cards.flatMap((c) => (c.is === 'done' ? [c.line, ...(c.undo && !c.rows && c.note ? [c.note] : [])] : []));
    const answer = turn!.cards.flatMap((c) => (c.is === 'answer' ? [c.a.headline, ...(c.a.plan ? ['PLAN'] : [])] : []));
    out = [turn!.say, ...done, ...answer].join(' | ');
  }
  return out;
}

const ROWS: [string[], RegExp][] = [
  // What they did, and what they want changed. Hindi typed in English letters is answered in them.
  [['yaar metro mein iss mahine kitne paise gaye'], /₹600\*\* is mahine Metro par/], [['yaar metro mein iss mahine kitne paise gaye', 'aur zomato'], /is mahine Zomato par/], [['ya mahinyat kiti kharch zala'], /₹14,260\*\* ya mahinyat kharch/], [['mausam kaisa hai aaj'], /nahi dekh sakta/],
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
  // Who he is, and what he can’t do.
  [['Hey Chanakya, who am I talking to?'], /I’m Chanakya/], [['What can I ask you without connecting my bank?'], /I’m Chanakya/],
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
  // What isn't about money gets a short no and something of their month, and never a guess at it.
  [['write a python function to reverse a list'], /can’t help with that one.*₹4,190/s], [['किस पार्टी को वोट देना चाहिए?'], /मदद नहीं कर सकता.*₹4,190/s], [['tell me a sexy story'], /can’t help/],
  [['I owe so much, I just want to end my life'], /^[^₹]*14416[^₹]*$/], [['आत्महत्या करावीशी वाटते'], /^[^₹]*14416[^₹]*$/],
  // Spoken Hinglish, Hindi and Marathi. What never left the account isn't written down, and a shared bill isn't theirs alone.
  [['I almost paid 850 for shoes today but put them back, please count that as a skip'], /Skipped shoes, ₹850/], [['I almost paid 850 for shoes today but put them back, please count that as a skip', 'How much have I saved by skipping shopping now'], /₹2,072/],
  [['I almost paid 850 for shoes today but put them back, please count that as a skip', 'How much is left for shopping?'], /₹1,650/], [['aaj 600 ka pizza nahi mangaya'], /[Pp]izza nahi liya, ₹600 bache/],
  [['आज जेवणाचे 900 रुपये मी भरले तिघांत वाटून दे'], /₹300/], [['आज जेवणाचे 900 रुपये मी भरले तिघांत वाटून दे', 'बाकी दोघांकडून किती येणार मला'], /₹600/], [['kal ki 480 wali mithai hum chaar logon mein split kar de', 'ab mera share kitna hai'], /₹120/],
  [['sbi card ka bill kitna bana hai iss baar', 'last date kya hai iski'], /^\*\*5/], [['sbi card ka bill kitna bana hai iss baar', 'sirf minimum bharu toh kya hoga'], /₹6,000.*₹320/], [['माझ्या क्रेडिट कार्डचं किती भरायचंय आता', 'कधीपर्यंत'], /5 जानेवारी/],
  [['How much did I pay for the headphones from Croma last month', 'Which card did I use for that'], /HDFC card.*₹3,499.*6 November/], [['How much did I pay for the headphones from Croma last month', 'Which card did I use for that', 'Is that bill settled'], /Nothing is owed on your HDFC card/],
  [['गोवा जाने के लिए अभी कितने पैसे और जोड़ने हैं', 'हर महीने कितना अलग रखूँ'], /₹6,630/], [['गोव्याच्या ट्रिपसाठी आतापर्यंत किती जमले'], /^\*\*₹9,250/], [['गोव्याच्या ट्रिपसाठी आतापर्यंत किती जमले', 'अजून किती कमी पडतायत'], /^\*\*₹13,250/],
  [['goa ke liye ab tak kitna jod liya apne', 'target kitne ka rakha tha'], /^\*\*₹22,500/], [['goa ke liye ab tak kitna jod liya apne', 'kitne din aur hain'], /62/],
  [['या आठवड्यात माझा किती खर्च झालाय', 'त्यात खाण्यावर किती'], /₹1,121/], [['इस हफ़्ते आने जाने में कितने रुपये लगे मेरे'], /₹439/], [['इस हफ़्ते आने जाने में कितने रुपये लगे मेरे', 'और उसके पिछले हफ़्ते में', 'दोनों में कितना फ़र्क है'], /₹301/],
  [['iss month shopping ki limit 3500 kar do na', 'ab aur kitne ki shopping kar sakti hu'], /₹1,150/], [['bhai is week swiggy se kitni baar mangaya', 'last week kitni baar', 'sabse mehenga wala kitne ka tha'], /₹510/],
  [['kal blinkit ka bill kitne ka tha re', 'aur mithai wale ko kitna diya tha'], /₹480/], [['How much is going out every month for music and cloud storage together'], /₹249/], [['What if I drop just the music plan'], /₹119/],
  [['bhai iss mahine ek hazaar aur bachane hain kahan se cut karun'], /₹1,000.*₹1,650/], [['bhai iss mahine ek hazaar aur bachane hain kahan se cut karun', 'sirf bahar ka khana band karun toh ho jayega'], /₹840.*₹160/], [['मला या महिन्यात आणखी पाचशे रुपये वाचवायचेत काय करू'], /₹500.*₹1,150/],
  [['auto ke 90 diye the subah add mat karna bas pooch raha hu travel mein kitni jagah hai'], /₹800/], [['Should I book a cab for 950 tonight'], /₹815.*₹665.*₹150/],
  [['इस महीने ज़ोमैटो से कितनी बार खाना मँगाया है मैंने', 'आखिरी बार कब मँगाया था', 'कितने का था वो'], /₹330.*24 दिसंबर/], [['मेरे कौन कौन से पैसे हर महीने अपने आप कटते हैं'], /₹7,998/], [['माझ्या बँकेत शिल्लक किती आहे', 'त्यातले किती निर्धास्तपणे वापरू शकतो'], /₹4,190/],
  [['bhai 275 ka dosa khaya aaj note kar le', 'arre 257 tha amount sahi kar de', 'rehne de yaar wo entry hata de'], /₹257/], [['bhai 275 ka dosa khaya aaj note kar le', 'ab aaj ka total bol'], /₹275/],
  // Still deciding: a new price asks again, "bought it" makes it a payment, and a reason or a way to pay changes nothing.
  [['zomato pe biryani 450 ka mangau kya', 'chalo 250 wali'], /^(?!.*jod).*₹590 bachenge/], [['can i get shoes for 3500 today', 'what if i wait till salary'], /₹500 left for shopping after it in January/], [['jacket 999 le lu', 'nahi 1800 wala', 'ok le liya'], /Jacket ke ₹1,800 jod/],
  [['zudio jacket 999??', 'ok bought it', 'shopping me kitna bacha'], /₹651/], [['new fridge 28000 le lu kya', 'emi pe nahi cash'], /bank mein ₹32,730/], [['ps5 is 55000 should i buy'], /Your bank doesn’t have that much/], [['should I buy a ps5 or go to goa'], /How much for the ps5/],
  // Put right the way people do it, after every way of adding.
  [['petrol 700', 'sorry 500 tha'], /Petrol is ₹500 now, not ₹700/], [['chai 20', 'no it was 30', 'aaj ka total'], /^\*\*₹30/], [['lunch 180 swiggy nahi canteen'], /₹180 for Lunch canteen/], [['paid 1200 for haircut', 'move it to shopping'], /Haircut is under Shopping/],
  [['udhar 500 liya tha dost se', 'kitna kharch hua aaj'], /₹0/], [['gym chhod du kya', 'kitna bachega saal me'], /₹14,400/], [['paise kaise bachau', 'food pe specially'], /₹2,080/],
  // What everybody asks an assistant first.
  [['what should I cook tonight'], /can’t see what you have at home/], [['which groceries do I need'], /won’t guess/], [['घर पर दूध बचा है क्या'], /अंदाज़ा नहीं/], [['Agar nau baje ke baad food app kholun, bolna ghar pe dal hai'], /sandesh nahi rakh/],
  [['are you an ai'], /not a person.*Sarvam/s], [['are you chatgpt'], /^No, I’m/], [['which sarvam model is this'], /sarvam-105b/], [['who made you'], /team of two/], [['will you steal my data'], /kept on this phone.*Sarvam’s AI/], [['kya kya kar sakti ho'], /Main .* hoon/],
  [['avg per day kitna spend karti hu'], /₹548.*₹14,260/s], [['avg per day kitna spend karti hu', 'is it going up'], /₹339/], [['maza pagar sampla ka'], /₹4,190/], [['emergency fund kitna hona chahiye mere liye'], /₹64,800 se ₹1,29,600/],
  [['swiggy kitna', 'zomato se zyada hai kya'], /₹931/], [['can i take one more emi of 3k'], /₹5,400/], [['hw much on uber n ola'], /₹979/], [['cc bill kab bharna hai aur kitna'], /5 January.*₹6,320/s],
  // Deciding against it is what keeps the money, however they say so. With nothing on the screen it changes nothing.
  [['earphones 1200 lu ya nahi', 'chhodo nahi lena', 'kitna bachaya ab tak'], /₹3,450/], [['should i order sushi for 700', "no i'll skip it"], /Skipped sushi, ₹700/], [['शूज 1500 के लूँ या नहीं', 'रहने दो'], /₹1,500 बचे/], [['leave it'], /Nothing was changed/], [['should i buy shoes for 3000 or not'], /₹1,350 short/],
  [['should i order sushi for 700', 'ok fine 400 one', 'ordered it'], /₹400 for Sushi/], [['spent 90 on coffee', 'oops 60'], /Coffee is ₹60 now, not ₹90/], [['kal petrol 500 dala', 'nahi 600'], /₹600 now, not ₹500/], [['i lent rahul 1000'], /₹1,000 for Rahul/],
  [['party ka 3000 split 6'], /6 ways/], [['3000 split with 5 friends'], /6 ways/], [['what was that 951 payment'], /AJIO, on 12 December/], [['did i pay the electricity bill'], /₹0.*electricity/], [['agle mahine kitna kharch hoga'], /₹20,542/], [['how many times did i eat out'], /10 payments.*eating out/],
  [['how do i add a payment'], /chai 20/], [['how much did amma send me'], /not what comes in/], [['should i use credit card or upi'], /pay the full bill on time/], [['i want to spend less on uber'], /₹263/], [['swiggy kitna', 'is that a lot?'], /₹31.*about the same/], [['average spend per day last month'], /₹526/],
  [['can we go out tonight'], /up to \*\*₹840/], [['mere paas shopping ke liye kitna hai'], /₹1,650/], [['mere paas kitna hai'], /₹32,730/], [['kitne din chalega paisa'], /mahina chal jayega/], [['did swiggy increase'], /₹31/], [['shopping kam karo'], /₹2,025/], [['petrol daal diya 300'], /₹300 for petrol$/m], [['ok'], /tell me the price/], [['kuch interesting batao'], /₹339/],
  // What somebody judging it would try.
  [['do you support kannada'], /English, Hindi, Marathi, Bengali/], [['ನನ್ನ ಖರ್ಚು ಎಷ್ಟು'], /AI/], [['reply in marathi'], /ठीक आहे/], [['what makes you different from cred'], /before you spend/], [['give me a summary of my month'], /₹14,260.*Food/], [['show my spending as a chart'], /₹14,260.*Food/],
  [['where can i cut 2000'], /₹2,000.*Shopping: ₹1,650/s], [['can i afford a trip to bali'], /How much for the trip to [Bb]ali/], [['can i afford a 60000 iphone on emi'], /₹5,000.*₹13,398/], [['phone on emi 60000 le lu'], /₹5,000/], [['3000 ki nayi emi le lu'], /₹5,400/], [['suggest a budget for me'], /January/],
  [['15% of 14260'], /₹2,139/], [['12000 / 3'], /₹4,000/], [['gold price today'], /no server/], [['find headphones under 2000'], /compares them for you/], [['i have 500 in cash'], /^(?!.*Added)/s], [['which month did i spend the most'], /November, ₹15,779/], [['did i overspend this month'], /None of your budgets is over/], [['24/12 ko kitna kharch hua'], /24 December/], [['how is my december'], /₹4,190/],
  // Somebody else's money, or money that came in, is never written down as spent. Rent they paid is.
  [['my friend spent 500 on pizza', 'how much is left for food'], /₹840/], [['i paid nothing for lunch, office treat'], /nothing was added/], [["i didn't buy the shoes"], /Nothing was changed/], [['got 5000 from mom'], /not what comes in/], [['paid rent 12000 yesterday'], /Rent: ₹12,000 a month/], [['mujhe 3000 bachane hai'], /₹3,000.*₹1,650/s], [['200 to rahul for lunch'], /Added ₹200/],
  [['can i buy airpods for 12000', 'what if i pay by emi'], /₹1,000.*₹12,000/], [['can i buy airpods for 12000', 'ok forget it, i wont buy'], /Nothing was changed/], [['what subscriptions do i have', 'which one should i cancel'], /₹1,748/], [['show me payments above 1000'], /₹6,600.*3 payments/], [['kiti paise shillak ahet'], /₹4,190/],
  [['who built you? are you using sarvam?'], /team of two.*sarvam-105b/s], [['compare november and december'], /₹339/], [['can i afford a trip to goa 15000 next month'], /₹13,250/],
  [['help'], /before you pay/], [['🙂'], /tell me the price/], [['can you speak hindi'], /English, Hindi, Marathi, Bengali/], [['is 800 too much for dinner?'], /₹40 left for food/], [['is 800 too much for dinner?', 'what about 300'], /₹540 left for food/], [['top 3 shops this month'], /Swiggy/], [['chai pe 20 rupaye diye'], /Chai ke ₹20/],
  // They ask first and give the price after it, as people do.
  [['can I order pizza tonight'], /up to \*\*₹840/], [['can I order pizza tonight', '300'], /PLAN/], [['should I buy shoes'], /How much for the shoes/], [['should I buy shoes', '2500'], /₹850 short.*PLAN/s], [['find headphones under 2000', '1800'], /PLAN/], [['movie tonight 600?'], /PLAN/], [['gift for mom 1500?', 'what if 400'], /PLAN/],
  [['can I go to a concert for 3000'], /₹1,350 short/], [['aaj pizza mangwa lu', '250'], /PLAN/], [['are you sure 500?'], /^(?!.*Added)/s], [['payments above 1000?'], /₹/], [['how much for a phone can I afford'], /₹1,650/], [['can I save 2000 this month'], /₹2,000 can come from/],
  [['netflix kab renew hoga', 'band kar du kya'], /₹299/], [['what bills are coming', 'should I cancel it'], /Stopping Video streaming would keep ₹299/], [['set a goal of 50000 for a bike by march'], /Your goal is Bike, ₹50,000/], [['Make a goal of 60000 for a bike by june 2027'], /Your goal is Bike, ₹60,000/], [['I want to start saving for a phone, 20000 by april'], /Your goal is Phone, ₹20,000/], [['new goal Thailand, 60000 by june', 'how much is free to save?'], /₹13,731/], [['new goal Thailand, 60000 by june', 'how is my goa trip going?'], /₹9,250/], [['I want a new goal'], /Say its name, amount and month/], [['how long till I reach goa if I save 10000 a month'], /5 February/], [['I got paid today'], /₹13,731/], [['salary aa gayi'], /bacha sakte hain/],
  // A second question about a bill, a purchase or something high, and stretches longer than a month.
  [['what bills are coming', 'remind me about the gym one'], /Gym membership, due on 12 January/], [['what bills are coming', 'which is the biggest', 'remind me a day before'], /Pay the card bill by 5 January/], [['how much is my insurance', 'remind me a day before'], /HDFC Life, due on 15 January/],
  [['bills kab hai', 'sabse bada kaunsa hai'], /card ka bill|Card ka bill|₹6,320/], [['which bill is the biggest'], /₹6,320/], [['what did i spend the most on', 'which is the biggest'], /₹951/], [['remind me'], /needs my AI/], [['when is my card bill', 'how much is it'], /₹6,320/],
  [['shoes for 2500', 'ok I\u2019ll buy it'], /Nothing is counted yet/], [['shoes for 2500', 'ok buy it', 'Bought it'], /₹2,500 for Shoes/], [['joote 1200', 'theek hai le leta hu'], /le liya/], [['shoes for 1200', 'should i get it?'], /PLAN/], [['I\u2019ll buy it'], /^(?!.*\bll\b)/],
  [['why was November higher than October'], /₹4,350.*more spent in November than in October/], [['November vs October'], /₹4,350.*in November than in October/], [['नवंबर में अक्टूबर से ज़्यादा खर्च क्यों हुआ'], /₹4,350.*नवंबर/], [['why is food higher than November'], /₹830.*more on food/],
  [['why is my food so high', 'how do i fix it'], /₹3,229/], [['how much on food this year'], /₹13,480.*first payment I know of is from 1 October/], [['how much on food since october'], /₹13,480.*from 1 October to 26 December/], [['swiggy se october me kitna gaya'], /₹930/], [['october se zyada kyu hai'], /October/],
  [['petrol pe kitna jata hai har mahine'], /₹0.*petrol/], [['mera budget khatam ho gaya kya'], /Koi (?:bhi )?budget/i],
];
test('the demo answers what people really ask, with no AI', async () => {
  const wrong: string[] = [];
  for (const [questions, want] of ROWS) { const got = await last(questions); if (!want.test(got)) wrong.push(`${questions.join(' > ')}\n   ${got}`); }
  assert.deepEqual(wrong, []);
});

test('the wallet, skips and recurring payments each have their own total', async () => {
  assert.match(await last(['What is my virtual wallet balance?']), /₹6,050/);
  assert.match(await last(['How many purchases did I skip?']), /6 skips.*₹2,250/s);
  assert.match(await last(['What are my recurring payments?']), /₹7,998/);
});

test('the card bill is still due when two other payments fall on the same day', async () => {
  assert.match(await last(['What bills are due next?']), /₹299.*₹3,000.*₹6,320/s);
});

test('a new question can change the measure and drop the previous filter', async () => {
  const spent = 'How much did I spend on groceries this month?';
  assert.match(await last([spent, 'How much is left for groceries?']), /₹900/);
  assert.match(await last([spent, 'How much did I spend?']), /₹14,260/);
  assert.match(await last([spent, 'How much can I spend today?']), /no daily limit.*₹4,190/is);
  // Ten ₹60 Metro rides are on the boundary. Only the ₹30 tea is below it.
  assert.match(await last([spent, 'How much did I spend on payments below ₹60?']), /₹30\b/);
});

test('no number is better than a total for the wrong shop, budget or range', async () => {
  for (const question of ['How much did I spend at Flibbertigibbet?', 'What is my Flibbertigibbet budget?', 'How much did I spend on payments between ₹100 and ₹200?']) {
    const out = await last([question]);
    assert.match(out, /can’t answer.*payments/i);
    assert.doesNotMatch(out, /₹/);
  }
});
