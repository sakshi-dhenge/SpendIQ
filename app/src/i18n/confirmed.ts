import { rupees } from '../core/format.ts';
import { inEvery } from './every.ts';

type Words = { payday: (date: string) => string; rent: (date?: string) => string; saved: (name: string, target: number) => string };

export const confirmedCopy = inEvery<Words>('confirmedCopy', {
  'en-IN': {
    saved: (name, target) => `saved towards your ${rupees(target)} goal for ${name}`,
    payday: (date) => `I expect your next payday to be ${date}.`,
    rent: (date) => date ? `I saw a payment for that amount on ${date}.` : 'I haven’t seen that amount go out this month.',
  },
  'hi-IN': {
    saved: (name, target) => `${name} के लिए जमा हैं। आपका लक्ष्य ${rupees(target)} है`,
    payday: (date) => `आपकी अगली सैलरी ${date} को आने की उम्मीद है।`,
    rent: (date) => date ? `मुझे ${date} को इतनी रकम का पेमेंट दिखा।` : 'इस महीने मुझे इतनी रकम का पेमेंट नहीं दिखा।',
  },
  'mr-IN': {
    saved: (name, target) => `${name} साठी जमले. तुमचं ध्येय ${rupees(target)} आहे`,
    payday: (date) => `तुमचा पुढचा पगार ${date} ला येण्याची शक्यता आहे.`,
    rent: (date) => date ? `${date} ला एवढ्या रकमेचं पेमेंट मला दिसलं.` : 'या महिन्यात मला एवढ्या रकमेचं पेमेंट दिसलं नाही.',
  },
});
