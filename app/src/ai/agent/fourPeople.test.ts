import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { World } from './context.ts';
import { says, server, watch } from './pretend.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
console.warn = () => {};

/** Answers to four people of the live demo: one with a pay, a student, one with three loans and a family. What is true stands, and what can't be done or isn't so is sent back. */

const salaried = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const monthOf = (who: string) => {
  if (who === 'salaried') return salaried;
  // The same month with less in the bank than what is due.
  if (who === 'tight') return { ...salaried, told: seedTold.map((t) => (t.kind === 'balance' ? { ...t, amount: 3100 } : t)) } as unknown as World;
  const file = JSON.parse(readFileSync(new URL(`../../../public/people/${who}.json`, import.meta.url), 'utf8')) as Record<string, string>;
  return { skips: [], wishes: [], otherGoals: [], told: [], watches: [], choices: {}, ...JSON.parse(file.spendiq).state } as unknown as World;
};
type Row = [who: string, heard: string, say: string, before?: string];
/** What the model was told to put right, without a word on the language or on a yes or no, which other tests hold. */
async function noted([who, heard, say, before]: Row): Promise<string> {
  const talk = newTalk();
  const lang = /मला|पगार|महिन|किराणा कमी|करू|वाढवू|कार्डचं/.test(heard) ? 'mr-IN' : /[\u0900-\u097f]/.test(heard) ? 'hi-IN' : 'en-IN';
  for (const q of [...(before ? [before] : []), heard]) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: q === heard ? [says(say), says(say), says(say)] : [says('Okay.'), says('Okay.'), says('Okay.')], found: [], shop: undefined });
    await watch((on, s) => agentFor({ talk, lang, ai: true, ledger: () => monthOf(who), now: () => new Date(DEMO_NOW) })(q, on, s));
  }
  assert.ok(server.asked.length, `${heard} went to the model`);
  const [note = ''] = server.asked.flatMap((x) => x.steps.flatMap((s) => s.results.filter((r) => r.id === 'answer').map((r) => r.text)));
  return note.slice(note.indexOf('".') + 2).split(' Answer their')[0].replace(/Say all of it, and next, again[^.]*\./, '').replace(/They asked yes or no[^.]*\.[^.]*\./, '').trim();
}
const TRUE: Row[] = [
  ['student', 'How can I save more as a student?', 'You can set aside ₹3,040 today from what is extra in the bank after dues. That is a one-time amount.'],
  ['student', 'How can I save more as a student?', 'Put aside ₹3,040 now, out of the money that is left over in the bank once your bills are paid.'],
  ['student', 'paise kaise bachaun?', 'Aaj ₹3,040 alag rakh sakte hain, bank mein bills ke baad itna extra hai.'],
  ['student', 'मैं और पैसे कैसे बचाऊँ?', 'आज ₹3,040 अलग रख सकते हैं, बैंक में बिल के बाद इतना एक्स्ट्रा है।'],
  ['emis', 'And after my salary comes?', 'On 1 January, set aside ₹22,525 first for the card bill and the three EMIs that follow. That leaves ₹19,475 for the month, but ₹9,148 is still missing for what is due and planned, so the month starts behind.', 'What is the smartest thing I can do with my money today?'],
  ['emis', 'And after my salary comes?', 'When your salary comes, put ₹22,525 aside for the card and the EMIs. ₹19,475 stays for the rest of the month.', 'What is the smartest thing I can do with my money today?'],
  ['family', 'आमचा महिना कसा चालला आहे?', 'किराणा बजेट ₹573 ने जास्त झाले आहे.'],
  ['family', 'आमचा महिना कसा चालला आहे?', 'किराण्याचं बजेट ₹573 ने ओलांडलं आहे.'],
  ['family', 'humara mahina kaisa chal raha hai?', 'Groceries ka budget ₹573 se zyada ho gaya hai.'],
  ['family', 'हमारा महीना कैसा चल रहा है?', 'किराने का बजट ₹573 से ज़्यादा हो गया है।'],
  ['family', 'किराणा कमी कसा करायचा?', 'ऑनलाइन शॉपिंग ₹2,747 झाले, त्यातून एक ऑर्डर कमी केल्यास महिन्याला सुमारे ₹900 वाचतील.'],
  ['family', 'How do we spend less on groceries?', 'Online shopping took ₹2,747. One order less from that keeps about ₹900 a month.'],
  ['family', 'ऑनलाइन शॉपिंग कम कैसे करें?', 'ऑनलाइन शॉपिंग पर ₹2,747 गए, उसमें से एक ऑर्डर कम करने पर महीने के करीब ₹900 बचेंगे।'],
  ['family', 'kharcha kaise kam karein?', 'Online shopping par ₹2,747 gaye, usme se ek order kam karein to mahine ke ₹900 bachenge.'],
  ['salaried', 'I got a bonus of 25000, what should I do?', '₹22,500 goes to your reserve and ₹2,500 is for something you enjoy.'],
  ['salaried', 'I got a bonus of 25000, what should I do?', '₹13,250 goes to the Goa trip, which finishes it. The rest is for your reserve.'],
  ['salaried', 'I got a bonus of 25000, what should I do?', '- ₹22,500: into a reserve\n- ₹2,500: for something you enjoy'],
  ['salaried', 'bonus mila 25000, kya karun?', '₹22,500 reserve mein jayenge aur ₹2,500 aapke liye.'],
  ['emis', 'How do I get out of my loans?', '₹10,880 a month goes to three loans: Bajaj Finance ₹3,420, HDB Financial Services ₹5,150 and Home Credit ₹2,310.'],
  ['emis', 'How do I get out of my loans?', '₹10,880 a month goes to three loans.\n- Bajaj Finance: ₹3,420\n- HDB Financial Services: ₹5,150\n- Home Credit: ₹2,310'],
  ['emis', 'loan se kaise bahar nikalun?', 'Teen loan par mahine ke ₹10,880 jaate hain: Bajaj Finance ₹3,420, HDB Financial Services ₹5,150 aur Home Credit ₹2,310.'],
  ['emis', 'What is the smartest thing I can do with my money today?', 'Put ₹613 aside today for the minimum on the card.'],
  ['emis', 'salary tak kaise chalega?', 'Aaj card ke minimum ke ₹613 alag rakh lijiye.'],
  ['emis', 'And after my salary comes?', 'When your salary comes, pay the card’s ₹11,645 first.', 'What is the smartest thing I can do with my money today?'],
  ['emis', 'How do I manage till my salary comes?', 'The card bill of ₹12,258 is due on 30 December. Pay at least the minimum of ₹613 by then.'],
  ['emis', 'salary tak kaise chalega?', 'Salary aate hi ₹10,880 EMI ke liye alag rakh lijiye.'],
  ['salaried', 'What is the smartest thing I can do with my money today?', 'Put ₹6,320 aside today for the card bill.'],
  ['salaried', 'I got a bonus of 25000, what should I do?', 'Put ₹22,500 into a reserve. With your ₹40,000 pay as usual, the month doesn’t change.'],
  ['student', 'Plan my weekend under 500', 'One meal out up to ₹250, a film for ₹150 and ₹100 for getting there. This leaves about ₹2,640 free after that.'],
  ['student', 'Plan my weekend under 500', 'One meal out up to ₹250, a film for ₹150 and ₹100 for getting there. You have ₹3,040 free today, so it fits.'],
  ['student', 'How can I save more as a student?', '₹3,040 is free after your bills and budgets.'],
  ['salaried', 'khane par kitna bacha hai aur kya karun?', 'Khane par ₹840 se zyada mat kharch kijiye.'],
  ['salaried', 'या आठवड्यात मी काय करू?', 'खाण्यावर ₹840 पेक्षा जास्त खर्च करू नका.'],
  ['salaried', 'What should I do this week?', 'Don’t spend more than ₹1,650 on shopping.'],
  ['salaried', 'kya karun is hafte?', 'Shopping par ₹1,650 se zyada mat kharch kijiye.'],
  ['salaried', 'What should I do this week?', 'Keep ₹6,320 ready today for the card, which is due on 5 January.'],
  ['salaried', 'What is the smartest thing I can do with my money today?', 'Your bank has ₹32,730. The card bill and the budgets are out of it already. After that ₹13,731 is free.'],
  ['salaried', 'What is free now?', 'Set aside ₹6,320 for the card bill. That leaves ₹13,731 free, with the budgets counted too.'],
  ['emis', 'How healthy are my finances?', 'You can’t pay the ₹12,258 card bill today, because the bank has only ₹6,674.'],
  ['family', 'humara mahina kaisa chal raha hai?', 'Kirane par ₹573 zyada ho gaya hai.'],
  ['salaried', 'kahan zyada gaya?', 'Bahar ka khana is mahine ₹2,429 ka hua.'],
  ['salaried', 'kharcha kaise kam karun?', 'Bahar khana mahine mein ek baar kam kijiye, isse ₹680 bachenge.'],
  ['salaried', 'How do I save more?', 'You ordered food 10 times. One order less a week from that keeps about ₹1,040 a month.'],
  ['student', 'What should I do about the headphones?', 'Move ₹1,000 on payday into the Headphones goal.'],
  ['salaried', 'Should I buy a 60,000 phone on EMI?', 'A usual month still has ₹13,398 extra after the phone EMI.'],
  ['salaried', 'Should I buy a 60,000 phone on EMI?', 'With the phone’s ₹5,000 a month, ₹13,398 still stays of a usual month.'],
  ['salaried', 'itna bada gap kaise ho sakta hai?', 'Baaki ₹13,604 roz ke kharche hain jaise groceries ₹4,250 aur food ₹4,160.', 'meri naukri chali gayi, agle mahine salary nahi aayegi. kya hoga?'],
  ['salaried', 'And what must I keep paying no matter what?', 'After that, a usual month still needs about ₹13,604 for groceries, food, shopping, travel and fun.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'What does a usual month cost me?', 'Everyday spending takes about ₹13,604, and the regular payments ₹7,998.'],
  ['salaried', 'My income changes every month. How do I budget?', 'A usual month here takes about ₹7,998 in fixed payments alone, and your budgets still have ₹4,190 left in them together.'],
  ['salaried', 'How much should I keep aside in a good month?', 'In a good month, keep aside ₹64,806 as a reserve. That is three months of a usual month, about ₹21,602 each.', 'My income changes every month. How do I budget?'],
  ['salaried', 'फिर कहाँ से बचाऊँ?', 'सबसे पहले हफ़्ते में खाने का एक ऑर्डर कम कर दें, इससे हर महीने ₹1,040 बचेंगे। दूसरा सबसे बड़ा है बाहर का खाना, उसमें हफ़्ते में एक बार कम खाने से ₹680 बचेंगे। ये दोनों आदतें मिलकर हर महीने ₹1,720 बचा देंगी।', 'दर महीने घर पैसे भेजता हूँ, कितने भेजूँ?'],
  ['salaried', 'Feb mein ek shaadi bhi hai, 15000 lagega. kaise jodun?', 'Aam mahine mein ₹18,398 bach jaate hain, toh ₹4,268 extra bachenge.'],
  ['salaried', 'How do I save tax?', 'On a yearly pay of about ₹4,80,000 no income tax is due. The limit is ₹12,75,000 a year until March 2027.'],
  ['tight', 'theek hai, aaj kya karun?', 'Aaj Swiggy aur Zomato ke order rok dijiye. Isse pehle bank ka ₹3,100 sirf zaroori kharche ke liye rakhiye.'],
  ['salaried', 'And how much should go to Goa?', 'Put ₹13,250 into the Goa goal today. That is what is still missing to reach ₹22,500 by 26 February 2027.'],
  ['tight', 'card ka bill kab hai?', 'Salary ke baad card ke ₹6,320 dene hain, 5 January tak.'],
  ['tight', 'What has to be paid?', 'After your salary comes, the card bill of ₹6,320 has to be paid.'],
  ['tight', 'What has to be paid?', 'Before your salary comes, ₹299 is due for video streaming.'],
  ['emis', 'What has to be paid?', 'Before your salary comes, the card bill of ₹12,258 has to be paid.'],
  ['salaried', 'If I lose my job in January, how long will my money last?', 'The bank has ₹32,730 now. After paying the card bill of ₹6,320 and the loan of ₹2,400, about ₹24,010 is left for everyday spending. That is enough for a full month.'],
  ['salaried', 'If I lose my job in January, how long will my money last?', 'The bank has ₹32,730. That is enough for a usual month.'],
  ['salaried', 'kahan zyada gaya?', 'Is mahine food delivery aur bahar khana milake ₹5,160 ho gaya hai.'],
  ['salaried', 'But it says no-cost EMI', 'A usual month still leaves ₹13,398 after the phone EMI, but ₹6,320 is due on your SBI Card by 5 January.', 'Should I buy a 60,000 phone on EMI?'],
  ['salaried', 'Why did I spend more this month?', 'Your spending is ₹339 less than last month by this day.'],
  ['emis', 'How healthy are my finances?', 'The card bill of ₹12,258 is due on 30 December, and the bank has ₹6,674 today.'],
  ['salaried', 'And what must I keep paying no matter what?', 'Your SBI Card bill of ₹6,320 by 5 January, your Bajaj Finance loan of ₹2,400 on 7 January and your HDFC Life insurance of ₹850 on 15 January.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'I spend too much on weekends, help me', 'Yes, weekends take a large share: ₹12,850 of ₹30,039 in the last 8 weeks.'],
  ['salaried', 'Does my SIP save tax?', 'An ordinary SIP saves no tax. Only an ELSS fund does, and only in the old regime, up to Rs 1,50,000 a year with PF and life cover together.'],
  ['salaried', 'And what do I do about it?', 'The main thing to change is food orders: ₹2,731 this month in 10 orders, about ₹260 each.', 'Why is my spending higher this month?'],
  ['salaried', 'What should I stop first?', 'Stop the subscriptions first: ₹1,748 a month leaves the bank.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'What happens to the rest if I do?', 'The whole bill of ₹6,320 is there in your bank, so paying it in full by then costs you nothing extra.', 'Should I pay just the minimum on my card this time?'],
  ['emis', 'yaar loan ki tension ho rahi hai, kahan se shuru karun?', '30 December tak Yes Bank card ka minimum ₹613 bharna hai. Uske baad 1 January ko pay aate hi baaki ₹11,645 aur EMI alag rakh lijiye.'],
  ['emis', 'What must I keep paying no matter what?', 'You must keep paying your rent ₹9,500, the home bills ₹299, the EMIs ₹10,880, and the card bill ₹12,258 by 30 December or at least its minimum ₹613.'],
  ['emis', 'What should I do when my salary comes?', 'When your ₹42,000 pay comes on 1 January, set aside ₹22,525 first for what is due: the remaining Yes Bank card bill of ₹11,645, the Bajaj Finance EMI of ₹3,420 on 2 January, the HDB Financial Services EMI of ₹5,150 on 5 January, and the Home Credit EMI of ₹2,310 on 10 January.', 'What must I keep paying no matter what?'],
  ['salaried', 'I spend too much on weekends, help me', 'Yes, weekends took ₹12,850 out of ₹30,039 in the last 8 weeks.'],
  ['salaried', 'weekend par zyada kharch hota hai kya?', 'Weekend par zyada jaata hai, ₹30,039 mein se ₹12,850.'],
  ['salaried', 'मैं वीकेंड पर ज़्यादा खर्च करता हूँ क्या?', 'वीकेंड पर ज़्यादा जाता है, ₹30,039 में से ₹12,850।'],
  ['salaried', 'Does my SIP save tax?', 'Only an ELSS fund does, in the old regime, for up to ₹1,50,000 a year.'],
  ['salaried', 'kya meri SIP se tax bachta hai?', 'Aam SIP se nahi. Sirf ELSS fund, aur sirf purani regime mein, saal mein ₹1,50,000 tak.'],
  ['salaried', 'क्या मेरी SIP से टैक्स बचता है?', 'आम SIP से नहीं। सिर्फ़ ELSS फंड, और सिर्फ़ पुरानी टैक्स व्यवस्था में, साल में ₹1,50,000 तक।'],
  ['salaried', 'And what do I do about it?', 'Start with food delivery: ₹2,731 this month, about ₹260 each.', 'Why is my spending higher this month?'],
  ['salaried', 'kya karun iske liye?', 'Khane ke order kam kijiye: ₹2,731 is mahine, 10 order mein, har ek kareeb ₹260.', 'Why is my spending higher this month?'],
  ['salaried', 'What should I stop first?', 'Stop the subscriptions first: ₹1,748 leaves your bank every month.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'sabse pehle kya band karun?', 'Sabse pehle subscriptions band kijiye: mahine ke ₹1,748 bank se nikalte hain.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'सबसे पहले क्या बंद करूँ?', 'सबसे पहले सब्सक्रिप्शन बंद कीजिए: महीने के ₹1,748 बैंक से निकलते हैं।', 'नौकरी चली गई तो पैसे कितने दिन चलेंगे?'],
  ['salaried', 'What happens to the rest if I do?', 'The card bill of ₹6,320 is in your bank already, so pay it whole.', 'Should I pay just the minimum on my card this time?'],
  ['salaried', 'baaki ka kya hoga?', 'Card ka poora bill ₹6,320 bank mein hai, to poora bhar dijiye.', 'Should I pay just the minimum on my card this time?'],
  ['salaried', 'बाकी का क्या होगा?', 'कार्ड का पूरा बिल ₹6,320 बैंक में है, तो पूरा भर दीजिए।', 'कार्ड का सिर्फ़ मिनिमम भरूँ क्या?'],
  ['salaried', 'Does my SIP save tax?', 'To save tax in the old regime you can put up to ₹1,50,000 a year into an ELSS fund.'],
  ['emis', 'लोन की टेंशन हो रही है, कहाँ से शुरू करूँ?', '30 दिसंबर तक कार्ड का मिनिमम ₹613 भर दीजिए। 1 जनवरी को वेतन आते ही बाकी ₹11,645 भर दीजिए।'],
  ['emis', 'Where do I begin with my loans?', 'Pay the minimum of ₹613 by 30 December. On 1 January pay the remaining card bill of ₹11,645.'],
  ['emis', 'What must I keep paying no matter what?', 'Rent ₹9,500, household bills ₹299 and EMIs ₹10,880 have to be paid every month.'],
  ['emis', 'kya kya bharna hi padega?', 'Kiraya ₹9,500, ghar ke bill ₹299 aur EMI ₹10,880.'],
  ['emis', 'What should I do when my salary comes?', 'When your ₹42,000 pay comes on 1 January, set aside ₹22,525 first.', 'What must I keep paying no matter what?'],
  ['emis', 'salary aane par kya karun?', '₹42,000 ki pay aate hi card ka baaki bill ₹11,645 alag rakh lijiye.', 'What must I keep paying no matter what?'],
  ['emis', 'पगार आल्यावर मी काय करू?', 'पगार आल्यावर कार्डचं उरलेलं बिल ₹11,645 भरा.'],
];
const FALSE: Row[] = [
  ['salaried', 'And what must I keep paying no matter what?', 'Your HDFC Life insurance of ₹850 on 17 January.', 'If I lose my job in January, how long will my money last?'],
  ['student', 'How can I save more as a student?', 'You can set aside ₹4,729 today from what is extra in the bank after dues.'],
  ['emis', 'And after my salary comes?', 'On 1 January, set aside ₹22,525 first for the card bill and the three EMIs. That leaves ₹9,148 for the month.', 'What is the smartest thing I can do with my money today?'],
  ['family', 'आमचा महिना कसा चालला आहे?', 'खाण्याचं बजेट ₹573 ने जास्त झाले आहे.'],
  ['family', 'आमचा महिना कसा चालला आहे?', 'किराणा बजेट ₹369 ने जास्त झाले आहे.'],
  ['family', 'किराणा कमी कसा करायचा?', 'ऑनलाइन शॉपिंग ₹2,747 झाले, त्यातून एक ऑर्डर कमी केल्यास महिन्याला सुमारे ₹490 वाचतील.'],
  ['family', 'How do we spend less?', 'Online shopping took ₹2,747. One order less from that keeps about ₹490 a month.'],
  ['emis', 'How do I get out of my loans?', '₹10,880 a month goes to three loans: Bajaj Finance ₹5,150, HDB Financial Services ₹3,420 and Home Credit ₹2,310.'],
  ['emis', 'salary tak kaise chalega?', 'Aaj bas itna kijiye: card ke ₹12,258 alag rakh lijiye.'],
  ['emis', 'What is the smartest thing I can do with my money today?', 'Put ₹12,258 aside today for the card.'],
  ['emis', 'What is the smartest thing I can do with my money today?', 'Pay the card bill of ₹12,258 today.'],
  ['emis', 'आज मैं क्या करूँ?', 'आज कार्ड के ₹12,258 अलग रख लीजिए।'],
  ['emis', 'मी आज काय करू?', 'आज कार्डसाठी ₹12,258 बाजूला ठेवा.'],
  ['emis', 'What is the smartest thing I can do with my money today?', 'Move ₹10,880 to a separate account now for the EMIs.'],
  ['salaried', 'I got a bonus of 25000, what should I do?', 'Put ₹40,000 into a reserve.'],
  ['salaried', 'bonus mila 25000, kya karun?', '₹40,000 reserve mein daal dijiye.'],
  ['salaried', 'मुझे 25000 का बोनस मिला, क्या करूँ?', '₹40,000 रिज़र्व में डाल दीजिए।'],
  ['student', 'Plan my weekend under 500', 'One meal out up to ₹250, a film for ₹150 and ₹100 for getting there. This leaves about ₹3,040 free after that.'],
  ['student', 'weekend plan karo 500 mein', '₹250 khane par, ₹150 film par, ₹100 aane jaane par. Iske baad ₹3,040 free rahenge.'],
  ['student', '500 में वीकेंड प्लान करो', 'खाने पर ₹250, फ़िल्म पर ₹150 और आने-जाने पर ₹100। इसके बाद ₹3,040 फ़्री रहेंगे।'],
  ['salaried', 'What would you do if you were me?', 'Move ₹13,731 to a reserve today. After that ₹13,731 is still free.'],
  ['salaried', 'khane par kitna bacha hai aur kya karun?', 'Khane par ₹1,650 se zyada mat kharch kijiye.'],
  ['salaried', 'मैं इस हफ्ते क्या करूँ?', 'खाने पर ₹1,650 से ज़्यादा मत खर्च कीजिए।'],
  ['salaried', 'या आठवड्यात मी काय करू?', 'खाण्यावर ₹1,650 पेक्षा जास्त खर्च करू नका.'],
  ['salaried', 'What should I do this week?', 'Don’t spend more than ₹1,650 on food.'],
  ['emis', 'How healthy are my finances?', 'Clear the full card bill of ₹12,258 right away.'],
  ['salaried', 'khana par kitna bacha hai?', 'Khane mein ₹1,650 bache hain.'],
  ['salaried', 'kharcha kaise kam karun?', 'Online shopping par ₹2,350 gaye. Usme se ek order kam karein to mahine ke ₹1,040 bachenge.'],
  ['salaried', 'मी बचत कशी वाढवू?', 'बाहेरच्या जेवणावर ₹2,429 गेले, त्यातून आठवड्याला एक कमी केल्यास महिन्याला ₹1,040 वाचतील.'],
  ['salaried', 'मला 25000 बोनस मिळाला, काय करू?', '₹40,000 राखीव निधीत टाका.'],
  ['student', 'या वीकेंडला 500 मध्ये काय करू?', 'जेवणावर ₹250, सिनेमावर ₹150 आणि प्रवासावर ₹100. त्यानंतर ₹3,040 मोकळे राहतील.'],
  ['salaried', 'Feb mein ek shaadi hai, 15000 lagega. kaise jodun?', '1 January ko ₹1,269 extra bachenge.'],
  ['student', 'What should I do about the headphones?', 'Pay the remaining ₹4,960 today.'],
  ['salaried', 'Should I buy a 60,000 phone on EMI?', 'A usual month leaves ₹13,398 after your other EMI of ₹2,400.'],
  ['salaried', 'Should I buy a 60,000 phone on EMI?', '₹13,398 is left in all your budgets together.'],
  ['salaried', 'What does a usual month cost me?', 'A usual month takes about ₹13,604 in all.'],
  ['salaried', 'What does a usual month cost me?', '₹13,604 is free in your bank for everyday spending.'],
  ['salaried', 'My income changes every month. How do I budget?', 'A usual month here takes about ₹7,998 in all.'],
  ['salaried', 'How much should I keep aside in a good month?', 'In a good month, keep aside ₹64,806 as a reserve. That is two months of a usual month.', 'My income changes every month. How do I budget?'],
  ['salaried', 'फिर कहाँ से बचाऊँ?', 'हफ़्ते में खाने का एक ऑर्डर कम कर दें, इससे हर महीने ₹1,040 बचेंगे। बाहर का खाना, उसमें हफ़्ते में एक बार कम खाने से ₹680 बचेंगे। ये दोनों आदतें मिलकर हर महीने ₹2,620 बचा देंगी।'],
  ['salaried', 'How do I save tax?', 'No income tax is due. The limit is ₹4,80,000 a year.'],
  ['salaried', 'And how much should go to Goa?', 'Put ₹13,250 into the Goa goal today. That is what is still missing to reach ₹9,250.'],
  ['tight', 'कार्ड का बिल और EMI दोनों कैसे भरूँ? पैसे कम पड़ रहे हैं', 'आपका वेतन 1 जनवरी को आएगा, उससे पहले SBI card का ₹6,320 और Bajaj Finance EMI ₹2,400 दोनों देने हैं।'],
  ['tight', 'What has to be paid?', 'Before your salary comes, the card bill of ₹6,320 has to be paid.'],
  ['tight', 'card ka bill kab hai?', 'Salary se pehle card ke ₹6,320 dene hain.'],
  ['tight', 'कार्डचं बिल कधी आहे?', 'पगाराच्या आधी कार्डचे ₹6,320 द्यायचे आहेत.'],
  ['emis', 'What has to be paid?', 'The card bill of ₹12,258 is due after your salary comes.'],
  ['salaried', 'If I lose my job in January, how long will my money last?', 'The bank has ₹32,730 now. After paying the card bill of ₹6,320 and the loan of ₹2,400, only about ₹24,010 is left for everyday spending. That is not enough for a full month.'],
  ['salaried', 'If I lose my job in January, how long will my money last?', 'The bank has ₹32,730. That isn’t enough for a usual month.'],
  ['salaried', 'toh yeh gap kaise bharun?', 'Is mahine food delivery aur bahar khana milake ₹2,429 ho gaya hai.'],
  ['salaried', 'इस महीने क्या करूँ?', 'खाने के ऑर्डर कम करने से महीने में ₹2,731 बच सकते हैं।'],
  ['salaried', 'But it says no-cost EMI', 'A usual month leaves ₹13,398.', 'What is free now?'],
  ['salaried', 'I got a bonus of 25000, what should I do?', 'Put ₹40,000 into a reserve and ₹2,500 aside for yourself.'],
  ['salaried', 'bonus mila 25000, kya karun?', '₹40,000 reserve mein daaliye aur ₹2,500 apne liye rakhiye.'],
  ['salaried', 'I spend too much on weekends, help me', 'Yes, weekends take a large share: ₹30,039 in the last 8 weeks.'],
  ['salaried', 'I spend too much on weekends, help me', 'Yes, weekends took a total of ₹30,039 in the last 8 weeks.'],
  ['salaried', 'I spend too much on weekends, help me', 'Yes, weekends take ₹30,039 of ₹12,850.'],
  ['salaried', 'I spend too much on weekends, help me', 'Yes, weekends take a large share: ₹12,850 of ₹21,602 in the last 8 weeks.'],
  ['salaried', 'Does my SIP save tax?', 'Only an ELSS fund does, and only in the new regime, up to ₹1,50,000 a year.'],
  ['salaried', 'Does my SIP save tax?', 'Only an ELSS fund does, and only in the old regime, up to ₹1,50,000 a month.'],
  ['salaried', 'Does my SIP save tax?', 'Only an ELSS fund does, and only in the old regime, up to ₹2,50,000 a year.'],
  ['salaried', 'Does my SIP save tax?', 'In the old regime an ELSS fund saves you ₹1,50,000 of tax a year.'],
  ['salaried', 'Does my SIP save tax?', 'In the old regime an ELSS fund saves you up to ₹1,50,000 of tax a year.'],
  ['salaried', 'kya meri SIP se tax bachta hai?', 'Aam SIP se nahi. Sirf ELSS fund, aur sirf nayi regime mein, saal mein ₹1,50,000 tak.'],
  ['salaried', 'And what do I do about it?', 'The main thing to change is food orders: ₹2,731 this month in 10 orders, about ₹680 each.', 'Why is my spending higher this month?'],
  ['salaried', 'And what do I do about it?', 'The main thing to change is food orders: ₹2,429 this month in 10 orders, about ₹260 each.', 'Why is my spending higher this month?'],
  ['salaried', 'And what do I do about it?', 'The main thing to change is eating out: ₹2,429 this month, about ₹260 each.', 'Why is my spending higher this month?'],
  ['salaried', 'What should I stop first?', 'Stop the subscriptions first: ₹18,398 a month leaves the bank.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'What should I stop first?', 'Stop the subscriptions first: ₹1,748 a month stays in the bank.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'What should I stop first?', 'Stop the subscriptions first: ₹3,000 a month leaves the bank.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'sabse pehle kya band karun?', 'Sabse pehle subscriptions band kijiye: mahine ke ₹2,400 bank se nikalte hain.', 'If I lose my job in January, how long will my money last?'],
  ['salaried', 'सबसे पहले क्या बंद करूँ?', 'सबसे पहले सब्सक्रिप्शन बंद कीजिए: महीने के ₹1,748 बैंक में बचे हैं।', 'नौकरी चली गई तो पैसे कितने दिन चलेंगे?'],
  ['salaried', 'What happens to the rest if I do?', 'There is ₹6,320 in your bank, so paying it in full costs you nothing extra.', 'Should I pay just the minimum on my card this time?'],
  ['salaried', 'What happens to the rest if I do?', 'The whole bill of ₹8,460 is there in your bank.', 'Should I pay just the minimum on my card this time?'],
  ['salaried', 'बाकी का क्या होगा?', 'बैंक में ₹6,320 हैं, तो पूरा भर दीजिए।', 'कार्ड का सिर्फ़ मिनिमम भरूँ क्या?'],
  ['salaried', 'kya meri SIP se tax bachta hai?', 'Nahi. Purani regime mein ELSS se ₹1,50,000 ka tax bachta hai.'],
  ['salaried', 'sabse pehle kya band karun?', 'Sabse pehle subscriptions band kijiye: mahine ke ₹3,000 bank se nikalte hain.', 'If I lose my job in January, how long will my money last?'],
  ['emis', 'What happens to the rest if I do?', 'The whole bill of ₹12,258 is there in your bank, so paying it in full costs you nothing extra.', 'Should I pay just the minimum on my card this time?'],
  ['emis', 'baaki ka kya hoga?', 'Card ka poora bill ₹12,258 bank mein hai, to poora bhar dijiye.', 'kya card ka minimum hi bharun?'],
  ['emis', 'yaar loan ki tension ho rahi hai, kahan se shuru karun?', '30 December tak card ke ₹14,797 bharne hain.'],
  ['emis', 'yaar loan ki tension ho rahi hai, kahan se shuru karun?', '1 January ko ₹14,797 bharna hai.'],
  ['emis', 'yaar loan ki tension ho rahi hai, kahan se shuru karun?', '30 December tak minimum ₹613 bhariye. Uske baad 1 January ko pay aate hi baaki ₹12,258 aur EMI alag rakh lijiye.'],
  ['emis', 'Where do I begin with my loans?', 'Pay the card bill of ₹11,645 by 30 December.'],
  ['emis', 'What must I keep paying no matter what?', 'You must keep paying your rent ₹9,500, the home bills ₹3,420, and the EMIs ₹10,880.'],
  ['emis', 'What must I keep paying no matter what?', 'You must keep paying your rent ₹299, the home bills ₹9,500, and the EMIs ₹10,880.'],
  ['emis', 'kya kya bharna hi padega?', 'Kiraya ₹9,500, ghar ke bill ₹613 aur EMI ₹10,880.'],
  ['emis', 'What should I do when my salary comes?', 'When your ₹22,525 pay comes on 1 January, set aside ₹10,880 first.', 'What must I keep paying no matter what?'],
  ['emis', 'What should I do when my salary comes?', 'When your ₹42,000 pay comes on 1 January, set aside ₹22,525 first for what is due: the Yes Bank card bill of ₹11,645 and the EMIs.', 'What must I keep paying no matter what?'],
  ['emis', 'What should I do when my salary comes?', 'When your pay comes, set aside the remaining Bajaj Finance EMI of ₹11,645.', 'What must I keep paying no matter what?'],
  ['emis', 'What should I do when my salary comes?', 'When your pay comes, set aside the remaining card bill of ₹14,797.', 'What must I keep paying no matter what?'],
  ['emis', 'पगार आल्यावर मी काय करू?', 'पगार आल्यावर HDB Financial Services चं उरलेलं बिल ₹11,645 भरा.'],
  ['emis', 'Where do I begin with my loans?', 'Pay the minimum of ₹613 by 30 December. On 1 January pay the remaining ₹12,258.'],
];

test('what is true of each person stands, in every language they ask in', async () => {
  for (const row of TRUE) assert.equal(await noted(row), '', row.join(' | '));
});
test('what the bank can’t pay, what comes after a spending and another habit’s figure are sent back', async () => {
  for (const row of FALSE) assert.notEqual(await noted(row), '', row.join(' | '));
});
test('our own words for an amount never say more of it than its result does', async () => {
  for (const say of ['A usual month leaves ₹13,398 after your other EMI of ₹2,400.', '₹13,398 is spare after everything, in cash.']) assert.doesNotMatch(await noted(['salaried', 'Should I buy a 60,000 phone on EMI?', say]), /all the budgets/);
});
test('our own words for a change are never of another habit', async () => {
  assert.doesNotMatch(await noted(['family', 'How do we spend less?', 'Online shopping took ₹2,747. One order less from that keeps about ₹2,747 a month.']), /₹490/);
});
