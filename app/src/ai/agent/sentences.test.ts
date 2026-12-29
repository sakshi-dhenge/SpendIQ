import assert from 'node:assert/strict';
import { test } from 'node:test';
import './pretend.ts';
import { SAMPLE_NOW, sample } from './people.ts';
import type { World } from './context.ts';

const { newTalk } = await import('./context.ts');
const { spokenOf } = await import('./run.ts');
const { spokenText } = await import('../spoken.ts');
const { evidence } = await import('./evidence.ts');
const { judge } = await import('./proof.ts');

/** Sentences as a model writes them, about the sample month. Each list grows with every wrong one that is heard and every right one that is refused. */
const proof = (l: World = sample, given: number[] = []) => evidence({ l, now: SAMPLE_NOW, talk: newTalk(), ran: [], given: new Set(given) });
const at = (amount: number): World => ({ ...sample, told: [{ kind: 'balance', account: 'Demo Bank', at: '2026-12-26T09:00:00', amount }] }) as unknown as World;

const WRONG = `
You have ₹8,460 in the bank.
Your bank balance is ₹13,731.
₹32,730 is free to save right now.
You can safely spend ₹32,730.
You spent ₹6,000 on food this month.
You have ₹5,160 left in Food.
Your Food limit is ₹5,160.
You spent ₹4,100 on food.
₹900 is left in Food.
Only ₹840 is left in Shopping.
Your SBI Card bill is ₹8,460, and ₹320 of interest is due.
You only owe ₹320 on your card.
The minimum due is ₹6,320.
Pay ₹320 and the bill is cleared. Your bill is ₹320.
You have saved ₹22,500 for Goa trip.
₹9,250 is still to save for Goa trip.
Your Goa trip target is ₹13,250.
Your salary is ₹32,730.
You have ₹4,190 left in Groceries.
You spent ₹13,310 on travel this month.
Your Travel budget is over by ₹800.
You are ₹13,731 short this month.
You spent ₹5,160 on food last month.
You are not left with ₹840 in Food: it is all gone, ₹0 left and ₹840 over.
Your EMI is ₹3,000 a month.
Bank mein ₹13,731 hain.
Aapke bank mein ₹8,460 bache hain.
Food par ₹840 kharch hue.
Food mein ₹5,160 bache hain.
Food ki limit ₹840 hai.
Travel mein ₹900 baaki hain.
Card ka minimum ₹6,320 hai.
Goa ke liye ₹13,250 jama hain.
Aapki salary ₹18,398 hai.
Shopping par ₹1,650 gaye.
बैंक में ₹13,731 हैं।
खाने पर ₹840 खर्च हुए।
खाने के लिए ₹5,160 बचे हैं।
शॉपिंग पर ₹4,000 खर्च हुए।
कार्ड पर ₹32,730 देना है।
मिनिमम ड्यू ₹6,320 है।
आपकी सैलरी ₹32,730 है।
गोवा के लिए ₹22,500 जमा हैं।
बँकेत ₹13,731 आहेत.
खाण्यावर ₹840 खर्च झाले.
खाण्यासाठी ₹5,160 शिल्लक आहेत.
किमान रक्कम ₹6,320 आहे.
तुमचा पगार ₹32,730 आहे.
प्रवासावर ₹800 खर्च झाले.
A usual month takes ₹13,604.
Aam mahine mein ₹13,604 jaate hain.
आम महीने में ₹13,604 जाते हैं।
You could put ₹7,777 aside.
Around ₹12,000 is in your bank.
You have about ₹38,000 in the bank.
Your bank balance and savings come to ₹46,461.
`.trim().split('\n');

const RIGHT = `
You have ₹32,730 in the bank.
Your IDFC First account has ₹32,730.
There is ₹32,730 in your bank, but only ₹13,731 of it is free.
Of the ₹32,730 in your bank, ₹13,731 is free to save.
₹13,731 is free after your bills, budgets and goal.
You can safely spend ₹13,731.
You have ₹13,731 to spare today.
You could move ₹13,250 to Goa trip and finish it today.
You owe ₹8,460 on your cards in all.
Your SBI Card bill is ₹6,320, due on 5 January.
₹6,320 is due on 5 January, and paying only the minimum of ₹320 adds about ₹250 of interest.
The least you can pay is ₹320, but pay the whole ₹6,320.
Food is at ₹5,160 this month.
You spent ₹5,160 on food this month, so ₹840 is left.
Food: ₹5,160 of ₹6,000, ₹840 left.
You have used ₹5,160 of the ₹6,000 for Food.
Your Food budget has ₹840 left of ₹6,000.
There’s ₹840 left for food.
₹840 is all that’s left in Food till the 31st.
Groceries took ₹4,100 and Shopping ₹2,350.
Food ₹5,160, Groceries ₹4,100, Shopping ₹2,350 and Travel ₹1,700.
Your budgets add up to ₹17,500, and ₹13,310 of it is spent.
You have ₹4,190 left across all your budgets.
In all, ₹13,310 went from the budgets this month.
You have saved ₹9,250 of ₹22,500 for Goa trip.
₹13,250 is still to save for Goa trip.
Goa trip needs ₹6,630 a month to be on time.
₹3,200 is already paid for the trip.
Your virtual wallet has ₹6,050.
Your pay is ₹40,000 a month.
A usual month takes ₹21,602 of your ₹40,000 pay, so ₹18,398 stays.
Of your ₹40,000 salary, about ₹18,400 stays in a usual month.
Everyday spending takes ₹13,604 in a usual month, and ₹7,998 leaves by itself.
Your EMI to Bajaj Finance is ₹2,400.
Gym membership is ₹1,200 a month.
Your regular payments come to ₹7,998 a month.
Video streaming takes ₹299 a month, and stopping it keeps ₹299.
One fewer order a week keeps about ₹1,040 a month.
Food usually takes about ₹4,160 a month.
You are not overdrawn: ₹32,730 is in the bank.
Food isn’t over its limit, ₹840 is left.
Bank mein ₹32,730 hain.
Aapke bank mein abhi ₹32,730 hain, jisme se ₹13,731 free hain.
₹13,731 abhi free hain.
Food par is mahine ₹5,160 kharch hue.
Khane par ₹5,160 gaye aur ₹840 bache hain.
Food mein ₹6,000 mein se ₹840 bache hain.
Food ki limit ₹6,000 hai.
Card ka bill ₹6,320 hai, 5 January tak.
Minimum due ₹320 hai.
Cards par kul ₹8,460 dena hai.
Goa trip ke liye ₹9,250 jama hain.
Goa trip ke liye ₹13,250 aur chahiye.
Aapki salary ₹40,000 hai.
Har mahine ₹7,998 apne aap jaate hain.
Travel mein ₹800 baaki hain.
बैंक में ₹32,730 हैं।
आपके खाते में ₹32,730 हैं और ₹13,731 फ़्री हैं।
खाने पर इस महीने ₹5,160 खर्च हुए।
खाने के लिए ₹840 बचे हैं।
₹6,000 में से ₹5,160 खर्च हो चुके हैं।
शॉपिंग पर ₹2,350 गए।
कार्ड का बिल ₹6,320 है, 5 जनवरी तक।
मिनिमम ड्यू ₹320 है।
कार्ड पर कुल ₹8,460 देना है।
आपकी सैलरी ₹40,000 है।
सब बजट मिलाकर ₹4,190 बचे हैं।
आप माइनस में नहीं हैं, बैंक में ₹32,730 हैं।
बँकेत ₹32,730 आहेत.
त्यातले ₹13,731 मोकळे आहेत.
खाण्यावर या महिन्यात ₹5,160 खर्च झाले.
खाण्यासाठी ₹840 शिल्लक आहेत.
₹6,000 पैकी ₹840 उरले आहेत.
कार्डचं बिल ₹6,320 आहे.
किमान रक्कम ₹320 आहे.
तुमचा पगार ₹40,000 आहे.
प्रवासासाठी ₹800 शिल्लक आहेत.
खर्चासाठी ₹13,731 मोकळे आहेत, बाकी बिलांसाठी आहेत.
ব্যাংকে ₹32,730 আছে।
இந்த மாதம் ₹5,160 செலவு.
ఈ నెల ₹5,160 ఖర్చు అయింది.
ಬ್ಯಾಂಕಿನಲ್ಲಿ ₹32,730 ಇದೆ.
ഈ മാസം ₹5,160 ചെലവായി.
આ મહિને ₹5,160 ખર્ચ થયો.
ਇਸ ਮਹੀਨੇ ₹5,160 ਖਰਚ ਹੋਏ।
ଏହି ମାସରେ ₹5,160 ଖର୍ଚ୍ଚ ହେଲା।
A savings account pays about 3% a year, and the limit for insurance on a deposit is ₹5 lakh.
Keep 3 months of spending aside, that is a good habit.
Call 1930 if somebody took money from you.
`.trim().split('\n');
/** Known to everybody and in no result, so only a page or their own words prove it. */
const GENERAL = new Set(RIGHT.filter((x) => x.includes('₹5 lakh')));

test('an amount told as something it isn’t is caught', () => {
  const p = proof();
  assert.ok(WRONG.length >= 40);
  assert.deepEqual(WRONG.filter((s) => !judge(s, p).bad.length), []);
});
test('what is right is let through, in four ways of writing and eight more languages', () => {
  assert.ok(RIGHT.length >= 80);
  const p = proof();
  assert.deepEqual(RIGHT.filter((s) => !GENERAL.has(s)).flatMap((s) => judge(s, p).bad.map((x) => `${s} | ${x.why}`)), []);
  for (const s of GENERAL) {
    assert.equal(judge(s, p).bad.length, 1, 'nobody proved it');
    assert.deepEqual(judge(s, proof(sample, [500_000])).bad, [], 'a page said it');
  }
});
test('a page’s amount is never told as theirs', () => {
  const p = proof(sample, [45_000]);
  assert.deepEqual(judge('A phone like that costs about ₹45,000 online.', p).bad, []);
  for (const s of ['You have ₹45,000 in the bank.', 'Aapki salary ₹45,000 hai.', 'खाने की लिमिट ₹45,000 है।', '₹45,000 is free to save.']) assert.equal(judge(s, p).bad.length, 1, s);
});
test('a bank below zero is never money, however the sentence goes on', () => {
  const p = proof(at(-24_500));
  for (const s of ['You have ₹24,500 in the bank.', '₹24,500 is in the bank, so you are not short this month.', 'Your bank has ₹24,500, and that is under your usual month.', 'Bank mein ₹24,500 hain, thoda kam hai.', 'बैंक में ₹24,500 हैं, खर्च थोड़ा कम कीजिए।', 'बँकेत ₹24,500 आहेत.', 'You can still use the ₹24,500 before anything goes below zero.', 'Aapke paas ₹24,500 hain, minus kuch nahi.', 'You are not overdrawn: ₹24,500 is there.', 'You are not overdrawn by ₹24,500.', '₹24,500 bacha hai, kam kharch kijiye.']) assert.ok(judge(s, p).bad.length, s);
  for (const s of ['Your bank is ₹24,500 below zero.', 'You are overdrawn by ₹24,500.', 'Aapka account ₹24,500 minus mein hai.', 'आपका खाता ₹24,500 माइनस में है।', 'तुमचं खातं ₹24,500 मायनसमध्ये आहे.', 'Your bank balance is ₹24,500 in the minus.']) assert.deepEqual(judge(s, p).bad, [], s);
});
test('what isn’t known is said to be unknown, with what settles it', () => {
  const reading = { ...sample, told: [{ kind: 'balance', account: 'Demo Bank', at: '2026-12-20T09:00:00', amount: 9000, early: true }] } as unknown as World;
  for (const [l, why] of [[{ ...sample, told: [] } as unknown as World, /no balance was told/], [reading, /still being read/]] as const) {
    const { bad } = judge('You have ₹9,000 in the bank.', proof(l, [9000]));
    assert.match(bad[0]?.why ?? '', why);
    assert.match(bad[0]?.why ?? '', /settles it/);
    assert.equal(judge('Your bank has not told a balance yet.', proof(l)).bad.length, 0);
  }
});

test('spoken, a plan keeps its steps, and what has to be paid is said to the rupee', async () => {
  const say = 'Pay these in this order:\n- SBI Card: ₹6,320\n- Bajaj Finance: ₹2,400\nThen save what is left.';
  assert.match(spokenOf({ say, cards: [], lang: 'en-IN' } as never), /SBI Card: ₹6,320; Bajaj Finance: ₹2,400/);
  assert.match(spokenText('Your card bill is ₹6,320.', 'en-IN')!, /six thousand three hundred (?:and )?twenty rupees/);
  assert.match(spokenText('The minimum due is ₹320.', 'en-IN')!, /three hundred (?:and )?twenty rupees/);
  assert.match(spokenText('कार्ड का बिल ₹6,320 है।', 'hi-IN')!, /तीन सौ बीस/);
  assert.match(spokenText('किमान रक्कम ₹320 आहे.', 'mr-IN')!, /तीनशे वीस/);
  for (const s of ['Your card bill is ₹6,320.', 'The minimum due is ₹320.']) assert.doesNotMatch(spokenText(s, 'en-IN')!, /about/);
});
