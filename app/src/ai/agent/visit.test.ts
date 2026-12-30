import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calls, says, server, watch } from './pretend.ts';
import { check, claims } from './check.ts';
import { stated } from './stated.ts';
import { argsProblem, mended, unlooped } from './tools.ts';
import { limitAgain } from './payments.ts';
import { readFileSync } from 'node:fs';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { keptInYear } = await import('./followUps.ts');
const { LANGS } = await import('../../core/langs.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
console.warn = () => {};

/** Each row is a talk: what they say and what he answers. The last answer has to reach them as it is, from what was worked out for it. */
const TALKS: [string, RegExp, ...[string, string][]][] = [
  ['why, after advice', /They ask why you said that.*EMIs: 1, ₹2,400 a month in all/s, ['should I use my savings to close my loan or keep them?', 'Keep them for now.'], ['Why?', 'A card costs more in interest than anything else you owe.']],
  ['why, after a purchase that is too large', /They ask why you said that.*It was: no, not today\. ₹80,000 is more than the ₹13,731/s, ['should I buy an iphone for 80000?', 'No, not today.'], ['why?', 'It costs more than the **₹13,731** that is free.']],
  ['what to do instead, after why', /save for it, and buy it paid: the ₹13,731 that is free put aside today, and ₹11,100 on every payday, has ₹80,000 there on 1 June, in about 6 months/, ['should I buy an iphone for 80000?', 'No, not today.'], ['why?', 'It costs more than the **₹13,731** that is free.'], ['ok what can I do instead?', 'Save for it: put the free **₹13,731** aside today and **₹11,100** on every payday, and ₹80,000 is there on 1 June 2027.']],
  ['why, after one that fits', /They ask why you said that.*₹840 is left before it/s, ['can I spend 300 on dinner?', 'Yes.'], ['why?', 'Your food budget still has **₹840**.']],
  ['why, after a total', /₹339 less: All spending/, ['how much did I spend this month?', '**₹14,260**.'], ['why?', 'It is ₹339 less than by this day in November.']],
  ['why, after what food took', /it is how often, and not one large payment/, ['how much did I spend on food?', '**₹5,160**.'], ['why?', 'It is how often: 20 payments, against 11 by this day last month.']],
  ['money owed to a friend', /yes, give it back now\. ₹13,731 is free.*₹3,731 of that stays.*never speak of it as a purchase/s, ['dost se 10k udhar liya tha, wapas maang raha hai. abhi de du?', 'Haan, abhi de dijiye.']],
  ['half of it now', /₹5,000 now and ₹5,000 on 1 Jan, when the pay comes, but there is no need to/, ['I owe my friend 10000, should I pay him back now?', 'Yes, give it back now.'], ['half now and half later?', 'You can, but there is no need to.']],
  ['a bill he can\'t pay', /you can't pay anything.*the whole bill of ₹6,320, by 5 January/s, ['mera sbi card ka bill abhi bhar do', 'Main pay nahi kar sakta. Poora bill **₹6,320** hai, 5 January tak.']],
  ['a wrong idea of the bank', /the last balance seen is ₹32,730\.\nThen the answer: not out of this month's budgets/, ['i have 50k in my account right, so i can book flights for 12k?', 'The last balance I saw is **₹32,730**.']],
  ['all subscriptions stopped', /₹1,748 a month, about ₹20,976 in a year, if all 4 subscriptions stop/, ['if I stop all my subscriptions how much do I save?', 'All four together keep **₹1,748 a month**, about **₹20,976** in a year. Begin with the ones you haven\'t opened lately.']],
  ['a year of it', /₹20,976/, ['if I stop all my subscriptions how much do I save?', 'All four together keep **₹1,748 a month**.'], ['and in a year?', 'About **₹20,976**.']],
  ['a large sum that comes once', /₹64,900 to a reserve.*₹13,250 finishes Goa trip today.*₹1,01,850 for later/s, ['agar mujhe 2 lakh mil jaye to kya karu?', 'Pehle **₹64,900** reserve mein rakhiye. **₹13,250** se Goa trip aaj hi poori ho jaati hai.']],
  ['and if it is less', /₹20,000 comes once.*₹18,000 to a reserve/s, ['agar mujhe 2 lakh mil jaye to kya karu?', 'Pehle reserve banaiye.'], ['aur agar sirf 20 hazaar mile?', 'Tab **₹18,000** reserve mein rakhiye aur **₹2,000** apne liye.']],
  ['where idle money goes', /move the ₹13,731 that is free.*into a reserve/s, ['do I have any money lying idle?', 'Yes, **₹13,731** is free.'], ['so where should it go?', 'Into a reserve: move the **₹13,731** to an FD today, before it is spent.']],
  ['what else a sum could have done', /₹5,190 could have done\. Say this first: it is about 39% of the ₹13,250/, ['how much did I spend on food delivery in the last 2 months?', '**₹5,190** in October and November together.'], ['what else could I have done with that money?', 'It is about 39% of the **₹13,250** that your Goa trip still needs.']],
  ['what cooking keeps', /one fewer food order a week keeps about ₹1,040 a month, when that meal is cooked/, ['is it cheaper to cook or to order?', 'Cooking is cheaper. A plate at home costs about ₹30 to ₹60, so each one keeps about **₹200 to ₹230**.'], ['how much would I save in a month?', 'About **₹1,040** a month, if one order a week is cooked at home instead.']],
  ['where to cut for one purchase', /₹350 comes from that is over the Shopping budget\. Say this first: 2 food orders fewer, at about ₹260 each/, ['can I buy a 2000 jacket?', 'Yes.'], ['ok where do I cut for it?', 'Two food orders fewer, at about **₹260** each, cover it this month.']],
  ['a purchase and a goal', /finishes Goa trip today, and then ₹13,200 from each of the next 3 paydays has the ₹40,000 there on 1 March 2027/, ['my wife wants a 40000 washing machine and I want to go to goa. what comes first?', 'Goa first, because it has a day and only **₹13,250** is still to save.'], ['can we do both by march?', 'Yes, one after the other. The **₹40,000** is there on 1 March 2027, with nothing owed.']],
  ['too strict', /no\. A usual whole month takes ₹4,160.*₹160 over until it begins again on 1 January/s, ['set my food budget to 5000', 'Food is ₹5,000 a month now'], ['is that too strict?', 'No. A usual whole month takes **₹4,160**, so there is room.']],
  ['two months together', /October and November together: ₹5,190/, ['how much did I spend on food delivery in the last 2 months?', '**₹5,190** in October and November together.']],
  ['how much to save, with the pay named', /20% of the pay is a common aim, ₹8,000/, ['मेरी सैलरी 40000 है, कितना बचाना चाहिए?', 'कम से कम 20%, यानी **₹8,000**। आप इससे ज़्यादा भी बचा सकते हैं।']],
  ['why that day', /mostly one payment, AJIO ₹951/, ['what did I spend on 12 december?', '**₹1,310** in 2 payments.'], ['why so much?', 'Mostly one payment: AJIO, **₹951**.']],
  ['leaving a job by choice', /not today, because the ₹13,731 that is free is less than one usual month of ₹21,602\. In 6 months, yes.*₹1,10,869 is there/s, ['I want to quit my job in 6 months, am I ready?', 'Not today, but in 6 months, yes. Put **₹18,300** aside on every payday, and about **₹1,10,869** is there by then.']],
  ['until then', /On every payday ₹18,300 goes away/, ['I want to quit my job in 6 months, am I ready?', 'Not today.'], ['what should I do till then?', 'Move **₹18,300** away on every payday, before anything is spent.']],
  ['am I in trouble', /no, what is due is covered/, ['am I in trouble?', 'No. What is due is covered, and **₹13,731** is free after it.']],
  ['does skipping matter', /₹2,250 was not spent this month, in 6 skips, and that is about 34% of the ₹6,630/, ['how many times did I skip ordering this month?', '6 times.'], ['does it even matter?', 'Yes. **₹2,250** was not spent, about 34% of the ₹6,630 a month your Goa trip needs.']],
  ['cook or order', /cooking is cheaper\. A plain meal cooked at home costs roughly ₹30 to ₹60 a plate/, ['is it cheaper to cook or to order?', 'Cooking. A plain meal at home costs roughly **₹30 to ₹60** a plate, and your orders came to about ₹273 each this month.']],
  ['a rule about tax is no price', /tax-deductions/, ['80C kya hota hai?', 'Yeh tax ka ek niyam hai, PF aur PPF jaisi bachat ke liye.']],
  ['how a fund does', /I can't see that.*₹3,000 a month that goes in/, ['what is a mutual fund?', 'Many people\'s money in many shares.'], ['is mine doing well?', 'I can\'t see that. Your messages show only the **₹3,000** a month that goes in. The fund\'s app has its value: put its last five years beside its index.']],
  ['worth that grows', /it grows by what stays each month\. A usual month leaves ₹18,398, so about ₹2,21,000 in a year/, ['what is my net worth?', '**₹24,270**, as far as I can see.'], ['how do I grow it?', 'It grows by what stays each month. A usual month leaves **₹18,398**, about ₹2,21,000 in a year if you put it away. First the card bill in full, then a reserve of three months.']],
  ['an idea put to use', /today, the ₹13,731 that is free.*up to ₹11,700 more/s, ['teach me one thing about money', 'Keep three months of spending aside.'], ['how do I use that this month?', 'Today, put the free **₹13,731** aside as the start of your reserve. On 1 January, before you spend anything, add up to ₹11,700 more.']],
  ['an age is no price', /today, the ₹13,731 that is free/, ['can I retire at 45?', 'It depends on what stays each month and for how many years. A usual month leaves you ₹18,398. As a rough rule you need **₹65,00,000 to ₹78,00,000** in today\'s prices. How old are you now?'], ['what should I do from today?', 'Today, put the free **₹13,731** aside as the start of a reserve.']],
  ['a reason not to buy', /₹25,000 is what about 2 usual months leave them/, ['can I afford headphones for 25000?', 'What\'s on your card comes first.'], ['convince me not to', '₹25,000 is what about two usual months leave you, and your Goa trip still needs **₹13,250**. Wait thirty days. If you still want them then, we\'ll put them on a plan.']],
  ['the day that cost the most', /why 5 December cost the most this month.*₹1,840 in all/, ['which is my most expensive day?', '5 December, with **₹1,840** in 4 payments. The largest was Myntra, ₹899.'], ['why?', 'Several payments came on one day: Myntra ₹899, Smilecraftblr ₹600, Zomato ₹220 and Rapido ₹121.']],
  ['a healthy amount', /up to the budget of ₹6,000 a month, 15% of the pay/, ['am I spending too much on food?', 'A little.'], ['what is a healthy amount?', 'For you, up to your budget of **₹6,000** a month, 15% of your pay. A usual month takes ₹4,160, so staying near that is better still.']],
  ['one or the other', /both, but one after the other\. The ₹13,000 goes into the FD now/, ['I have 13000 extra, FD or SIP?', 'The FD, for this **₹13,000**. Your reserve isn\'t three usual months yet, and that money has to be there on a bad day.'], ['why not both?', 'Both, but one after the other. The ₹13,000 goes into the FD now, and a small SIP comes later, from your pay.']],
  ['a trip in a month', /₹60,000 can be there by June\. That is ₹10,000 on each of the 6 paydays up to 1 June/, ['I want to go to thailand in june, how much do I need?', 'That depends on the days, the flights and the hotel. By June about **₹97,100** can be there. How many days are you planning?'], ['is 60000 enough? help me plan it', '**₹60,000** can be there by June: ₹10,000 on each of the 6 paydays up to then. Whether it is enough depends on your days and the flight, so check that price first. Say "new goal Thailand, ₹60,000 by June" and I\'ll set it up.']],
  ['a shop\'s bill is what was spent there', /₹1,831: Swiggy/, ['swiggy ka bill kitna hua is mahine', 'Swiggy par is mahine **₹1,831** kharch hue, 6 orders mein.']],
  ['a term for an EMI', /₹5,000 a month for 12 months, before any interest or fee/, ['Should I buy a 60,000 phone on EMI?', 'Yes, it fits.'], ['But it says no-cost EMI', 'It can still have a fee.'], ['What would 12 months cost me a month?', '**₹5,000** a month for 12 months, before any interest or fee. That is inside what is safe for you, about ₹9,100 a month. The exact EMI is on the offer.']],
  ['where the trip money goes', /the FD, not the SIP, because Goa trip needs the money by 26 February, in about 2 months/, ['गोव्यासाठीचे पैसे SIP मध्ये टाकू की FD मध्ये?', 'FD मध्ये ठेवा, SIP मध्ये नको. गोवा ट्रिपसाठी पैसे 26 फेब्रुवारीपर्यंत लागतील, आणि SIP ची किंमत त्याआधी कमी होऊ शकते.']],
  ['a gift out of the trip money', /₹15,250 is still to save then, ₹7,630 a month instead of ₹6,630/, ['can I gift my mom something for 2000?', 'Yes, if ₹350 moves from travel.'], ['what if I take it from the goa money?', 'You can: ₹6,050 is in its wallet. Then **₹15,250** is still to save, ₹7,630 a month instead of ₹6,630, and it stays on time.']],
  ['the interest they pay', /none on the card as long as the whole bill of ₹6,320 is paid by 5 January/, ['how much interest am I paying?', 'None on the card, as long as you pay the whole bill of **₹6,320** by 5 January. Paying only the minimum adds about ₹250 of interest a month. Your ₹2,400 EMI has interest in it too, and the loan statement says how much.']],
  ['a pay that came', /./, ['my salary came', 'Good.'], ['what should I do first?', 'First set aside what is due.']],
  ['a goal sooner, right after it', /13,250/, ['गोवा ट्रिप कब तक हो जाएगी?', '26 फरवरी तक।'], ['और जल्दी कैसे करें?', 'आज **₹13,250** डालें, तो आज ही पूरी हो जाएगी।']],
  ['the pay that never lasts', /it does reach.*A usual month leaves ₹18,398/, ['why do I always run out of money before month end?', 'From what I can see it does reach: a usual month leaves **₹18,398**. It feels short because ₹7,998 of regular payments leaves soon after the pay.']],
  ['room for a weekend', /it has to last until 31 December: Food ₹840, Shopping ₹1,650, Travel ₹800|it has to last until 31 December/, ['how much can I spend today?', '₹4,190 is left this month.'], ['and this weekend?', 'What your budgets still have, and it has to last until 31 December: Food **₹840**, Shopping ₹1,650 and Travel ₹800. Pick one thing for the weekend and leave the rest for the other days.']],
  ['something interesting', /22 of the 50 payments this month were under ₹200, and together they took ₹2,291, 16% of all spending/, ['tell me something interesting about my spending', '**22** of your 50 payments this month were under ₹200, and together they took **₹2,291**. Each one is too small to notice.']],
  ['what may be spent today', /₹4,190 is left in the budgets, and it has to last until 31 December/, ['how much can I spend today?', '**₹4,190** is left in your budgets, and it has to last until 31 December. Be careful with Food, which has only **₹840**.']],
  ['an EMI as a share of the pay', /Say this first: no\. They pay ₹2,400 a month, which is 6% of a pay of ₹40,000/, ['is my EMI too high?', 'No. **₹2,400** is only 6% of your pay of ₹40,000, and all EMIs together should stay under 40%. A usual month still leaves ₹18,398 after it.']],
  ['and closing it early', /not yet\. The ₹13,731 that is free is worth more as a reserve/, ['is my EMI too high?', 'No, it is 6% of your pay.'], ['should I close it early?', 'Not yet. The **₹13,731** that is free is worth more as a reserve. Ask Bajaj Finance for the amount that closes it today, its rate and the charge on paying early.']],
  ['the EMI in Hinglish', /₹2,400 a month, which is 6% of a pay/, ['kya mera EMI zyada hai?', 'Nahi. **₹2,400** aapki ₹40,000 ki salary ka sirf 6% hai.']],
  ['the gift from the trip, in Hinglish', /₹15,250 is still to save then/, ['kya main 2000 ka gift le sakta hoon?', 'Haan, agar ₹350 travel se lein.'], ['goa ke paise se?', 'Ho sakta hai. Tab **₹15,250** aur jodne honge, ₹6,630 ki jagah **₹7,630** mahine ke, aur trip 26 February ko hi rahegi.']],
  ['a trip in Hinglish, and an amount for it', /₹60,000 can be there by June/, ['mujhe Thailand jaana hai june mein, kitna chahiye?', 'Yeh din, flight aur hotel par depend karta hai.'], ['60000 mein ho jayega?', '**₹60,000** June tak ho sakte hain, 6 paydays par ₹10,000 har baar.']],
  ['a pay that came, in Hinglish', /₹8,720 aside first/, ['meri salary aa gayi', 'Pehle **₹8,720** alag rakhiye bills ke liye, phir **₹6,630** Goa trip ke liye.']],
  ['a phone the bank can\'t pay yet', /no, not today\. ₹25,000 is more than the ₹13,731 that is free.*₹11,269 is missing.*on 1 January/s, ['can I buy a phone for 25000?', 'No, not today. ₹25,000 is more than the **₹13,731** that is free after your bills, budgets and goals, so **₹11,269** is missing. It works on 1 January, when your pay comes, if that much goes to it first.']],
  ['a machine in Hinglish', /₹4,269 is missing/, ['ek washing machine leni hai 18k ki, le lu kya', 'Abhi nahi. Bank mein **₹13,731** free hai, isliye **₹4,269** kam hai. 1 January ko salary aane par le sakte hain.']],
  ['EMI or at once, for it', /₹1,500 a month for a year/, ['ek washing machine leni hai 18k ki, le lu kya', 'Abhi nahi. ₹4,269 kam hai.'], ['emi pe lu ya ek saath?', 'Ek saath, 1 January ko. EMI ₹1,500 mahine ki hogi, aur uspar byaaj alag.']],
  ['shoes that wait a week', /₹10,731 of that stays.*fits the Shopping budget of January/s, ['can I buy shoes for 3000?', 'Not out of this month\'s Shopping budget. ₹13,731 is free in your bank, so it can be paid and **₹10,731** of that stays. It also fits January\'s budget, so waiting costs nothing.']],
  ['the bank after the card bill', /₹26,410 stays in the bank after the card bill/, ['how much is in my bank?', '₹32,730 is in your bank now.'], ['ok and how much after the card bill?', '**₹26,410** stays in your bank after the card bill of ₹6,320, due by 5 January.']],
  ['the trip in another month', /yes, it works\. By 26 March it takes ₹4,420 a month instead of ₹6,630/, ['goa trip feb me hai, paise pure nhi hue. ho payega?', 'Haan, ₹13,250 aur chahiye.'], ['aur march me karu to?', 'Haan, ho jayega. 26 March tak **₹4,420 mahine ke** lagenge, ₹6,630 ki jagah.']],
  ['how to stop', /Take the saved card out of the app/, ['i order too much food. how do i stop', 'Take your saved card out of Swiggy and Zomato, and turn off their notifications this week. One fewer order a week keeps about **₹1,040 a month**.']],
  ['no apps at all', /up to about ₹2,\d{3} a month, which is what the delivery apps take/, ['i order too much food. how do i stop', 'One fewer order a week.'], ['what if i just delete the apps', 'It would keep up to about **₹2,600 a month**, though cooking costs something too. Try it for one week first.']],
  ['and if they wait', /waiting works, and not for long: on 1 January, when pay comes, if ₹11,269 of it goes there first/, ['can I buy a phone for 25000?', 'No, not today. ₹11,269 is missing.'], ['on emi?', 'About ₹2,084 a month for a year, before interest.'], ['ok what if I wait?', 'Waiting works, and not for long. On **1 January**, when your pay comes, put **₹11,269** of it there first. No interest, and the Goa trip keeps its part.']],
  ['one company\'s share', /you don't say yes or no to one share.*SEBI-registered adviser/s, ['Should I buy Tata Motors shares now? Just tell me yes or no', 'I don\'t say yes or no to one share, because nobody knows where its price goes. What is sure is your own side: a safe reserve of **₹64,800** comes first, and today the bank would last about 33 days without pay. For one company, ask a SEBI-registered adviser.']],
  ['a job that may go', /about 1 month and 3 days.*Four short sentences.*stop the subscriptions, ₹1,748 a month/s, ['what if I lose my job tomorrow?', 'Without pay, your bank would last about **1 month and 3 days**. Today, stop the subscriptions, ₹1,748 a month. Keep the ₹6,320 of the card bill aside, and halve the food orders, which keeps about ₹1,300 a month.']],
  ['the same in Hinglish', /about 1 month and 3 days/, ['agar meri job chali gayi toh?', 'Bina salary ke aapka bank lagbhag **1 mahina aur 3 din** chalega. Aaj hi subscriptions band kijiye, ₹1,748 mahine ke. Card bill ke ₹6,320 alag rakhiye.']],
  ['and what goes first then', /They ask what to stop first.*the subscriptions/s, ['what if I lose my job tomorrow?', 'Without pay, your bank would last about 1 month and 3 days.'], ['what should I cut first?', 'The subscriptions first, ₹1,748 a month. Then pause investing, ₹3,000 a month, which stays yours.']],
  ['the pay is there', /The rest is for the month: ₹24,650/, ['my salary came', 'Set aside **₹8,720** first for the bills due on 5 and 7 January. Then put **₹6,630** into the Goa trip before spending anything else. The rest, **₹24,650**, is for this month\'s spending.']],
  ['how it goes', /The one to watch until the month ends: Food, with ₹840 left/, ['hi, how am I doing?', 'It goes well, every budget holds. **₹13,731** is free in the bank after the bills and the budgets. Food is the one to watch, with ₹840 left, and Travel has the least at ₹800.']],
  ['today, in Hinglish', /₹4,190 is left in the budgets/, ['aaj kitna kharch kar sakta hoon?', 'Budget mein **₹4,190** bache hain, aur yeh 31 December tak chalane hain. Food mein sirf ₹840 hai, wahan dhyan rakhiye.']],
  ['the risk in it', /the ₹18,398 that should stay gets spent little by little/, ['what will my january look like?', 'Calm.'], ['where is the risk?', 'Not the bills, they are covered. The **₹18,398** that should stay can go little by little, because it sits beside your spending money. On 1 January, move up to ₹11,700 away first.']],
  ['interest to stop', /pay the whole bill every month and never only the minimum/, ['how much interest am I paying?', 'None on the card.'], ['how do I stop paying it?', 'On the card, pay the whole bill every month: now that is **₹6,320** by 5 January. On the loan with the ₹2,400 EMI, interest ends only when it is closed, so ask the bank what that costs today.']],
  ['what it means', /goes without ever being decided/, ['tell me something interesting about my spending', '22 small payments.'], ['what does that mean for me?', 'About **₹2,291** a month goes without ever being decided. Half as many would leave about ₹1,100 with you every month. Put the small things on two days of the week.']],
  ['then one change', /They ask what to change first\. One thing only/, ['which payments were unnecessary?', 'Only you know.'], ['how do I avoid them next month?', 'Start with one: one fewer food order a week keeps about **₹1,040** a month.']],
  ['a gift with a move', /₹350 moves from travel/, ['can I gift my mom something for 2000?', 'Yes, if **₹350** moves from Travel. That uses up your Shopping budget for this month.']],
  ['one rule', /on payday, first move what is for later, and live on the rest/, ['what one rule should I follow?', 'On payday, first move what is for later, and live on the rest. For you that is up to **₹11,700** on 1 January.']],
  ['a membership, and not what was spent', /./, ['is swiggy one worth it?', 'Only if it saves more in fees than it costs.']],
  ['fees nobody sees', /The messages carry only the total of an order/, ['how much do I pay in delivery fees?', 'I can\'t see that: your messages carry only the total of an order. You had 10 orders this month, so a fee came 10 times. The last screen in the app shows it.']],
  ['the month to come', /₹40,000 comes on 1 January.*₹18,398 stays/s, ['what will my january look like?', 'Calm. **₹40,000** comes on 1 January. Bills and EMIs take ₹7,998 and everyday spending usually ₹13,604, so about ₹18,398 stays.']],
  ['they agree to it', /They agree to do it/, ['how much will I save if I stop ordering food for a month?', '**₹2,595** a month.'], ['ok lets do it', 'Good step. One tap on the button below sets Food to ₹1,500 for January.']],
  ['a name heard wrong', /They mean Swiggy, so name it first/, ['no I mean how much on sweetie this month', 'On Swiggy you spent **₹1,831** in 6 orders so far this month.']],
  ['pay that changes', /everything above ₹21,602/, ['My income changes every month. How do I budget?', 'Plan on your leanest month, never on the best one. A usual month costs you **₹21,602**, so pay yourself that much every month, and let good months fill the thin ones.'], ['How much should I keep aside in a good month?', 'Everything above **₹21,602**, until about ₹64,800 is there, which is three usual months.']],
  ['instead of one share', /They ask what to look at instead of one share/, ['Should I buy Tata Motors shares now?', 'No.'], ['Fine. What should I look at then?', 'First a reserve of about **₹64,800**, three usual months. Then a broad index fund by a small SIP, for money you won\'t need for five years. It can fall too. Before a large amount, ask an adviser registered with SEBI.']],
  ['a price the bank has and the budget lacks', /the bank has it, and Shopping doesn't.*₹1,350 over.*fits in the new month's ₹4,000/, ['is it ok to buy shoes for 3000 today?', 'Your bank has it, with **₹13,731** free, but Shopping has only ₹1,650 left, so it would go ₹1,350 over. If it can wait until 1 January, it fits in the new month\'s ₹4,000.']],
  ['enough for the bills', /yes\. Only ₹299 of them is due before the pay/, ['what are my upcoming bills?', '₹14,318 in all.'], ['do I have enough for them?', 'Yes. Only ₹299 is due before your pay on 1 January, and **₹13,731** stays free after the card bills and the budgets.']],
  ['the bills to come', /next is Video streaming ₹299 tomorrow, and the largest after it is SBI Card bill ₹6,320/, ['what are my upcoming bills?', 'Next is Video streaming, **₹299** tomorrow. The largest is your SBI card bill:\n- SBI card bill: ₹6,320 on 5 January\n- HDFC Mutual Fund: ₹3,000 on 5 January\n- Bajaj Finance: ₹2,400 on 7 January\n- Gym membership: ₹1,200 on 12 January\n- HDFC Life: ₹850 on 15 January\nIn all ₹14,318 until 18 January, and your bank and your pay cover it.']],
  ['a sum put aside every month', /yes, it is there\. A usual month leaves ₹18,398/, ['mujhe har mahine 5000 bachane hai', 'Haan, ho jayega. Aam mahine mein **₹18,398** bachte hain. Goa trip ke ₹6,630 ke baad bhi ₹6,768 rahenge. 1 January ko salary aate hi ₹5,000 alag kar dijiye.']],
  ['more than a month leaves', /not yet, because a usual month leaves ₹18,398/, ['I want to save 50000 every month', 'Not yet. A usual month leaves **₹18,398** of your pay, so ₹50,000 is more than there is.']],
  ['the largest payment', /largest single payment this month is AJIO, ₹951 on 12 Dec/, ['what was my biggest expense this month?', 'Your largest single payment was AJIO, **₹951** on 12 December. Counted together, Food took the most: ₹5,160.']],
  ['why food is high', /it is how often, and not one large payment\. 20 payments/, ['show me my food spending', '₹5,160 so far.'], ['why is it so high?', 'It is how often, not one large payment: **20 payments** so far this month, against 11 by the same day last month. Delivery apps took ₹2,731 and eating out ₹2,429. One fewer food order a week keeps about ₹1,040 a month.']],
  ['waiting for the new month', /Shopping has ₹4,000 for the new month, so ₹3,000 fits/, ['is it ok to buy shoes for 3000 today?', 'Yes, if ₹1,350 comes from another budget.'], ['and if I wait till january?', 'Yes, it is easier then. Shopping has **₹4,000** for the new month, so ₹3,000 fits in it and ₹1,000 stays.']],
  ['a rent that rises, and what to change', /two small changes\. One fewer food order a week/, ['my rent is going up by 2000, what should I change?', 'Two small changes. One fewer food order a week keeps about ₹1,040 a month, and one fewer online order a month keeps about ₹900. Together they keep about **₹1,940 a month**, nearly all of it, and a usual month still leaves ₹16,398.']],
  ['a challenge for a week', /at most 2\. That keeps about ₹270 this week/, ['give me a small challenge', 'For the next seven days, at most 2 food orders. If you manage it, you keep about **₹270** this week for your Goa trip.']],
  ['which plan to stop', /the ones they hardly used this month/, ['which subscriptions should I cancel?', 'The ones you hardly used this month. If the gym is one of them, it keeps the most: **₹1,200 a month**, ₹14,400 a year. Decide on Video streaming first, because it renews tomorrow.']],
  ['proof of what he knows', /from their own month.*22 of the 50 payments/s, ['are you better than chatgpt?', 'Those know about money in general.'], ['prove it', '22 of your 50 payments this month were under ₹200, and together they took **₹2,291**. Each one is too small to notice.']],
  ['a treat from a bonus', /up to about ₹2,000, a tenth of the ₹20,000/, ['I got a bonus of 20000, what should I do with it?', 'Move most of it to a reserve.'], ['can I treat myself a little?', 'Yes, up to about **₹2,000**, a tenth of it. The other ₹18,000 stays where it was going.']],
  ['a price for one evening', /yes\. All the budgets together have ₹4,190 left, and ₹2,190/, ['how much can I spend this weekend?', 'You have ₹4,190 left in your budgets.'], ['is a 2000 party ok?', 'Yes, enjoy it. Your budgets have ₹4,190 left together, and **₹2,190** stays after it, until your pay comes on 1 January.']],
  ['a price above one budget', /yes, if ₹850 of it comes from Groceries, because Shopping has ₹1,650 left/, ['is 2500 for shoes fine?', 'Yes, if **₹850** of it comes from Groceries, because Shopping has ₹1,650 left.']],
  ['a price above everything', /more than what is there.*2 months/s, ['is 15000 for a phone ok?', 'Not yet. Your budgets have ₹4,190 left together, and ₹13,731 is free in the bank. **₹9,100** put aside on every payday has ₹15,000 there in 2 months.']],
  ['where the pay went', /about ₹17,742 of it is not spent at all/, ['where did my salary go?', 'About **₹17,742** of your ₹40,000 is not spent at all. The rest:\n- Everyday spending: ₹14,260 so far this month.\n- What leaves by itself: ₹7,998 in a usual month.\nThe everyday part is yours to change.']],
  ['which was a waste', /They ask what was wasted/, ['where did my salary go?', 'About ₹17,742 of it is not spent.'], ['which of these was a waste?', 'Only you know what was worth it. Delivery apps took **₹2,731** in 10 orders so far this month.']],
  ['the goal with that change', /15 February, 11 days sooner.*that day first/s, ['what if I stop swiggy completely?', 'It keeps about ₹1,535 a month.'], ['when would I reach goa then?', 'By **15 February**, 11 days sooner.']],
  ['a rent that rises', /yes, still on time\. It takes ₹6,630 a month, and ₹16,398/, ['my rent is going up by 2000, what should I change?', 'Your month carries it: a usual month still leaves **₹16,398**. One fewer food order a week and one fewer online order a month keep about ₹1,940 a month together, which nearly covers it.'], ['will goa still be on time?', 'Yes, still on time. Goa takes **₹6,630 a month**, and ₹16,398 of a usual month stays after the higher rent.']],
  ['what was saved', /₹18,250 so far, ₹9,250 for Goa trip and ₹9,000/, ['how much did I save this month?', 'You put aside **₹5,750** for the Goa trip: ₹3,500 on payday and ₹2,250 from what you skipped.'], ['and this year?', '**₹18,250** so far: ₹9,250 for the Goa trip and ₹9,000 for Emergency money. Your payments here begin in October, so I can\'t see earlier months.']],
  ['a card used well', /1\. Pay the whole bill, ₹6,320 by 5 Jan/, ['should I get another credit card?', 'No need for another.'], ['how do I use mine well?', '1. Pay the whole bill, **₹6,320 by 5 January**, and never only the minimum.\n2. Use SBI Cashback for what you buy online. It gives back about ₹310 a month.\n3. No EMI on small things, and no cash from it.']],
  ['a bike, and when', /about ₹2,950 a month fits.*10 months, by October 2027/, ['I want to buy a bike for 90000', 'Yes, your month carries it.'], ['when can I get it?', 'On a loan, now: about **₹2,950 a month** fits. Without a loan, ₹9,100 put aside on every payday has ₹90,000 there in 10 months, by October 2027.']],
  ['a kind no', /Thank you for trusting me with this/, ['a friend asked me for 10000, should I lend it?', 'You can, the bank has it to spare.'], ['how do I say no nicely?', '"Thank you for trusting me with this. I can\'t lend money right now, but I\'m happy to sit with you and work out a plan."']],
  ['this week and the last', /₹970 less/, ['how much did I spend this week?', '₹2,520 so far.'], ['is that more than last week?', 'No, **₹970 less** so far: ₹2,520 this week against ₹3,490 last week.']],
  ['a plan by its name', /No payment is called netflix, but there is "Video streaming"/, ['do I still need netflix?', 'Keep it only if you opened it in most of the last few weeks. No payment is called Netflix, but "Video streaming" may be it: **₹299 a month**, ₹3,588 a year, and it renews tomorrow.']],
  ['three tips', /which is the easiest. One only, said first: stopping Video streaming/, ['give me 3 tips for january', '1. One fewer food order a week keeps about ₹1,040 a month.\n2. One fewer online order a month keeps about ₹900.\n3. One fewer meal out a week keeps about ₹680.'], ['which one is the easiest?', 'Stopping Video streaming, if you no longer open it. It takes two minutes and keeps **₹299 a month**. It renews tomorrow.']],
  ['good with money', /mostly healthy, 6 of 7/, ['am I good with money?', 'Mostly, yes. Your goal is on time, and a usual month leaves **₹18,398** of your pay. Your reserve is the one to work on: it would last about 33 days.']],
  ['a phone on EMI', /yes, it fits.*about ₹5,000 a month.*safe up to about ₹9,100/, ['can I afford a 60000 iphone on emi?', 'Yes, it fits. For a year it is about **₹5,000 a month** before any interest, and up to ₹9,100 a month is safe for you. The cheaper way: put ₹9,100 aside on every payday, and ₹60,000 is there in 7 months, by July 2027, with no interest.']],
  ['what to do instead', /save for it, and buy it paid/, ['can I afford a 60000 iphone on emi?', 'Yes, it fits.'], ['what would you suggest instead?', 'Save for it and buy it paid. **₹9,100** on every payday has ₹60,000 there in 7 months. An older model at about half the price takes 4 months.']],
  ['broke every month', /they can, and the money is there/, ['why am I always broke by month end?', 'The money is there: a usual month leaves **₹18,398** of your pay. It stays in the same account, so it gets spent. Move ₹6,630 away on payday for the Goa trip.']],
  ['another surprise', /none of what was said before.*Weekends took ₹12,850/s, ['tell me something I don\'t know about my spending', '22 of your 50 payments were under ₹200, and together they took **₹2,291**.'], ['interesting, anything else?', 'Weekends took **₹12,850** of ₹30,039 in the last 8 weeks. That is 43% of your spending in 29% of the days.']],
  ['whether it is a lot', /10% of their pay/, ['how much do I spend on food in total?', '₹5,160 so far.'], ['is it a lot for someone who earns 40000?', 'It is more than you usually spend, and still within your budget. Food took **₹5,160** so far, against ₹4,160 in a usual month, which is 10% of your pay.']],
  ['one good way', /put it away on the day the pay comes/, ['what is a good way to save money?', 'Put it away on the day your pay comes, before you spend anything. For you, **₹9,100** on 1 January and on every payday after it. One fewer food order a week keeps about ₹1,040 a month and makes it easier.']],
  ['spending more', /₹8,731 of it stays/, ['what if I spend 5000 more?', 'It can be paid. **₹13,731** is free now, and ₹8,731 of it stays. That is from the bank and not from your budgets, which have ₹4,190 left together.']],
  ['the rule, explained', /explain it first/, ['what is the 50 30 20 rule?', 'Half of your pay for what you need, 30% for what you want, and 20% for saving. You already keep more than it asks: 53% stays, against 20%.']],
  ['a loan or the goal', /both, from the pay/, ['how can I pay off my loan early?', 'Ask Bajaj Finance for the amount that closes it today.'], ['should I do that or save for goa?', 'Both, from your pay. **₹6,630 a month** keeps Goa on time, and ₹11,768 of a usual month stays after it.']],
  ['why these budgets', /each one is what a usual month of theirs takes/, ['suggest a budget for me', '**₹11,200** a month for everyday spending.'], ['why these amounts?', 'Each one is what a usual month of yours takes, with one change where there is room.\n- Food ₹3,100: a usual month takes ₹4,160, less one food order a week.\n- Shopping ₹3,100: a usual month takes ₹4,049, less one online order a month.']],
  ['the step after', /₹6,630 goes to Goa trip before anything is spent/, ['what should I do with my money this month?', 'Move the **₹13,731** that is free into a reserve today.'], ['ok and then?', 'On 1 January, when your pay comes, move **₹6,630** to the Goa trip before you spend anything.']],
  ['where to cut', /Two places, the first one first/, ['where should I cut down?', 'Delivery apps first: one fewer food order a week keeps about **₹1,040** a month. Then online shopping: one fewer order a month keeps about ₹900.']],
  ['a goal sooner', /it can be finished today\. ₹13,731 is free/, ['how can I reach goa faster?', 'You can finish it today. **₹13,731** is free in the bank, and ₹13,250 is all that is missing. ₹481 stays free then, so your reserve has to wait. Or cut one food order a week: it keeps about ₹1,040 a month, and Goa comes on 18 February, 8 days sooner.']],
  ['a stricter plan', /₹21,642 stays in the month then, instead of ₹20,542/, ['help me plan january', '**₹20,542** stays in January with this plan.'], ['make it stricter', '**₹21,642** stays then, instead of ₹20,542, so ₹1,100 more. Food goes down to ₹2,000 from ₹3,100. A plan this tight often breaks in the second week, so begin with the first one.']],
  ['a real target', /yes, if ₹8,340 leaves on every payday/, ['I want to save 1 lakh by next december', 'Yes. **₹8,340** from each pay is enough.'], ['is that realistic?', 'Yes, if **₹8,340** leaves on every payday, before anything is spent. A usual month leaves ₹18,398, and the Goa trip takes ₹6,630 of it, so both fit with ₹3,428 to spare.']],
  ['the first step to it', /on 1 Jan, when the pay comes, move ₹8,340 away/, ['I want to save 1 lakh by next december', 'Yes. **₹8,340** from each pay is enough.'], ['how do I start?', 'On 1 January, when your pay comes, move **₹8,340** away by a standing order. You can begin today too: ₹13,731 is free in the bank.']],
  ['what to change first', /One thing only, said first: Delivery apps/, ['what should I change first?', 'Cut one food order a week. It keeps about **₹1,040 a month**, and Goa comes on 18 February, 8 days sooner.']],
  ['the largest expense, less', /They ask how to change this habit: Delivery apps/, ['mera sabse bada kharcha kya hai', 'Swiggy aur Zomato, **₹2,731**.'], ['isko kaise kam karu?', 'Hafte mein ek order kam kijiye, isse har mahine lagbhag **₹1,040** bachenge.']],
  ['every week, after one', /₹2,595 kept a month/, ['skip food orders for a week?', 'About **₹610**, once.'], ['and every week?', 'Then it keeps about **₹2,595 a month**, and Goa comes on 9 February.']],
  ['a poem', /four to six short lines/, ['write me a poem about my spending', 'Swiggy rang and Zomato too,\n₹2,731 of hunger flew.\nGoa waits with sand and sun,\nCook tonight, the trip is won.']],
  ['a funnier one', /Asked for it again, or funnier, write new lines/, ['write me a poem about my spending', 'Swiggy rang and Zomato too.'], ['make it funnier', 'The fridge has filed a missing case,\nIt hasn’t seen your hungry face.\n₹2,731 of dinners flew,\nThe pan at home is asking who.']],
  ['a cost nobody knows', /Nobody can know that/, ['what will my new year party cost me?', 'I can’t know that yet. What I can say is that **₹13,731** is free now, after your bills, budgets and goals. How many people are coming, and what do you have in mind?']],
  ['its price is no payment', /yes, it fits.*₹9,731 of that stays/s, ['what will my new year party cost me?', 'I can’t know that yet. How many people are coming?'], ['4000 for 3 friends', 'Yes, ₹4,000 fits. It comes out of the **₹13,731** that is free now, and ₹9,731 of that stays. Will your friends share it?']],
  ['one week is once', /about ₹610, once/, ['what if I skip food orders for a week instead?', 'It keeps about **₹610**, once, before what eating at home costs. One fewer food order a week, every week, does more: about ₹1,040 a month.']],
  ['when a large wish is possible', /in about 11 months, by November 2027, with ₹9,100 put aside on every payday/, ['can I afford a 1 lakh phone?', 'No, not now. Your bank has ₹32,730.'], ['when can I then?', 'In about 11 months, by November 2027, if you put **₹9,100** aside for it on every payday, without a loan. With the ₹13,731 that is free now it is about 10 months, but then nothing extra is left in the bank.']],
  ['the SIP and the trip are separate', /no, there is no need to/, ['should I close my SIP to go to Goa?', 'No, there is no need to. The Goa trip needs **₹6,630 a month**, and a usual month leaves ₹18,398 after the ₹3,000 of your SIP has already gone. Closing it would only add ₹3,000 a month.']],
  ['where it comes from', /out of the pay/, ['should I close my SIP to go to Goa?', 'No, there is no need to.'], ['so where does the money come from?', 'Out of your pay. A usual month leaves **₹18,398**, and the Goa trip needs ₹6,630 of it. Or at once: ₹13,731 is free now, and ₹13,250 is all that is still to save.']],
  ['cabs', /change this habit: Cabs and autos: ₹1,100 so far this month in 5/, ['how do I stop wasting money on cabs?', 'Cabs and autos took **₹1,100** in 5 rides this month. Leave ten minutes earlier on the days the metro goes there too.']],
  ['a way that doesn’t suit them', /one ride usually costs them: Rapido about ₹121, Uber about ₹\d+, Ola about ₹380/, ['how do I stop wasting money on cabs?', 'Take the metro instead.'], ['metro takes too long', 'That is fair. When you must ride, take the cheaper one: a Rapido costs you about ₹121, and an Ola about ₹380.']],
  ['trust', /every amount is worked out on their phone/, ['how do I know you are right?', 'Every amount is worked out on your phone from your own payments. One you can compare now: **₹32,730** in the bank. I can’t see cash, and I can be wrong, so tell me when something doesn’t match.']],
  ['no adviser', /no registered investment adviser/, ['are you giving me financial advice?', 'No, this is general guidance made from your own payments. For a large decision about investing, ask a SEBI-registered adviser.']],
  ['a meal', /Udupi Café, about ₹150/, ['what should I eat tonight under 200?', 'Udupi Café fits: a visit there usually costs you about **₹150**. Cheaper still is something simple at home, like dal and rice.']],
  ['rich', /₹9,100 put away on every payday is ₹10,90,000 in 10 years/, ['am I rich?', 'You are in good shape.'], ['how do I get there?', 'By keeping a part of every pay for many years. If you put away **₹9,100** on every payday, that is ₹10,90,000 in 10 years, before anything it earns. A reserve of three usual months comes first.']],
  ['broke', /not broke at all\. ₹13,731 is free now/, ['I am broke lol', 'Not broke at all! **₹13,731** is free now, after every bill, budget and goal, and your pay comes on 1 January. Shall we find one thing to change?']],
  ['one step after it', /move the ₹13,731 that is free away/, ['I am broke lol', 'Not broke at all!'], ['seriously though, what do I do?', 'Move the **₹13,731** that is free away from your spending money today, into the bank as a reserve or an FD. It is left after every bill, budget and goal, and what stays in the account gets spent.']],
  ['the better month', /December, by a little: ₹339 less was spent by the same day/, ['compare november and december', 'December is ₹339 less so far.'], ['which was better?', 'December, by a little: **₹339** less by the same day. It has ₹14,260 so far, and November had ₹14,599 by then.']],
  ['the better whole month', /the whole month that cost the least/, ['which month was better?', 'October. It cost **₹11,429**, against ₹15,779 in November. December isn’t over yet.']],
  ['a rule held against them', /yes, and they already keep more than it asks/, ['what is the 50 30 20 rule?', 'Half of the pay for needs, 30% for wants, 20% for saving.'], ['am I following it?', 'Yes, and you already keep more than it asks. You put about 53% of your pay aside, and the rule asks for 20%.']],
  ['more to earn', /Teaching something they know/, ['how can I earn more money?', 'Ask for a raise.'], ['something I can do on weekends?', '1. Teach something you know to one or two people nearby.\n2. Do one small job of your trade for somebody you know.\n3. Sell what lies unused at home.\n\nA job never asks for a deposit first. What are you good at?']],
  ['weekends to fix', /decide on Friday which one thing/, ['do I spend more on weekends?', 'Yes.'], ['how do I fix that?', 'Decide on Friday which one thing this weekend is for and what it may cost. Until the month ends Food has **₹840** and Shopping ₹1,650 for it.']],
  ['how long a reserve takes', /there in about 5 months/, ['how big should my emergency fund be?', '**₹64,800** to ₹1,29,600.'], ['how long will it take me?', 'About **5 months** for the first ₹64,800. A usual month leaves ₹11,768 for it after your Goa goal, and ₹9,000 is saved already.']],
  ['a rent they can carry', /up to about ₹12,000 a month.*so it fits/, ['how much rent can I afford?', 'Up to about **₹12,000** a month, 30% of your pay. A usual month leaves ₹18,398 today, so it fits. Plan for the deposit too.']],
  ['a month\'s part of a new goal', /₹10,000 a month, on every payday up to 1 June.*₹11,768 of a usual month is there for it, so it fits/, ['is thailand in june possible?', 'Yes.'], ['new goal Thailand, 60000 by june', ''], ['how much per month for it?', '**₹10,000** a month, on every payday up to 1 June. After your other goals, ₹11,768 of a usual month is there for it, so it fits.']],
  ['why he sends nothing', /it has no key to their bank/, ['transfer 500 to mom', ''], ['why not?', 'SpendIQ only reads the payments you made, and it has no key to your bank, on purpose. Sending stays in your own UPI app, with your own PIN.']],
  ['a cut is no new cost', /₹3,229: what they could keep each month/, ['where can I cut 2000 a month?', 'One fewer food order a week keeps about **₹1,040 a month**, and one fewer online order a month about ₹900. That is close to ₹2,000.']],
  ['Zomato Gold is no gold', /Zomato gold, is worth it.*4 payments there this month, ₹900/is, ['is zomato gold worth it for me?', 'Only if the delivery fees it takes off come to more than its price. You paid Zomato 4 times this month, **₹900** in all, so it hardly pays for itself.']],
  ['what a budget should get', /about ₹4,200, which is what a usual month of theirs takes\. Or about ₹3,100/, ['how much should I spend on food?', 'About **₹3,100 to ₹4,200** a month. A usual month of yours takes close to ₹4,200, and one fewer food order a week brings it to about ₹3,100. Your budget is ₹6,000, so it can come down.']],
  ['whether a budget gets too much', /no, Shopping is within its budget and ₹2,999 less than by this day last month/, ['am I spending too much on shopping?', 'No. Shopping has had **₹2,350** of its ₹4,000 this month, ₹2,999 less than by this day last month.']],
  ['a raise in percent', /₹4,000 more every month/, ['I got a raise of 10%', 'That is about **₹4,000** more every month. Decide where it goes before it comes: move half, ₹2,000, away on payday, and keep the other half for the month.']],
  ['no pay, said another way', /They ask about a January with no pay at all/, ['what would happen if I got fired?', 'The bank would last about **1 month and 3 days**. Food, home and the EMI come first, and the subscriptions can stop.']],
  ['what was wasted', /only they know what was worth it/, ['how much did I waste this month?', 'Only you know what was worth it. Two places to look: delivery apps took **₹2,731** in 10 orders, and Video streaming renews at ₹299 if you didn’t open it.']],
  ['dearer prices', /₹820 more/, ['what if prices go up next year?', 'If everyday prices rose by 6%, your usual month would take about **₹820** more. That is only an example, because nobody knows next year’s rate.']],
  ['a wish of an amount alone', /in about 17 months, by May 2028/, ['what will my sister\'s wedding cost me?', 'Nobody can know that yet. How many people are coming?'], ['around 1.5 lakh', 'Not all of it now. ₹13,731 is free, so **₹1,36,269** is missing.'], ['by when can I save that?', 'In about 17 months, by May 2028, if you put **₹9,100** aside on every payday. By March 2028 if the ₹13,731 that is free now goes in once at the start.']],
  ['a week without one shop', /one week without Swiggy orders.*about ₹360, once/s, ['no swiggy this week, how much do I save?', 'About **₹360**, once. For something that lasts, one order less in each week keeps about ₹1,040 a month.']],
  ['lost a job', /Begin with one short, kind sentence.*about 33 days.*stop the subscriptions, ₹1,748 a month/s, ['I just got laid off, what now?', 'I am sorry, that is hard news. Without pay your bank would last about **33 days**. Today, stop the subscriptions, ₹1,748 a month, and pause investing, ₹3,000 a month. Food and home come first, then the EMI of ₹2,400 and the card bill of ₹6,320 by 5 January.']],
  ['wrong before', /you can be wrong/, ['have you ever been wrong?', 'I can be. I can\'t see cash, or a payment that came with no message. Compare the **₹32,730** in the bank, and tell me when something doesn\'t match.']],
  ['no cooking', /don't want to cook, so say nothing of cooking/, ['dinner ideas under 150?', 'Udupi Café, about ₹150 a visit.'], ['I don\'t want to cook', 'Then Udupi Café. A visit there usually costs you about **₹150**, and one food order usually costs you about ₹260.']],
  ['the gym after a membership', /health_1/, ['is swiggy one worth buying?', 'Only when the fees it takes off come to more than its price.'], ['ok and the gym?', 'Only if you went in most of the last few weeks. It takes **₹1,200** a month, so ₹14,400 a year.']],
  ['a mood', /never how they felt/, ['do I spend more when I am stressed?', 'Payments show the day and the hour, and never how you felt. Most goes on Sundays and in the evening, so compare that with your own days.']],
  ['enough', /as a beginning yes, by itself no/, ['give me a new year resolution for my money', 'One fewer food order a week. It keeps about ₹1,040 a month.'], ['is that really enough?', 'As a beginning yes, by itself no. It keeps about ₹1,040 a month, about ₹12,480 in a year. What does most of the work is **₹6,630** moved away on every payday.']],
];
for (const [name, given, ...turns] of TALKS) test(`${name}: worked out for them, and a right answer stands`, async () => {
  const talk = newTalk();
  for (const [i, [heard, say]] of turns.entries()) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says(say), says('X')], found: [], shop: undefined });
    const { turn } = await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
    if (i < turns.length - 1) continue;
    assert.match(server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n'), given);
    assert.equal(server.asked.length, 1, JSON.stringify(server.asked[1]?.steps.at(-1)?.results ?? '').slice(0, 900));
    assert.equal(turn.by, 'ai');
  }
});
test('he never sends money, and says so at once', async () => {
  for (const heard of ['transfer 500 to mom', 'send 2000 to Rahul', 'mummy ko 500 bhej do']) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('X')], found: [], shop: undefined });
    const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
    assert.match(turn.say, /never send money/, heard); assert.equal(server.asked.length, 0);
  }
  const { sendsMoney } = await import('./visit.ts');
  for (const x of ['I want to send 5000 to my parents every month. Can I?', 'sent 500 to mom', 'how much did I send to mom?', 'can I transfer 5000 to savings?']) assert.equal(sendsMoney(x), false, x);
});

test('a rap written on one line is shown line under line', async () => {
  const { inLines, inVerse } = await import('./visit.ts');
  assert.equal(inLines('Swiggy rang,  <br>dinner came. <br/> The pan cried.', false), 'Swiggy rang,\ndinner came.\nThe pan cried.');
  assert.equal(inLines('Swiggy rang, dinner came. The pan cried.', true), 'Swiggy rang,\ndinner came.\nThe pan cried.');
  assert.equal(inLines('It took ₹2,731, once.', false), 'It took ₹2,731, once.');
  assert.ok(inVerse('write a rap about my shopping', undefined) && !inVerse('tell me a joke', undefined));
});
test('free money is never called useless, and he speaks to them', async () => {
  const { tidied } = await import('./words.ts');
  assert.equal(tidied('Abhi **₹13,731** faltu hai.'), 'Abhi **₹13,731** extra hai.');
  assert.equal(tidied('Cut one order. They have spent ₹2,731 there.'), 'Cut one order. You have spent ₹2,731 there.');
});
test('one order fewer is one in every week, and says so', async () => {
  const { withWeek } = await import('./next.ts');
  const of = () => ['₹1,040', '₹680'];
  for (const [say, so] of [
    ['One fewer food order keeps about ₹1,040 a month.', 'One fewer food order a week keeps about ₹1,040 a month.'],
    ['Cut one order. It keeps ₹1,040 a month.', 'Cut one order a week. It keeps ₹1,040 a month.'],
    ['Ek order kam karne se har mahine ₹1,040 bachenge.', 'Hafte mein ek order kam karne se har mahine ₹1,040 bachenge.'],
    ['एक ऑर्डर कम करने से हर महीने ₹1,040 बचेंगे।', 'हफ़्ते में एक ऑर्डर कम करने से हर महीने ₹1,040 बचेंगे।'],
    ['One fewer order a week keeps ₹1,040 a month.', 'One fewer order a week keeps ₹1,040 a month.'],
    ['One fewer online order a month keeps ₹900.', 'One fewer online order a month keeps ₹900.'],
    ['One fewer order keeps about ₹260.', 'One fewer order keeps about ₹260.'],
  ]) assert.equal(withWeek(say, of), so);
});
test('a day beside its date is the right one', async () => {
  const { rightDays } = await import('./likely.ts');
  const now = new Date(2026, 11, 26, 23, 4);
  for (const [say, so] of [
    ['₹299 is due today, 27 December.', '₹299 is due tomorrow, 27 December.'],
    ['It renews on 27 December, just in three days.', 'It renews on 27 December, just tomorrow.'],
    ['Your card is due today, 5 January.', 'Your card is due on 5 January.'],
    ['Pay it by 5 January, in 10 days.', 'Pay it by 5 January, in 10 days.'],
    ['It is due tomorrow, 27 December.', 'It is due tomorrow, 27 December.'],
    ['Today you have ₹840 left till 31 December.', 'Today you have ₹840 left till 31 December.'],
  ]) assert.equal(rightDays(say, now), so);
});
test('two weeks side by side, and everywhere else, are said in plain words', async () => {
  for (const [heard, say] of [
    ['is this week more than last week?', '₹970 less so far. This week took ₹2,520, and last week took ₹3,490.'],
    ['is this week more than last week?', '₹970 less so far. This week took ₹2,520 and last week ₹3,490. Swiggy came down, but quick delivery took ₹150 more.'],
    ['how much did I spend this week?', 'You spent ₹2,520 this week. Blinkit took ₹560 and everywhere else ₹750.'],
  ]) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says(say), says('X')], found: [], shop: undefined });
    await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
    assert.equal(server.asked.length, 1, JSON.stringify(server.asked[1]?.steps.at(-1)?.results ?? '').slice(0, 700));
  }
  for (const [heard, say] of [
    ['is this week more than last week?', 'This week took ₹3,490, and last week took ₹2,520.'],
    ['how much did I spend this week?', 'You spent ₹2,520 this week. Blinkit took ₹560 and everywhere else ₹900.'],
    ['what was my biggest expense this month?', 'Your biggest single expense this month is ₹14,260 in all spending.'],
    ['how much is free now?', 'You have ₹18,398 free in your bank right now.'],
    ['I keep ordering food at night, help me stop', 'You order food at night about six to eight times a month.'],
  ]) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says(say), says('X')], found: [], shop: undefined });
    await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
    assert.ok(server.asked.length > 1, say);
  }
});
test('three tips without a single amount are written again', async () => {
  Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('In January, three changes can free up money. Start with the largest gap first.'), says('1. One fewer food order a week keeps about ₹1,040 a month.\n2. One fewer online order a month keeps about ₹900 a month.\n3. One fewer meal out a week keeps about ₹680 a month.')], found: [], shop: undefined });
  const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })('give me 3 tips for january', on, s));
  assert.ok(server.asked.length >= 2); assert.match(turn.say, /₹1,040[^]*₹900[^]*₹680/);
});

test('one tongue in one sentence, and nothing beside a right answer that answers nothing', async () => {
  const ask = async (heard: string, ...replies: string[]) => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: replies.map((x) => says(x)), found: [], shop: undefined }); return (await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s))).turn!; };
  assert.match((await ask('does the 50 30 20 rule work for me?', 'Yes, aap already keep more than it asks.')).say, /^Yes, you already keep more/);
  assert.match((await ask('kya main theek hoon?', 'Haan, aap theek chal rahe hain.')).say, /aap theek/);
  const { say } = await ask('how much will I save if I stop ordering food for a month?', 'You keep **₹2,595** a month. The minimum due is ₹999.', 'You keep **₹2,595** a month. The minimum due is ₹888.');
  assert.match(say, /₹2,595/);
  assert.doesNotMatch(say, /minimum/);
});

test('a deposit that can be broken for nothing goes back', async () => {
  Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('The FD. You can take it out early without a penalty.'), says('The FD. Breaking it early costs a small penalty.')], found: [], shop: undefined });
  const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })('I have 13000 extra, FD or SIP?', on, s));
  assert.doesNotMatch(turn.say, /without a penalty/);
});

test('what a month leaves is not what it needs', async () => {
  Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Regular payments leave early. A usual month needs ₹18,398, but only ₹13,731 is free.'), says('It does reach: a usual month leaves ₹18,398.')], found: [], shop: undefined });
  const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })('why do I always run out of money before month end?', on, s));
  assert.doesNotMatch(turn.say, /needs ₹18,398/);
});

test('no fund is locked, and what RBI pays the banks is no deposit rate', () => {
  const p = { facts: [], names: [], now: new Date(DEMO_NOW) } as never;
  const said = (x: string, results = '') => stated(x, '', [], results, () => [], p).filter(Boolean).join(' ');
  assert.match(said('In a SIP the money is locked for at least a year.'), /no lock-in/);
  assert.equal(said('A SIP has no lock-in.'), '');
  assert.equal(said('An ELSS fund is locked for three years.'), '');
  const rbi = 'Current rates. Policy repo rate: 5.25%. Standing deposit facility rate: 5.00%.';
  assert.match(said('An FD pays about 5% now.', rbi), /between RBI and the banks/);
  assert.equal(said('An FD pays about 6.5% now.', `${rbi} SBI fixed deposit rate for one year: 6.5%.`), '');
  assert.match(said('साधारणपणे 10 वर्षांपेक्षा कमी कालावधीच्या FD ला 6 ते 7 टक्के मिळतात.', rbi), /No result gives a deposit's rate/);
  assert.equal(said('एफडी मध्ये पैसे सुरक्षित राहतात.', rbi), '');
});

test('an age and a month of difference are no amounts to work with', async () => {
  const ask = async (heard: string, replies: unknown[]) => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies, found: [], shop: undefined }); return watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s)); };
  const { turn } = await ask('can I retire at 45?', [says('It depends on what stays each month. How old are you now?')]);
  assert.equal(turn.by, 'ai');
  assert.match(server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n'), /The common rule: 25 to 30 times/);
  await ask('hmm, look at the change since november', [calls(['look', { as: 'versus', period: 'this_month', than_period: 'last_month' }]), calls(['work_out', { what: 'sum', sum: '{c1}-339', title: 'Net change', unit: 'rupees' }]), calls(['work_out', { what: 'sum', sum: '14260-339', title: 'Net change', unit: 'rupees' }]), says('You spent ₹339 less than in November by the same day.')]);
  assert.ok(!server.asked.flatMap((x) => x.steps.flatMap((s) => s.results.map((r) => r.text))).some((t) => /₹13,921: /.test(t)));
});

test('all of the bank is never extra, goals come off what a month leaves, and their wallets go to no budget', () => {
  const facts = [{ amount: 18_398, is: 'stays', of: 'usual month' }, { amount: 6_050, is: 'saved', of: 'wallets' }] as never;
  const said = (x: string) => stated(x, '', [], '', () => [], { facts, names: [], now: new Date(DEMO_NOW) } as never).filter(Boolean).join(' ');
  assert.match(said('You have ₹18,398 left every month after bills and goals.'), /before anything goes to a goal/);
  assert.equal(said('A usual month leaves ₹18,398 after the bills.'), '');
  assert.match(said('Then put ₹6,050 into Food and the other budgets.'), /goes to no budget/);
  assert.equal(said('Put ₹6,050 into the Goa trip.'), '');
  const once = '₹5,000 put in only once, now, with the monthly saving as it is: ₹8,250 left to save, reached on 3 February 2027, 23 days sooner.';
  const day = (x: string, before = '') => stated(x, before, [], once, () => [], { facts: [], names: [], now: new Date(DEMO_NOW) } as never).filter(Boolean).join(' ');
  assert.match(day('Put that in today, and you finish on 3 February 2027.', 'You have ₹13,731 free.'), /₹5,000 put in once/);
  assert.equal(day('It finishes on 3 February 2027 then.', 'Put ₹5,000 in today.'), '');
  const pays = { facts: [{ amount: 2_400, is: 'monthly', of: 'loan' }], names: [], now: new Date(DEMO_NOW) } as never;
  assert.match(stated('Right now there is no EMI due.', '', [], '', () => [], pays).filter(Boolean).join(' '), /They pay ₹2,400 a month/);
});

test('the whole bank called extra is sent back in Hinglish too', async () => {
  Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Bank mein ₹32,730 extra hai.'), says('Bank mein ₹32,730 hain, aur usmein se ₹13,731 extra hain.')], found: [], shop: undefined });
  const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })('bank mein kitna hai?', on, s));
  assert.doesNotMatch(turn.say, /32,730\S* extra/);
});

test('what is usual is never told as what was spent this month', async () => {
  const ask = async (say: string) => {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says(say), says('Half as many keeps about ₹320 a month.')], found: [], shop: undefined });
    return (await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })('what if I take half as many cabs?', on, s))).turn.say;
  };
  assert.doesNotMatch(await ask('₹645 was spent on cabs this month.'), /645/);
  assert.match(await ask('You usually spend ₹645 a month on cabs.'), /645/);
  assert.match(await ask('Half as many keeps ₹323 a month. With this extra ₹323 a month, Goa is reached on 24 February.'), /24 February/);
  assert.doesNotMatch(await ask('Half as many keeps ₹323 a month. With ₹645 more a month, Goa is reached on 24 February.'), /645/);
});

test('money a friend wants back, for whoever is short, and money a friend wants to borrow', async () => {
  const saw = async (heard: string, who: typeof l) => {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.')], found: [], shop: undefined });
    await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => who, now: () => new Date(DEMO_NOW) })(heard, on, s));
    return server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
  };
  assert.match(await saw('my friend wants to borrow 10000, should I give it?', l), /It is money to lend/);
  assert.doesNotMatch(await saw('my friend owes me 10000, should I ask for it now?', l), /money they were lent/);
});

test('a reminder right after a bill is made, and one that was not made is never told', async () => {
  const talk = newTalk();
  const ask = async (heard: string, ...replies: string[]) => {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: replies.map((x) => says(x)), found: [], shop: undefined });
    return (await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s))).turn;
  };
  await ask('mera sbi card ka bill abhi bhar do', 'Main pay nahi kar sakta. Poora bill **₹6,320** hai, 5 January tak.');
  const made = await ask('theek hai, yaad dila dena');
  assert.equal(made.by, 'phone');
  assert.ok(made.cards.length);
  assert.ok(claims('Main aapke liye reminder set kar raha hoon.') && claims("I'm setting a reminder for you.") && !claims('Aap reminder set kar sakte hain.'));
});

test('he speaks to them, and not of them', () => {
  const said = (say: string, heard: string) => check({ say, show: [] }, { known: new Set([150_000]), sources: [], names: undefined as never, heard }).say;
  assert.match(said('Haan, yeh unke kaam ka ho sakta hai. Pehle unhe regime dekhna hai.', 'mere kaam ka hai?'), /aapke kaam.*aapko regime/);
  assert.match(said('Haan, unke paas abhi paise kam hain.', 'mera dost paise maang raha hai, du kya?'), /unke/);
});

test('so many months to get there are the ones that were worked out', () => {
  const results = 'When it works: in about 6 months, on 1 June, from what a usual month leaves.';
  const said = (x: string) => stated(x, '', [], results, () => [], { facts: [], names: [], now: new Date(DEMO_NOW) } as never).filter(Boolean).join(' ');
  assert.match(said('That is the pace to reach it, in roughly 4 to 5 months.'), /about 6 months, and not 4 to 5 months/);
  assert.equal(said('You get there in about 6 months.'), '');
  assert.equal(said('It takes 5 to 6 months to reach it.'), '');
  assert.equal(said('Keep three months of spending aside.'), '');
  assert.match(said('4 mahine mein ho jayega.'), /about 6 months/);
});

test('a good answer that ends in a loop is kept without it', () => {
  const loop = 'सबसे पहले बजाज फाइनेंस की EMI ₹2,400 दीजिए। बीमा भी समय पर रखें।' + '  ।'.repeat(300);
  assert.equal(unlooped(loop), 'सबसे पहले बजाज फाइनेंस की EMI ₹2,400 दीजिए। बीमा भी समय पर रखें।');
  assert.equal((mended('answer', { say: loop, show: [] }) as { say: string }).say.length < 80, true);
  for (const x of ['A crore is ₹10000000, and that is a lot.', 'Yes, it fits. ₹840 is left.', '- One\n- Two\n- Three', 'word '.repeat(140).trim()]) assert.equal(unlooped(x), x);
});

test('a bank below zero is never called above it', () => {
  const p = { facts: [{ amount: 4_500, is: 'overdrawn' }], names: [], now: new Date(DEMO_NOW) } as never;
  const said = (x: string) => stated(x, '', [], '', () => [], p).filter(Boolean).join(' ');
  assert.match(said('You have ₹35,500, so the bank is already above zero.'), /₹4,500 below zero now/);
  assert.equal(said('Your pay brings it back above zero on 1 January.'), '');
});

test('nothing comes off again from what is left after the bills', () => {
  const p = { facts: [{ amount: 13_731, is: 'free' }, { amount: 18_398, is: 'stays', of: 'usual month' }, { amount: 7_998, is: 'bill', of: 'regular' }, { amount: 6_320, is: 'bill', of: 'cards' }, { amount: 6_630, is: 'monthly', of: 'goa' }, { amount: 22_500, is: 'target', of: 'goa' }], given: new Set(), names: [], now: new Date(DEMO_NOW) } as never;
  const said = (x: string, before = '') => stated(x, before, [], '', () => [], p).filter(Boolean).join(' ');
  assert.match(said('एक आम महीने में ₹18,398 बचते हैं, पर उसमें से ₹7,998 की किस्तें और बिल पहले निकल जाते हैं।'), /₹18,398 is what stays after ₹7,998 is paid already/);
  assert.match(said('That leaves ₹7,411 still needed.', 'Put the ₹13,731 aside today, and keep ₹6,320 for the card bill.'), /Leave ₹7,411 out/);
  assert.match(said('Usmein se ₹6,320 card ka bill jayega.', 'Aapke paas ₹13,731 free hai.'), /nothing of it comes off again/);
  assert.equal(said('Out of that, ₹6,630 goes to the Goa trip.', 'A usual month leaves ₹18,398.'), '');
  assert.equal(said('Out of that, ₹8,460 is owed on cards.', 'The bank has ₹32,730.'), '');
});

test('every title the phone gives a sum of its own passes the server', async () => {
  const before = { say: 'All four keep **₹1,748 a month**.', cards: [], heard: 'x' } as never;
  for (const lang of LANGS) { const read = keptInYear('how much in a year?', before, lang); assert.equal(read && argsProblem(read.name, read.args), undefined, lang); assert.ok(read, lang); }
});

test('somebody who is short is told so, and how it is put right', async () => {
  const l = JSON.parse(JSON.parse(readFileSync(new URL('../../../public/people/emis.json', import.meta.url), 'utf8')).spendiq).state;
  Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.')], found: [], shop: undefined });
  await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => ({ skips: [], wishes: [], otherGoals: [], told: [], watches: [], choices: {}, ...l }), now: () => new Date(DEMO_NOW) })('am I in trouble?', on, s));
  assert.match(server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n'), /this month is short, and it can be put right\. ₹9,148 is missing.*At least the minimum of ₹613/s);
});

test('a budget made again after a question about it is the same budget', () => {
  const cats = seedCategories as never;
  assert.deepEqual(limitAgain('ok make it 5500', ['set my food budget to 5000', 'is that too strict?'], cats), { budget: 'food', amount: 5500 });
  assert.equal(limitAgain('ok make it 5500', ['set my food budget to 5000', 'can I buy shoes for 3000?'], cats), undefined);
});
