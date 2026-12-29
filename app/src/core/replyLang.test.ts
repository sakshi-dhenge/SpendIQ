import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isIn, replyLang, romanIn, typedIn } from './replyLang.ts';

test('an answer comes in the language of the question, and otherwise in the app’s own', () => {
  assert.equal(replyLang('खाने के लिए कितना बचा है?', 'en-IN'), 'hi-IN');
  assert.equal(replyLang('खाण्यासाठी किती उरले आहेत?', 'en-IN'), 'mr-IN');
  assert.equal(replyLang('खाण्यासाठी किती उरले आहेत?', 'hi-IN'), 'mr-IN');
  assert.equal(replyLang('31 को डिनर, 1200', 'mr-IN'), 'mr-IN');
  assert.equal(replyLang('31 को डिनर, 1200', 'en-IN'), 'hi-IN');
  assert.equal(replyLang('मला रविवारी सगळ्यात जास्त खर्च का होतो?', 'en-IN'), 'mr-IN');
  assert.equal(replyLang('चाय twenty, auto eighty, and lunch one hundred fifty.', 'en-IN'), 'en-IN');
  assert.equal(replyLang('जेवण ऑर्डर करू का?', 'mr-IN'), 'mr-IN');
  assert.equal(replyLang('शॉपिंगवर जास्त खर्च होतोय का?', 'en-IN'), 'mr-IN');
  assert.equal(replyLang('किराने पर ज़्यादा खर्च हो रहा है क्या?', 'en-IN'), 'hi-IN');
  assert.equal(replyLang('Khane ka kitna bacha hai?', 'en-IN'), 'en-IN');
  assert.equal(replyLang('How far is Goa?', 'hi-IN'), 'en-IN');
  assert.equal(replyLang('Goa kitna door hai?', 'hi-IN'), 'hi-IN');
  assert.equal(replyLang('Food?', 'mr-IN'), 'mr-IN');
});
test('short questions in Hindi and Marathi are told apart by their own words and endings', () => {
  const mr = ['जानेवारीचं प्लॅन कर', 'खर्च दाखव', 'स्विगीचा खर्च', 'गेल्या महिन्यात', 'रॅपिडो बंद केलं तर', 'ऑर्डर अर्धे केले तर', 'गोव्याची ट्रिप', 'पुढचा महिना', 'बँकेत', 'चहा २०, रिक्षा ८०', 'बचत किती झाली'];
  const hi = ['जनवरी का प्लान बनाओ', 'खाने का खर्च दिखाओ', 'अगर मैं आधे ऑर्डर करूँ तो?', 'स्विगी बंद करूँ तो', 'केले ६०, चाय २०', 'बच्चे की फीस', 'इस महीने ज़्यादा गया', 'सोचा था कम होगा'];
  // A word that could be either leaves it to the app.
  assert.equal(replyLang('नीचे वाला बजट', 'hi-IN'), 'hi-IN');
  assert.deepEqual(mr.map((q) => replyLang(q, 'en-IN')), mr.map(() => 'mr-IN'));
  assert.deepEqual(hi.map((q) => replyLang(q, 'mr-IN')), hi.map(() => 'hi-IN'));
});
test('Hindi and Marathi in English letters are told from English, and an answer has to match', () => {
  assert.deepEqual(['zomato band kar du kya?', 'ya mahinyat kiti kharch jhala?', 'how much did the bus cost, on par with a cab?', 'howw much spent in food?'].map(romanIn), ['hi-IN', 'mr-IN', undefined, undefined]);
  assert.equal(isIn('हाँ, शॉपिंग पर खर्च बजट से ज़्यादा है।', 'mr-IN', 'शॉपिंगवर जास्त खर्च होतोय का?'), false);
  assert.equal(isIn('हो, शॉपिंगचा खर्च बजेटपेक्षा जास्त आहे.', 'mr-IN', 'शॉपिंगवर जास्त खर्च होतोय का?'), true);
  const [en, hi, roman] = ['You spent ₹8,791 on food this month.', 'इस महीने खाने पर ₹8,791 खर्च हुए।', 'Is mahine food par ₹8,791 kharch hua hai.'];
  assert.deepEqual([en, hi, roman].map((x) => isIn(x, 'en-IN', 'how much on food?')), [true, false, false]);
  assert.deepEqual([en, hi, roman].map((x) => isIn(x, 'en-IN', 'food pe kitna gaya hai?')), [false, false, true]);
  assert.deepEqual([en, hi].map((x) => isIn(x, 'hi-IN', 'खाने पर कितना गया?')), [false, true]);
});
test('a few typed words keep the language of the question before them, and a whole English sentence does not', () => {
  assert.equal(typedIn('ani swiggy?', 'ya mahinyat kiti kharch jhala?'), 'mr-IN');
  assert.equal(typedIn('swiggy?', 'zomato band kar du kya?'), 'hi-IN');
  assert.equal(typedIn('what is the total for swiggy?', 'zomato band kar du kya?'), undefined);
  assert.equal(typedIn('swiggy?', 'How much on Zomato?'), undefined);
});
