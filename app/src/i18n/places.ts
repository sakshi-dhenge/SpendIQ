import { count, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';

/** Words for the pretend food app's checkout, the sample month's door, and the plainer screens under More. */
const en = {
  shop: {
    offer: 'Free delivery tonight',
    added: 'Added',
    remove: (dish: string) => `Remove ${dish}`,
    cart: (n: number, total: number) => `${count(n, 'item')}, ${rupees(total)}`,
    viewCart: 'View cart',
    order: 'Your order',
    delivery: 'Delivery',
    free: 'Free',
    toPay: 'To pay',
    pay: (n: number) => `Pay ${rupees(n)}`,
    pretend: 'Pretend payment. No money moves.',
    placed: 'Order placed',
    arriving: (mins: number) => `Arriving in ${mins} minutes`,
    done: 'Done',
    bank: {
      from: 'Bank message, sample',
      body: (n: number) => `${rupees(n)} paid to Khaana by UPI.`,
      added: 'SpendIQ added it to your month.',
      notAdded: 'It’s a pretend payment, so your own month is unchanged.',
    },
  },
};

export type PlacesCopy = typeof en;

const hi: PlacesCopy = {
  shop: {
    offer: 'आज रात डिलीवरी मुफ़्त',
    added: 'जुड़ गया',
    remove: (dish) => `${dish} हटाएँ`,
    cart: (n, total) => `${n} आइटम, ${rupees(total)}`,
    viewCart: 'कार्ट देखें',
    order: 'आपका ऑर्डर',
    delivery: 'डिलीवरी',
    free: 'मुफ़्त',
    toPay: 'कुल',
    pay: (n) => `${rupees(n)} चुकाएँ`,
    pretend: 'यह नकली पेमेंट है। कोई पैसा नहीं कटेगा।',
    placed: 'ऑर्डर हो गया',
    arriving: (mins) => `${mins} मिनट में पहुँचेगा`,
    done: 'ठीक है',
    bank: {
      from: 'बैंक का मैसेज, सैंपल',
      body: (n) => `UPI से Khaana को ${rupees(n)} दिए गए।`,
      added: 'SpendIQ ने इसे आपके महीने में जोड़ लिया।',
      notAdded: 'यह नकली पेमेंट है, इसलिए आपके अपने महीने में कुछ नहीं बदला।',
    },
  },
};

const mr: PlacesCopy = {
  shop: {
    offer: 'आज रात्री डिलिव्हरी मोफत',
    added: 'जोडलं',
    remove: (dish) => `${dish} काढून टाका`,
    cart: (n, total) => `${n} पदार्थ, ${rupees(total)}`,
    viewCart: 'कार्ट बघा',
    order: 'तुमची ऑर्डर',
    delivery: 'डिलिव्हरी',
    free: 'मोफत',
    toPay: 'एकूण',
    pay: (n) => `${rupees(n)} भरा`,
    pretend: 'हे खोटं पेमेंट आहे. पैसे जाणार नाहीत.',
    placed: 'ऑर्डर झाली',
    arriving: (mins) => `${mins} मिनिटांत पोहोचेल`,
    done: 'ठीक आहे',
    bank: {
      from: 'बँकेचा मेसेज, नमुना',
      body: (n) => `UPI ने Khaana ला ${rupees(n)} दिले.`,
      added: 'SpendIQ ने ते तुमच्या महिन्यात जोडलं.',
      notAdded: 'हे खोटं पेमेंट आहे, त्यामुळे तुमच्या स्वतःच्या महिन्यात काही बदललं नाही.',
    },
  },
};

export const placesCopy: Record<Lang, PlacesCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
