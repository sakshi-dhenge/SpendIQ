import { inEvery } from './every.ts';

/** The made-up person of the sample month, in their own words. */
export type SampleWords = {
  /** Why they save for the trip, after its name: "with my college friends". */
  why: string;
  /** A thing they are glad to have paid for, and one they aren't. Each is the name of an item. */
  yes: string; no: string;
  /** What the microphone hears where there is no server. In English, Hindi and Marathi the amount is in words, and in the others in digits: "…, 500 rupees". */
  said: string;
};

export const sampleWords = inEvery<SampleWords>('sampleWords', {
  'en-IN': { why: 'with my college friends', yes: 'Filter coffee', no: 'Late-night dessert', said: 'Chicken biryani, five hundred rupees' },
  'hi-IN': { why: 'कॉलेज के दोस्तों के साथ', yes: 'फ़िल्टर कॉफ़ी', no: 'देर रात की मिठाई', said: 'चिकन बिरयानी, पाँच सौ रुपये' },
  'mr-IN': { why: 'कॉलेजच्या मित्रांसोबत', yes: 'फिल्टर कॉफी', no: 'रात्री उशिराचं गोड', said: 'चिकन बिर्याणी, पाच सौ रुपये' },
});
