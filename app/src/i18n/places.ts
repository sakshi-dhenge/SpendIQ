import { count, rupees, weekdayName } from '../core/format.ts';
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
  more: {
    month: 'Your month',
    how: 'How I work',
    pay: { title: 'Pay and hours', note: 'What an hour of your work is worth' },
    tryOut: { title: 'Try it out', note: 'A pretend food app and a sample nudge' },
    sample: { title: 'See the sample month', note: 'A made-up person’s month, to look around in' },
    putAside: 'Your own month is put aside, not deleted',
    putAsideNote: 'It stays on this phone exactly as it is. Nothing you do in the sample month can change it, and this screen brings it back.',
    go: 'See the sample month',
    stay: 'Not now',
    failed: 'I couldn’t put your month aside, so nothing has changed.',
    visiting: 'This is the sample month. Your own month is on this phone, just as you left it.',
    back: 'Back to my own month',
  },
  helper: {
    promise: 'I only look up prices. Ordering and paying stay with you.',
  },
  add: {
    off: 'I can’t read statements or photos yet',
    offNote: 'Until that is switched on, tell me what you buy as you buy it and I’ll count it.',
    tell: 'I’m about to buy something',
  },
  calendar: {
    costly: (day: number, each: number) => `${weekdayName(day, 'en-IN')}s cost the most, about ${rupees(each)}`,
    aside: 'Money set aside',
    charge: 'A charge is coming',
    asideDay: (n: number) => `${rupees(n)} set aside`,
    chargeDay: (n: number) => `a charge of about ${rupees(n)} is coming`,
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
  more: {
    month: 'आपका महीना',
    how: 'ऐप कैसे काम करे',
    pay: { title: 'सैलरी और काम के घंटे', note: 'आपके एक घंटे की कमाई कितनी है' },
    tryOut: { title: 'आज़माकर देखें', note: 'एक नकली फ़ूड ऐप और एक सैंपल नोटिफ़िकेशन' },
    sample: { title: 'सैंपल महीना देखें', note: 'एक काल्पनिक व्यक्ति का महीना, घूमकर देखने के लिए' },
    putAside: 'आपका अपना महीना अलग रखा जाएगा, मिटेगा नहीं',
    putAsideNote: 'वह इसी फ़ोन पर जैसा है वैसा रहेगा। सैंपल महीने में आप जो भी करें, उस पर असर नहीं पड़ेगा, और इसी स्क्रीन से वह वापस आ जाएगा।',
    go: 'सैंपल महीना देखें',
    stay: 'अभी नहीं',
    failed: 'आपका महीना अलग नहीं रख पाए, इसलिए कुछ नहीं बदला।',
    visiting: 'यह सैंपल महीना है। आपका अपना महीना इसी फ़ोन पर है, जैसा आपने छोड़ा था।',
    back: 'अपने महीने पर लौटें',
  },
  helper: {
    promise: 'हम सिर्फ़ दाम देखते हैं। ऑर्डर और पेमेंट आप ही करते हैं।',
  },
  add: {
    off: 'स्टेटमेंट और फ़ोटो पढ़ना अभी चालू नहीं है',
    offNote: 'जब तक यह चालू नहीं होता, जो भी लें, लेते वक़्त बता दीजिए। हम उसे गिन लेंगे।',
    tell: 'कुछ ख़रीदना है',
  },
  calendar: {
    costly: (day, each) => `${weekdayName(day, 'hi-IN')} को सबसे ज़्यादा ख़र्च, हर बार क़रीब ${rupees(each)}`,
    aside: 'अलग रखे पैसे',
    charge: 'पेमेंट कटने वाला है',
    asideDay: (n) => `${rupees(n)} अलग रखे हैं`,
    chargeDay: (n) => `क़रीब ${rupees(n)} कटने वाले हैं`,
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
  more: {
    month: 'तुमचा महिना',
    how: 'ॲप कसं चालावं',
    pay: { title: 'पगार आणि कामाचे तास', note: 'तुमच्या एका तासाची कमाई किती' },
    tryOut: { title: 'करून बघा', note: 'एक खोटं फूड ॲप आणि एक सॅम्पल नोटिफिकेशन' },
    sample: { title: 'सॅम्पल महिना बघा', note: 'एका काल्पनिक व्यक्तीचा महिना, फिरून बघायला' },
    putAside: 'तुमचा स्वतःचा महिना बाजूला ठेवला जाईल, पुसला जाणार नाही',
    putAsideNote: 'तो याच फोनवर जसा आहे तसाच राहील. सॅम्पल महिन्यात काहीही केलंत तरी त्याला धक्का लागणार नाही, आणि याच स्क्रीनवरून तो परत येईल.',
    go: 'सॅम्पल महिना बघा',
    stay: 'आत्ता नको',
    failed: 'तुमचा महिना बाजूला ठेवता आला नाही, म्हणून काहीच बदललं नाही.',
    visiting: 'हा सॅम्पल महिना आहे. तुमचा स्वतःचा महिना याच फोनवर आहे, तुम्ही सोडला होता तसाच.',
    back: 'माझ्या महिन्यावर परत जा',
  },
  helper: {
    promise: 'आम्ही फक्त भाव बघतो. ऑर्डर आणि पेमेंट तुम्हीच करता.',
  },
  add: {
    off: 'स्टेटमेंट आणि फोटो वाचणं अजून सुरू नाही',
    offNote: 'ते सुरू होईपर्यंत, काही घेताना सांगा. आम्ही ते मोजू.',
    tell: 'काहीतरी घ्यायचंय',
  },
  calendar: {
    costly: (day, each) => `${weekdayName(day, 'mr-IN')}ी सर्वात जास्त खर्च, दर वेळी साधारण ${rupees(each)}`,
    aside: 'बाजूला ठेवलेले पैसे',
    charge: 'पेमेंट जाणार आहे',
    asideDay: (n) => `${rupees(n)} बाजूला ठेवलेत`,
    chargeDay: (n) => `साधारण ${rupees(n)} जाणार आहेत`,
  },
};

export const placesCopy: Record<Lang, PlacesCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
