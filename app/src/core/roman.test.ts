import assert from 'node:assert/strict';
import { test } from 'node:test';
import { romanIn } from './replyLang.ts';
import { roman } from './roman.ts';

test('our Hindi and Marathi sentences read in English letters as people type them', () => {
  assert.equal(roman('**₹600** इस महीने Metro पर। 26 नवंबर तक के मुक़ाबले ₹420 ज़्यादा।', false, true), '**₹600** is mahine Metro par. 26 November tak ke mukable ₹420 zyada.');
  assert.equal(roman('हाँ, अगर ₹615 शॉपिंग के बजट से लें। इस महीने सफ़र के लिए ₹665 बचेंगे।', false, true), 'Haan, agar ₹615 shopping ke budget se lein. Is mahine travel ke liye ₹665 bachenge.');
  assert.equal(roman('मुझे नहीं पता, कहाँ जाएँगे? बताइए, चाहिए तो पूछिए।', false, true), 'Mujhe nahi pata, kahan jayenge? Bataiye, chahiye to poochiye.');
  assert.equal(roman('या महिन्यात बजेटमध्ये ₹840 बाकी आहेत. तुमच्या बँकेत जास्त पैसे आहेत.', true, true), 'Ya mahinyat budgetmadhye ₹840 baki aahet. Tumchya banket jaast paise aahet.');
  assert.equal(roman('दोन पेमेंट्स झाली, माझं कार्ड वापरलं.', true, true), 'Don payments zali, majha card vaparla.');
});
test('names, amounts and English stay as they are', () => assert.equal(roman('Goa trip: ₹13,250, UPI'), 'Goa trip: ₹13,250, UPI'));
test('typed Hindi and Marathi are told from English', () => {
  for (const x of ['arre 257 tha amount sahi kar de', 'agar 1300 ki jeans lu toh', 'sirf minimum bharu toh kya hoga', 'iss month shopping ki limit 3500 kar do na']) assert.equal(romanIn(x), 'hi-IN', x);
  assert.equal(romanIn('ya mahinyat kiti kharch zala'), 'mr-IN');
  for (const x of ['How much did I spend on food?', 'What is the last date to pay my card?', 'Can I buy shoes for 2000?', 'Show me the bill for the kurta', 'Is my month okay?', 'put 500 to Goa and tell me the date', 'How many days to go for the trip?']) assert.equal(romanIn(x), undefined, x);
});
