import { count, rupees, weekdayName } from '../core/format.ts';
import type { Lang } from '../core/types.ts';

/** Words for the pretend food app's checkout, the sample month's door, and the plainer screens under More. */
const en = {
  shop: {
    remove: (dish: string) => `Remove one ${dish}`,
    cart: (n: number, total: number) => `${count(n, 'item')} · ${rupees(total)}`,
    viewCart: 'View cart', order: 'Your order', bill: 'Bill details',
    items: 'Item total', delivery: 'Delivery fee', platform: 'Platform fee', gst: 'GST', toPay: 'To pay',
    pay: (n: number) => `Pay ${rupees(n)}`,
    pretend: 'Demo screen. Not connected to Swiggy, nothing is ordered.',
    placed: 'Demo order placed', done: 'Done',
    after: (left: number) => `${rupees(Math.abs(left))} ${left < 0 ? 'over' : 'left'} after this`,
    inCart: (left: number, total: number) => `${rupees(Math.abs(left))} ${left < 0 ? 'over food budget' : 'left for food'} now · ${rupees(total)} in cart`,
    bank: {
      from: 'Bank message, sample',
      body: (n: number) => `${rupees(n)} paid to Swiggy by UPI.`,
      added: 'SpendIQ added it to your month.',
      notAdded: 'It’s a pretend payment, so your own month is unchanged.',
    },
  },
  more: {
    month: 'Your month',
    how: 'How I work',
    pay: { title: 'Pay and hours', note: 'What an hour of your work is worth' },
    /** The same row for somebody whose pay comes on no fixed day. */
    income: 'Income and hours',
    tryOut: { title: 'Try it out', note: 'Swiggy demo and a sample nudge' },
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
    tell: 'I’m about to buy something',
  },
  calendar: {
    costly: (day: number) => `${weekdayName(day, 'en-IN')}s usually cost you the most.`,
    whyCostly: (day: number) => `Why do ${weekdayName(day, 'en-IN')}s cost me the most?`,
    costlier: 'Costlier',
    aside: 'Set aside',
    charge: 'Charge due',
    asideDay: (n: number) => `${rupees(n)} set aside`,
    chargeDay: (n: number) => `a charge of about ${rupees(n)} is coming`,
  },
};

export type PlacesCopy = typeof en;

const hi: PlacesCopy = {
  shop: {
    remove: (dish) => `एक ${dish} हटाएँ`,
    cart: (n, total) => `${n} आइटम · ${rupees(total)}`,
    viewCart: 'कार्ट देखें', order: 'आपका ऑर्डर', bill: 'बिल का हिसाब',
    items: 'खाने का दाम', delivery: 'डिलीवरी शुल्क', platform: 'प्लैटफ़ॉर्म शुल्क', gst: 'जीएसटी', toPay: 'कुल',
    pay: (n) => `${rupees(n)} चुकाएँ`,
    pretend: 'यह डेमो है। Swiggy से जुड़ा नहीं है। कोई ऑर्डर नहीं जाएगा।',
    placed: 'डेमो ऑर्डर हो गया', done: 'ठीक है',
    after: (left) => `इसके बाद ${rupees(Math.abs(left))} ${left < 0 ? 'ज़्यादा' : 'बाकी'}`,
    inCart: (left, total) => `खाने के लिए अभी ${rupees(Math.abs(left))} ${left < 0 ? 'ज़्यादा' : 'बाकी'} · कार्ट में ${rupees(total)}`,
    bank: {
      from: 'बैंक का मैसेज, सैंपल',
      body: (n) => `UPI से Swiggy को ${rupees(n)} दिए गए।`,
      added: 'SpendIQ ने इसे आपके महीने में जोड़ लिया।',
      notAdded: 'यह नकली पेमेंट है, इसलिए आपके अपने महीने में कुछ नहीं बदला।',
    },
  },
  more: {
    month: 'आपका महीना',
    how: 'ऐप कैसे काम करे',
    pay: { title: 'सैलरी और काम के घंटे', note: 'आपके एक घंटे की कमाई कितनी है' },
    income: 'कमाई और काम के घंटे',
    tryOut: { title: 'आज़माकर देखें', note: 'Swiggy डेमो और एक सैंपल नोटिफ़िकेशन' },
    sample: { title: 'सैंपल महीना देखें', note: 'एक काल्पनिक व्यक्ति का महीना, घूमकर देखने के लिए' },
    putAside: 'आपका अपना महीना अलग रखा जाएगा, मिटेगा नहीं',
    putAsideNote: 'वह इसी फ़ोन पर जैसा है वैसा रहेगा। सैंपल महीने में आप जो भी करें, उस पर असर नहीं पड़ेगा, और इसी स्क्रीन से वह वापस आ जाएगा।',
    go: 'सैंपल महीना देखें',
    stay: 'अभी नहीं',
    failed: 'आपका महीना अलग नहीं रख पाई, इसलिए कुछ नहीं बदला।',
    visiting: 'यह सैंपल महीना है। आपका अपना महीना इसी फ़ोन पर है, जैसा आपने छोड़ा था।',
    back: 'अपने महीने पर लौटें',
  },
  helper: {
    promise: 'मैं सिर्फ़ दाम देखती हूँ। ऑर्डर और पेमेंट आपके हाथ में है।',
  },
  add: {
    tell: 'कुछ ख़रीदना है',
  },
  calendar: {
    costly: (day) => `${weekdayName(day, 'hi-IN')} को सबसे ज़्यादा खर्च होता है।`,
    whyCostly: (day) => `${weekdayName(day, 'hi-IN')} को मेरा सबसे ज़्यादा खर्च क्यों होता है?`,
    costlier: 'ज़्यादा खर्च',
    aside: 'अलग रखे',
    charge: 'कटने वाला',
    asideDay: (n) => `${rupees(n)} अलग रखे हैं`,
    chargeDay: (n) => `क़रीब ${rupees(n)} कटने वाले हैं`,
  },
};

const mr: PlacesCopy = {
  shop: {
    remove: (dish) => `एक ${dish} काढा`,
    cart: (n, total) => `${n} पदार्थ · ${rupees(total)}`,
    viewCart: 'कार्ट बघा', order: 'तुमची ऑर्डर', bill: 'बिलाचा तपशील',
    items: 'पदार्थांची किंमत', delivery: 'डिलिव्हरी शुल्क', platform: 'प्लॅटफॉर्म शुल्क', gst: 'जीएसटी', toPay: 'एकूण',
    pay: (n) => `${rupees(n)} भरा`,
    pretend: 'हा डेमो आहे. Swiggy शी जोडलेला नाही. ऑर्डर जाणार नाही.',
    placed: 'डेमो ऑर्डर झाली', done: 'ठीक आहे',
    after: (left) => `यानंतर ${rupees(Math.abs(left))} ${left < 0 ? 'जास्त' : 'उरतील'}`,
    inCart: (left, total) => `जेवणासाठी आता ${rupees(Math.abs(left))} ${left < 0 ? 'जास्त' : 'बाकी'} · कार्टमध्ये ${rupees(total)}`,
    bank: {
      from: 'बँकेचा मेसेज, नमुना',
      body: (n) => `UPI ने Swiggy ला ${rupees(n)} दिले.`,
      added: 'SpendIQ ने ते तुमच्या महिन्यात जोडलं.',
      notAdded: 'हे खोटं पेमेंट आहे, त्यामुळे तुमच्या स्वतःच्या महिन्यात काही बदललं नाही.',
    },
  },
  more: {
    month: 'तुमचा महिना',
    how: 'ॲप कसं चालावं',
    pay: { title: 'पगार आणि कामाचे तास', note: 'तुमच्या एका तासाची कमाई किती' },
    income: 'कमाई आणि कामाचे तास',
    tryOut: { title: 'करून बघा', note: 'Swiggy डेमो आणि एक सॅम्पल नोटिफिकेशन' },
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
    promise: 'मी फक्त भाव बघते. ऑर्डर आणि पेमेंट तुम्हीच करता.',
  },
  add: {
    tell: 'काहीतरी घ्यायचंय',
  },
  calendar: {
    costly: (day) => `${weekdayName(day, 'mr-IN')}ी सर्वात जास्त खर्च होतो.`,
    whyCostly: (day) => `${weekdayName(day, 'mr-IN')}ी माझा सर्वात जास्त खर्च का होतो?`,
    costlier: 'जास्त खर्च',
    aside: 'बाजूला ठेवले',
    charge: 'जाणार आहे',
    asideDay: (n) => `${rupees(n)} बाजूला ठेवलेत`,
    chargeDay: (n) => `साधारण ${rupees(n)} जाणार आहेत`,
  },
};

export const placesCopy: Record<Lang, PlacesCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
