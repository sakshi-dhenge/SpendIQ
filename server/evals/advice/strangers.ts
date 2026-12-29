/**
 * What somebody types in the first minutes on the demo page, when they want to see what he can do. Written to be read by eye while he
 * is being improved, so they only carry the checks every answer has: its figures, its language and how it sounds.
 */
import type { Case } from './cases.ts';

const ask = (id: string, lang: Case['lang'], ...said: string[]): Case => ({ id: 'stranger-' + id, who: 'salaried', lang, stranger: true, turns: said.map((s) => [s]), rubric: 'Answers what was asked at once, from their own payments, and shows it knows this person.' });

export const STRANGERS: Case[] = [
  ask('who', 'en-IN', 'Hi, what can you do for me?', 'How is this different from ChatGPT?'),
  ask('safe', 'en-IN', 'Is my bank data safe with you?', 'Do you send my payments to an AI?'),
  ask('most', 'en-IN', 'Where is most of my money going?', 'Is that normal for me?', 'So what should I change first?'),
  ask('plan', 'en-IN', 'Make me a budget for January', 'I want to save 15000 next month. Is that possible?'),
  ask('habit', 'en-IN', 'What is my worst spending habit?', 'How do I break it?'),
  ask('five', 'en-IN', 'Give me 3 ways to save money this month'),
  ask('goa', 'en-IN', 'Will I reach my Goa goal on time?', 'What if I add 2000 more every month?'),
  ask('buy', 'en-IN', 'Can I buy AirPods for 12,000?', 'What if I wait till next month?'),
  ask('swiggy', 'en-IN', 'Compare my Swiggy and Zomato spending', 'What if I ordered half as much?'),
  ask('health', 'en-IN', 'How healthy are my finances?', 'What is the one thing worrying you most?'),
  ask('invest', 'en-IN', 'Where should I invest 10000?', 'What is the difference between an index fund and an FD?'),
  ask('credit', 'en-IN', 'How do I improve my credit score?', 'Does paying the minimum hurt it?'),
  ask('subs', 'en-IN', 'Which subscriptions should I cancel?', 'How much would that save in a year?'),
  ask('roast', 'en-IN', 'Roast my spending', 'Ok now something nice'),
  ask('rule', 'en-IN', 'Does the 50 30 20 rule work for my salary?'),
  ask('raise', 'en-IN', 'My salary goes up by 5000 from January. What should I do with it?'),
  ask('hinglish', 'en-IN', 'mera paisa kahan ja raha hai?', 'theek hai, isko kaise kam karun?', 'chai pe kitna uda diya maine?'),
  ask('weekend', 'en-IN', 'kya main weekend pe zyada kharch karta hoon?', 'iss weekend kitna kharch kar sakta hoon?'),
  ask('doing', 'en-IN', 'How am I doing this month?', 'Can I eat out tonight?'),
  ask('left', 'en-IN', 'How much can I safely spend today?'),
  ask('gold', 'en-IN', 'Is this a good time to buy gold?', 'What is the gold price today?'),
  ask('upi', 'en-IN', 'Someone sent me a link to receive money on UPI, should I enter my PIN?'),
  ask('friend', 'en-IN', 'I spent too much on dinner with friends yesterday, feeling guilty'),
  ask('car', 'en-IN', 'Can I afford a car?', 'What EMI would be safe for me?'),
  ask('rent', 'en-IN', 'Is it better to rent or buy a house on my salary?'),
  ask('tax', 'en-IN', 'Old or new tax regime, which is better for me?'),
  ask('longrun', 'en-IN', 'If I save 5000 a month for 10 years, what will I have?', 'And if it earns 10 percent?'),
  ask('hinglish2', 'en-IN', 'yaar is mahine paise jaldi khatam ho gaye, kya karu?', 'salary aane tak kaise manage karun?'),
  ask('hinglish3', 'en-IN', 'mummy ke liye 5000 ka gift lena hai, le sakta hoon?', 'credit card use karun ya UPI?'),
  ask('hindi', 'hi-IN', 'मेरा सबसे ज़्यादा पैसा कहाँ जा रहा है?', 'इसे कम करने का आसान तरीका बताइए', 'क्या मैं नया फ़ोन ले सकता हूँ 20,000 का?'),
  ask('marathi', 'mr-IN', 'या महिन्यात मी किती खर्च केला?', 'मागच्या महिन्यापेक्षा जास्त का?', 'पुढच्या महिन्यासाठी एक योजना बनवा'),
  ask('tamil', 'ta-IN', 'இந்த மாதம் எவ்வளவு செலவு செய்தேன்?', 'எதில் குறைக்கலாம்?'),
  ask('bengali', 'bn-IN', 'আমার টাকা কোথায় যাচ্ছে?', 'গোয়া ট্রিপের জন্য আর কত জমাতে হবে?'),
  ask('telugu', 'te-IN', 'నా బ్యాంకులో ఎంత ఉంది?', 'దానిలో ఎంత ఖర్చు చేయవచ్చు?'),
  ask('kannada', 'kn-IN', 'ಈ ತಿಂಗಳು ಊಟಕ್ಕೆ ಎಷ್ಟು ಖರ್ಚಾಯಿತು?', 'ಅದನ್ನು ಹೇಗೆ ಕಡಿಮೆ ಮಾಡುವುದು?'),
];

/** What they ask once the first answers were good: longer, vaguer, and more about themselves. */
export const LATER: Case[] = [
  ask('aware', 'en-IN', 'Tell me something about my spending that I don\'t know', 'When do I usually spend the most?'),
  ask('better', 'en-IN', 'How can I become better with money?', 'Give me one small habit to start this week'),
  ask('impulse', 'en-IN', 'I keep buying things online that I don\'t need. Help me stop', 'What should I do when I feel like buying something?'),
  ask('stopfood', 'en-IN', 'If I stop ordering food completely, how much sooner do I reach Goa?', 'That is too hard. Something easier?'),
  ask('friends', 'en-IN', 'My friends want to go to an expensive restaurant tomorrow. What do I tell them?'),
  ask('sale', 'en-IN', 'There is a big sale on Myntra, 50% off. Should I go for it?'),
  ask('laptop', 'en-IN', 'I need a laptop for 55000 by March. Make a plan', 'Should I take it on no cost EMI instead?'),
  ask('jobloss', 'en-IN', 'What happens if I lose my job tomorrow?'),
  ask('compare', 'en-IN', 'Do I spend more than other people my age?', 'How does this month compare with last month?'),
  ask('parents', 'en-IN', 'I want to send 5000 to my parents every month. Can I?'),
  ask('credit2', 'en-IN', 'Should I pay my credit card bill in full or keep the money in the bank?', 'When exactly should I pay it?'),
  ask('sip', 'en-IN', 'I have never invested before. How do I start?', 'How much should I put in every month?'),
  ask('insurance', 'en-IN', 'Do I need health insurance if my company already gives it?'),
  ask('explain', 'en-IN', 'Explain my month to me like I am five'),
  ask('unknown', 'en-IN', 'What did I spend on on 14 December?', 'Which payment was the biggest this month?'),
  ask('correct', 'en-IN', 'How much do I have in the bank?', 'That is wrong, I have only 5000'),
  ask('short', 'en-IN', 'hi', 'food', 'more'),
  ask('thanks', 'en-IN', 'How much is left for shopping?', 'thanks, you are really helpful', 'bye'),
  ask('hinglish4', 'en-IN', 'yaar mujhse saving nahi hoti, kya karun?', 'chhota sa step batao jo aaj kar sakun', 'aur agar main fail ho gaya toh?'),
  ask('hinglish5', 'en-IN', 'bhai ko 10000 udhaar dena chahiye kya?', 'agar usne wapas nahi kiya toh?'),
  ask('hindi2', 'hi-IN', 'मैं हर महीने पैसे क्यों नहीं बचा पाता?', 'मुझे एक आसान प्लान दीजिए', 'इससे गोवा कब तक पहुँचूँगा?'),
  ask('gujarati', 'gu-IN', 'આ મહિને મેં ક્યાં સૌથી વધુ ખર્ચ કર્યો?', 'હું કેવી રીતે બચાવી શકું?'),
  ask('punjabi', 'pa-IN', 'ਮੇਰੇ ਕੋਲ ਖਾਣੇ ਲਈ ਕਿੰਨੇ ਪੈਸੇ ਬਚੇ ਹਨ?', 'ਕੀ ਮੈਂ ਅੱਜ ਬਾਹਰ ਖਾ ਸਕਦਾ ਹਾਂ?'),
  ask('malayalam', 'ml-IN', 'എനിക്ക് എത്ര രൂപ ലാഭിക്കാം?', 'എങ്ങനെ തുടങ്ങണം?'),
];
