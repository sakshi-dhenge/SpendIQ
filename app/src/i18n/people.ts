import { inEvery } from './every.ts';

/** The invented people the live demo can open as. `sample` is the sample month, and the others are in `public/people`, made by `sim/browser.ts`. */
export type PersonId = 'sample' | 'student' | 'emis' | 'family';
export type PersonCopy = { name: string; /** One thing that is true in their December. */ line: string; /** Questions the phone can answer from their payments. */ asks: [string, string, string] };

/** In the order shown. */
export const PEOPLE: { id: PersonId }[] = [{ id: 'sample' }, { id: 'student' }, { id: 'emis' }, { id: 'family' }];

export const peopleCopy = inEvery<Record<PersonId, PersonCopy>>('peopleCopy', {
  'en-IN': {
    sample: { name: 'First job', line: '₹840 left for food this month', asks: ['Can I order biryani for ₹500?', 'How much did I spend on Swiggy this month?', 'What leaves my account next?'] },
    student: { name: 'Student', line: '55 payments under ₹200 came to ₹2,614', asks: ['Can I order pizza for ₹300?', 'How much is left this month?', 'खाने पर इस महीने कितना गया?'] },
    emis: { name: 'Paying EMIs', line: 'Card bill ₹12,258, bank balance ₹7,274', asks: ['When is my card bill due?', 'How much do I pay in EMIs every month?', 'Swiggy पर इस महीने कितना गया?'] },
    family: { name: 'Family of three', line: '₹573 over on groceries this month', asks: ['What if we skipped Zomato?', 'How can we save more?', 'या महिन्यात किराणावर किती खर्च झाला?'] },
  },
  'hi-IN': {
    sample: { name: 'पहली नौकरी', line: 'इस महीने खाने के लिए ₹840 बचे हैं', asks: ['क्या मैं ₹500 की बिरयानी मँगा सकता हूँ?', 'इस महीने Swiggy पर कितना खर्च हुआ?', 'मेरे खाते से आगे क्या कटेगा?'] },
    student: { name: 'छात्र', line: '₹200 से छोटे 55 पेमेंट मिलाकर ₹2,614 हुए', asks: ['क्या मैं ₹300 का पिज़्ज़ा मँगा सकता हूँ?', 'इस महीने कितना बचा है?', 'खाने पर इस महीने कितना गया?'] },
    emis: { name: 'EMI भरने वाले', line: 'कार्ड का बिल ₹12,258, बैंक में ₹7,274', asks: ['मेरा कार्ड का बिल कब भरना है?', 'इस महीने EMI में कितना गया?', 'Swiggy पर इस महीने कितना गया?'] },
    family: { name: 'तीन लोगों का परिवार', line: 'इस महीने किराने पर ₹573 ज़्यादा', asks: ['अगर Zomato छोड़ दें तो?', 'और कैसे बचाएँ?', 'या महिन्यात किराणावर किती खर्च झाला?'] },
  },
  'mr-IN': {
    sample: { name: 'पहिली नोकरी', line: 'या महिन्यात जेवणासाठी ₹840 उरले आहेत', asks: ['मी ₹500 ची बिर्याणी मागवू शकतो का?', 'या महिन्यात Swiggy वर किती खर्च झाला?', 'पुढचं बिल कधी आहे?'] },
    student: { name: 'विद्यार्थी', line: '₹200 पेक्षा लहान 55 पेमेंट्सचे ₹2,614 झाले', asks: ['मी ₹300 चा पिझ्झा मागवू शकतो का?', 'या महिन्यात किती उरले आहेत?', 'या महिन्यात खाण्यावर किती खर्च झाला?'] },
    emis: { name: 'EMI भरणारे', line: 'कार्डचं बिल ₹12,258, बँकेत ₹7,274', asks: ['माझं कार्डचं बिल कधी भरायचं आहे?', 'या महिन्यात EMI वर किती खर्च झाला?', 'या महिन्यात Swiggy वर किती खर्च झाला?'] },
    family: { name: 'तिघांचं कुटुंब', line: 'या महिन्यात किराण्यावर ₹573 जास्त', asks: ['Zomato बंद केलं तर?', 'आणखी कसं वाचवता येईल?', 'या महिन्यात किराणावर किती खर्च झाला?'] },
  },
});
