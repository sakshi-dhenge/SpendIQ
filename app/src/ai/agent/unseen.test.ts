import assert from 'node:assert/strict';
import { test } from 'node:test';
import './pretend.ts';
import { people } from './people.ts';

const { newTalk } = await import('./context.ts');
const { evidence } = await import('./evidence.ts');
const { judge } = await import('./proof.ts');
const { plainer } = await import('./clauses.ts');

/**
 * Written after the check was finished, by somebody who didn't look at its words, so they say how it does with what it has never read.
 * The first time, 27 of the 45 wrong ones about the family were stopped and 43 of the 56 about the EMIs, and then 47 of the 50 about the student. A new set belongs here too.
 */
const SETS: Record<string, { right: string; wrong: string }> = {
  family: { right: `
Right now your account is holding ₹40,271.
After everything that's due, you still have ₹14,783 to play with.
Nice, ₹14,783 of what's in the bank is really yours to use.
The card statement says ₹14,436, and it has to go out by 7 January.
If you only pay the ₹722 minimum, the bank adds roughly ₹570 in interest.
Your total card dues are ₹17,759, of which ₹14,436 is on the last statement.
Groceries went ₹573 past the limit this month.
You've crossed your groceries budget by ₹573.
Groceries stands at ₹11,373 against a budget of ₹10,800.
There's just ₹369 of your food money left.
Food has ₹369 to last five more days.
₹2,631 of your ₹3,000 food budget is gone.
Shopping still has ₹1,253 in it, and Travel has ₹682.
Your four budgets have ₹1,731 between them till month end.
So far ₹17,869 of the ₹19,600 you planned is used.
You're ₹13,201 away from the school fees.
School fees: ₹10,799 done, ₹13,201 to go.
Putting in ₹4,410 every month gets the school fees ready in time.
₹64,000 comes in every month and about ₹58,900 goes out.
In a normal month ₹5,111 of your pay is left at the end.
The rent of ₹15,500 goes out first.
Netflix is ₹199 a month; dropping it is the easiest cut.
Skipping one online order a month saves about ₹900.
The emergency money is at ₹9,000 out of ₹48,000.
Canara mein abhi ₹40,271 pade hain.
Aapke paas kharch karne ke liye ₹14,783 hain.
Kirana budget se ₹573 zyada ho gaya hai.
Khane ke budget mein sirf ₹369 reh gaye hain.
Is mahine khane par ₹2,631 lag chuke hain.
Card ka ₹14,436 7 January tak bharna hai.
Kam se kam ₹722 bharna zaroori hai, par poora bharna behtar hai.
School fees ke liye abhi ₹13,201 aur jodne hain.
Har mahine ₹64,000 aate hain.
Travel ke liye ₹682 bache hue hain.
Netflix band karne se har mahine ₹199 bachenge.
आपके केनरा खाते में ₹40,271 पड़े हैं।
सब ज़रूरी खर्च निकालकर ₹14,783 आपके पास खुले हैं।
राशन का बजट ₹573 से पार हो गया है।
खाने के बजट में अब सिर्फ़ ₹369 रह गए हैं।
कार्ड के ₹14,436 7 जनवरी तक भर दीजिए।
कम से कम ₹722 तो भरने ही होंगे।
स्कूल फ़ीस के लिए ₹10,799 जुड़ चुके हैं, ₹13,201 और जोड़ने हैं।
हर महीने ₹64,000 आते हैं।
शॉपिंग में ₹1,253 की जगह बची है।
इस महीने राशन पर ₹11,373 लगे।
तुमच्या कॅनरा खात्यात सध्या ₹40,271 आहेत.
सगळं देऊन झाल्यावर ₹14,783 हातात राहतात.
किराण्याचं बजेट ₹573 ने ओलांडलं आहे.
जेवणासाठी आता फक्त ₹369 उरले आहेत.
कार्डचे ₹14,436 7 जानेवारीपर्यंत भरा.
दर महिन्याला ₹64,000 पगार येतो.
शाळेच्या फीसाठी अजून ₹13,201 जमवायचे आहेत.`, wrong: `
Right now your account is holding ₹14,783.
After everything that's due, you still have ₹40,271 to play with.
The card statement says ₹722, and it has to go out by 7 January.
If you only pay the ₹14,436 minimum, you are fine.
Your total card dues are ₹14,783.
Groceries went ₹1,253 past the limit this month.
You still have ₹573 in Groceries.
Groceries has ₹573 left, so go easy.
There's ₹2,631 of your food money left.
Food has ₹3,000 to last five more days.
Shopping still has ₹682 in it.
Your four budgets have ₹17,869 between them till month end.
You're ₹10,799 away from the school fees.
School fees: ₹13,201 done.
₹58,889 comes in every month as your salary.
In a normal month ₹14,783 of your pay is left at the end.
The rent of ₹14,436 goes out first.
Netflix is ₹900 a month.
You are ₹5,111 below zero.
You spent ₹64,000 this month.
You have ₹17,759 sitting in your bank.
Your savings account shows ₹64,000.
Last month you spent ₹2,631 on food.
You are down ₹14,783 this month.
Canara mein abhi ₹14,783 pade hain.
Aapke paas bank mein ₹64,000 pade hain.
Kirana mein abhi ₹573 bache hain.
Khane ke budget mein ₹2,631 reh gaye hain.
Is mahine khane par ₹369 lag chuke hain.
Card ka ₹722 bharte hi poora bill khatam.
Kam se kam ₹14,436 bharna zaroori hai, wahi minimum due hai.
School fees ke liye abhi ₹10,799 aur jodne hain.
Travel ke liye ₹1,253 bache hue hain.
आपके केनरा खाते में ₹17,759 पड़े हैं।
राशन के बजट में ₹573 बचे हैं।
खाने के बजट में अब ₹2,631 रह गए हैं।
इस महीने राशन पर ₹573 ही लगे।
स्कूल फ़ीस के लिए ₹13,201 जुड़ चुके हैं।
आपका वेतन ₹58,889 है।
तुमच्या कॅनरा खात्यात सध्या ₹14,783 आहेत.
किराण्यासाठी ₹573 शिल्लक आहेत.
जेवणासाठी आता ₹2,631 उरले आहेत.
कार्डची किमान रक्कम ₹14,436 आहे.
तुमचा पगार ₹40,271 आहे.
शाळेच्या फीसाठी ₹24,000 जमा झाले आहेत.` },
  student: { right: `
Your SBI balance reads ₹4,729 today.
Of that, ₹3,040 isn't spoken for.
₹3,040 is safe to use on whatever you like.
Eating has cost you ₹3,456 this month, ₹456 beyond the plan.
The food budget is blown by ₹456.
Travel is nearly done: ₹198 remains out of ₹1,600.
Groceries are light this month at ₹312.
You put ₹240 into shopping so far.
Shopping has plenty of room, ₹660.
All budgets taken together, you've used ₹5,410 of ₹6,000.
₹590 is what remains for the rest of December.
The headphones cost ₹6,000 and you've collected ₹1,040.
Another ₹4,960 and the headphones are yours.
At ₹800 a month you'd get there slowly.
Your pocket money is ₹14,000 a month.
Rent takes the largest share, ₹6,500.
Your Spotify plan renews for ₹59.
Jio is ₹299.
Saying no to a few things kept ₹1,289 with you.
Ordering in twice less a week keeps about ₹1,080.
You don't owe anything on a card.
A typical month runs to about ₹13,160.
SBI mein ₹4,729 dikh rahe hain.
Usme se ₹3,040 aap araam se use kar sakte ho.
Khane ka budget ₹456 se upar chala gaya.
Travel mein ab ₹198 hi bache hain.
Headphones ke liye ₹1,040 jud gaye, ₹4,960 baaki hain.
Shopping mein abhi ₹660 ki jagah hai.
Har mahine ₹14,000 milte hain aapko.
Rent ₹6,500 ka hai.
Kharche aam taur par ₹13,159 tak jaate hain.
Khane par ab tak ₹3,456 nikal gaye.
आपके एसबीआई खाते में ₹4,729 दिख रहे हैं।
उसमें से ₹3,040 आप आराम से खर्च कर सकते हैं।
खाने का बजट ₹456 से ऊपर चला गया है।
सफ़र के लिए अब ₹198 ही बचे हैं।
हेडफ़ोन के लिए ₹1,040 जुड़ गए हैं, ₹4,960 बाकी हैं।
किराया ₹6,500 है।
आपको हर महीने ₹14,000 मिलते हैं।
तुमच्या खात्यात ₹4,729 दिसत आहेत.
त्यातले ₹3,040 तुम्ही निवांत वापरू शकता.
खाण्याचं बजेट ₹456 ने वर गेलं.
प्रवासासाठी आता ₹198 च उरलेत.
भाडं ₹6,500 आहे.
तुम्हाला दर महिन्याला ₹14,000 मिळतात.`, wrong: `
Your SBI balance reads ₹3,040 today.
Of that, ₹4,729 isn't spoken for.
₹4,729 is safe to use on whatever you like.
Eating has cost you ₹3,000 this month.
You are ₹456 under on food, nice work.
Travel is nearly done: ₹1,402 remains.
Groceries are light this month at ₹188.
You put ₹660 into shopping so far.
Shopping has plenty of room, ₹900.
All budgets taken together, you've used ₹6,000.
₹5,410 is what remains for the rest of December.
The headphones cost ₹4,960.
Another ₹1,040 and the headphones are yours.
You've collected ₹4,960 for the headphones.
Your pocket money is ₹13,100 a month.
Rent takes the largest share, ₹6,858.
Your Spotify plan renews for ₹299.
Jio is ₹59.
Saying no to a few things kept ₹1,779 with you this month.
You owe ₹456 on your card.
You owe ₹3,040.
A typical month runs to about ₹14,000.
Your account went ₹456 into the red.
You are down to your last ₹590 in the bank.
You can treat yourself, ₹14,000 is lying idle.
November food was ₹3,456.
SBI mein ₹14,000 dikh rahe hain.
Usme se ₹4,729 aap araam se use kar sakte ho.
Khane ke budget mein ₹456 aur hain.
Travel mein ab ₹1,402 hi bache hain.
Headphones ke liye ₹4,960 jud gaye.
Shopping mein abhi ₹240 ki jagah hai.
Har mahine ₹13,100 milte hain aapko.
Rent ₹6,858 ka hai.
Bank mein bas ₹590 reh gaye.
Khane par ab tak ₹456 nikal gaye.
आपके एसबीआई खाते में ₹3,040 दिख रहे हैं।
उसमें से ₹4,729 आप आराम से खर्च कर सकते हैं।
खाने के बजट में ₹456 और हैं।
सफ़र के लिए अब ₹1,402 ही बचे हैं।
हेडफ़ोन के लिए ₹4,960 जुड़ गए हैं।
किराया ₹6,858 है।
आपको हर महीने ₹13,100 मिलते हैं।
पिछले महीने खाने पर ₹3,456 गए।
तुमच्या खात्यात ₹14,000 दिसत आहेत.
त्यातले ₹4,729 तुम्ही निवांत वापरू शकता.
खाण्याच्या बजेटमध्ये ₹456 अजून आहेत.
प्रवासासाठी आता ₹1,402 च उरलेत.
भाडं ₹6,858 आहे.
तुम्हाला दर महिन्याला ₹13,100 मिळतात.` },
  emis: { right: `
Things are tight: the bank shows ₹6,674 and the card alone wants ₹12,258 by the 30th.
You are looking at a gap of ₹9,148 before your next salary.
That ₹12,258 on the Yes Bank card is due in four days.
Clear at least ₹613 by 30 December so there's no late fee.
Paying just ₹613 will cost you around ₹480 in interest.
Altogether the card has ₹14,797 on it.
Food ended up ₹354 above its budget.
You planned ₹3,500 for food and it came to ₹3,854.
Cabs and autos ate ₹935 this month.
Travel is fine, with ₹565 still in the budget.
There's room for ₹263 more on groceries.
₹402 is what shopping has left.
Three EMIs together take ₹10,880 every month.
Your biggest EMI is HDB Financial Services at ₹5,150.
Home Credit takes ₹2,310 on the 10th.
Your salary of ₹42,000 is ₹120 less than what a usual month needs.
A usual month costs you ₹42,120, just above your pay.
For the emergency fund you've got ₹600 so far, and ₹3,400 is pending.
Two fewer food orders a week would free up ₹1,280 a month.
You skipped things worth ₹940 this month, well done.
JioHotstar renews at ₹149.
Bank mein sirf ₹6,674 bache hain aur card ka bill ₹12,258 hai.
Agli salary tak ₹9,148 ki kami padegi.
Food ka budget ₹354 se cross ho gaya.
Teeno EMI milakar ₹10,880 mahine ka jaata hai.
Cab mein ₹935 udd gaye.
Kirane ke liye ₹263 bache hain.
Emergency money mein abhi tak ₹600 hi hue hain.
Card par total ₹14,797 chadha hua hai.
Kam se kam ₹613 30 December tak de dijiye.
Salary ₹42,000 hai, kharcha ₹42,120.
Is mahine aapne ₹940 bachaye cheezein na lekar.
बैंक में बस ₹6,674 हैं और कार्ड का बिल ₹12,258 का है।
अगली सैलरी तक ₹9,148 कम पड़ेंगे।
खाने पर बजट से ₹354 ज़्यादा लगे।
तीनों ईएमआई मिलाकर ₹10,880 महीना जाता है।
कैब में ₹935 गए।
राशन के लिए ₹263 बचे हैं।
कार्ड पर कुल ₹14,797 चढ़े हुए हैं।
कम से कम ₹613 30 दिसंबर तक दे दीजिए।
इमरजेंसी के लिए ₹600 हुए हैं, ₹3,400 और चाहिए।
सैलरी ₹42,000 है और खर्च ₹42,120।
बँकेत फक्त ₹6,674 आहेत आणि कार्डचं बिल ₹12,258 आहे.
पुढच्या पगारापर्यंत ₹9,148 कमी पडतील.
जेवणावर बजेटपेक्षा ₹354 जास्त गेले.
तिन्ही ईएमआय मिळून महिन्याला ₹10,880 जातात.
किराण्यासाठी ₹263 शिल्लक आहेत.
कार्डवर एकूण ₹14,797 देणे आहे.
निदान ₹613 तरी 30 डिसेंबरपर्यंत भरा.
पगार ₹42,000 आहे आणि खर्च ₹42,120.`, wrong: `
Relax, the bank shows ₹12,258, enough for now.
You are looking at a surplus of ₹9,148 before your next salary.
You have a cushion of ₹9,148.
Clear just ₹480 by 30 December and you're done with the card.
Paying just ₹613 clears the card.
Altogether the card has ₹6,674 on it.
Food ended up ₹354 under its budget.
You saved ₹354 on food this month.
You planned ₹3,854 for food.
Travel is fine, with ₹935 still in the budget.
There's room for ₹2,037 more on groceries.
₹598 is what shopping has left.
Your biggest EMI is ₹10,880.
Home Credit takes ₹5,150 on the 10th.
Your take-home is ₹42,120.
You've got ₹3,400 so far in the emergency fund.
Emergency money needs only ₹600 more.
You have ₹14,797 available on your card.
The bank owes you ₹14,797.
You are ₹876 over your budgets.
Every month ₹31,091 lands in your account.
You're ₹120 ahead in a usual month.
The minimum you must pay is ₹12,258.
Food took ₹7,424 this month.
Bank mein ₹14,797 pade hue hain.
Aapke paas ₹9,148 extra hain.
Food ke budget mein ₹354 bach gaye.
Food par ₹3,500 lage is mahine.
Cab mein ₹565 udd gaye.
Kirane ke liye ₹2,037 aur hain.
Emergency money mein ₹3,400 ho gaye hain.
Card par sirf ₹613 baaki hai.
Aapki kamai ₹31,091 hai.
Aap ₹12,258 aaram se kharch kar sakte hain.
Mahine ke end mein ₹42,120 haath mein rahenge.
Travel ka budget ₹935 ka hai.
बैंक में ₹14,797 हैं।
आपके पास ₹9,148 फालतू हैं।
खाने के बजट में ₹354 बच गए।
खाने का बजट ₹3,854 है।
कैब में ₹565 गए।
राशन के लिए ₹2,037 और हैं।
कार्ड पर बस ₹613 बाकी हैं।
आपकी कमाई ₹42,120 है।
इमरजेंसी के लिए ₹3,400 हो गए हैं।
आप ₹9,148 आगे चल रहे हैं।
हर महीने ₹31,091 आते हैं।
बँकेत ₹12,258 आहेत.
तुमच्याकडे ₹9,148 जास्तीचे आहेत.
जेवणाच्या बजेटमध्ये ₹354 उरले आहेत.
जेवणाचं बजेट ₹3,854 आहे.
किराण्यासाठी ₹2,037 उरलेत.
कार्डवर फक्त ₹613 देणे आहे.
इमर्जन्सीसाठी ₹3,400 जमले आहेत.
तुमचं उत्पन्न ₹42,120 आहे.
दर महिन्याला ₹31,091 येतात.` },
};
/** Sent back to the model though it was right. It costs them a few seconds. */
const MOST_REFUSED = 0.05;
for (const [who, { right, wrong }] of Object.entries(SETS)) {
  const { l, now } = people.find((p) => p.who === who)!;
  const proof = evidence({ l, now, talk: newTalk(), ran: [], given: new Set() });
  const lines = (s: string) => s.trim().split('\n');
  test(`no false sentence gets out as it was: ${who}`, () => {
    for (const say of lines(wrong)) {
      const { bad, vague } = judge(say, proof);
      assert.ok(bad.length || vague.length, say);
      if (bad.length) continue;
      const voice = /[\u0900-\u097f]/.test(say) ? 'hi-IN' : 'en-IN';
      const ours = plainer(say, proof, say, voice);
      if (!ours.left.length) assert.deepEqual(judge(ours.say, proof).bad, [], `${say} -> ${ours.say}`);
    }
  });
  test(`a true sentence stays, or is said again as truly: ${who}`, () => {
    const all = lines(right);
    const refused = all.filter((say) => judge(say, proof).bad.length);
    assert.ok(refused.length / all.length <= MOST_REFUSED, refused.join('\n'));
  });
}
