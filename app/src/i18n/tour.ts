import { inEvery } from './every.ts';

/** The live demo on a laptop: what the app does, one feature at a time, beside a phone that does it. */
export type StopId = 'home' | 'before' | 'ask' | 'calendar' | 'goals' | 'month' | 'sees';
type Stop = { name: string; text: string; /** The button that takes them there from the stop before. */ go: string };
type Tour = { tour: string; language: string; android: string; code: string; stops: Record<StopId, Stop> };

/** `month` is the name of the month the demo is in. */
export const tourCopy = inEvery<(month: string) => Tour>('tourCopy', {
  'en-IN': (month) => ({
    tour: 'What it does', language: 'Language', android: 'Android app', code: 'Code on GitHub',
    stops: {
      home: { name: 'Your month, sorted', go: 'Start again', text: 'On your own phone, SpendIQ reads the bank’s texts and emails after a yes, and sorts every payment. There is nothing to type.' },
      before: { name: 'Before you pay', go: 'Open a food app', text: 'What’s left for food is there the moment a food app opens. Order something and watch the budget move, or tap Skip it.' },
      ask: { name: 'Ask Chanakya', go: 'Ask Chanakya', text: 'Speak or type in English or ten Indian languages, or mix them. Sarvam’s models listen, answer and speak. The phone works out every amount.' },
      calendar: { name: 'Where it went', go: 'See the calendar', text: 'The stronger the colour, the more was spent that day. Tap a day to see its payments.' },
      goals: { name: 'A goal with a date', go: 'See the goal', text: 'When it will arrive at today’s pace, and what would bring it closer.' },
      month: { name: `${month} as a story`, go: `See ${month} so far`, text: 'What stood out this month, one page at a time. Tap the right side to go on.' },
      sees: { name: 'What AI sees', go: 'See what AI sees', text: 'The exact words and amounts a question sends to Sarvam. Names, phone numbers and account numbers from your payments stay on the phone.' },
    },
  }),
  'hi-IN': (month) => ({
    tour: 'यह क्या-क्या करता है', language: 'भाषा', android: 'Android ऐप', code: 'GitHub पर कोड',
    stops: {
      home: { name: 'पूरा महीना, एक जगह', go: 'शुरू से देखें', text: 'आपके अपने फ़ोन पर SpendIQ, आपकी हाँ के बाद, बैंक के मैसेज और ईमेल पढ़कर हर पेमेंट को उसकी जगह रखता है। कुछ लिखना नहीं पड़ता।' },
      before: { name: 'पेमेंट से पहले', go: 'एक फ़ूड ऐप खोलें', text: 'फ़ूड ऐप खुलते ही दिख जाता है कि खाने के लिए कितना बचा है। कुछ ऑर्डर करके देखिए कि बजट कैसे बदलता है, या उसे छोड़ दीजिए।' },
      ask: { name: 'चाणक्य से पूछें', go: 'चाणक्य से पूछें', text: 'हिन्दी समेत ग्यारह भाषाओं में, या मिलाकर, बोलकर या लिखकर पूछिए। सुनना, जवाब देना और बोलना Sarvam के मॉडल करते हैं। हर रकम का हिसाब फ़ोन करता है।' },
      calendar: { name: 'पैसे कहाँ गए', go: 'कैलेंडर देखें', text: 'रंग जितना गहरा, उस दिन खर्च उतना ज़्यादा। किसी दिन को दबाइए, उसके पेमेंट दिखेंगे।' },
      goals: { name: 'तारीख़ वाला लक्ष्य', go: 'लक्ष्य देखें', text: 'आज की रफ़्तार से लक्ष्य कब पूरा होगा, और वह जल्दी कैसे हो सकता है।' },
      month: { name: `${month} की कहानी`, go: `अब तक का ${month} देखें`, text: 'इस महीने की ख़ास बातें, एक-एक पन्ने में। आगे जाने के लिए दाईं तरफ़ दबाइए।' },
      sees: { name: 'AI क्या देखता है', go: 'देखें कि AI क्या देखता है', text: 'एक सवाल के साथ Sarvam को जो शब्द और रकम जाते हैं, हूबहू वही। आपके पेमेंट से लोगों के नाम, फ़ोन नंबर और खाते के नंबर फ़ोन पर ही रहते हैं।' },
    },
  }),
  'mr-IN': (month) => ({
    tour: 'हे काय काय करतं', language: 'भाषा', android: 'Android ॲप', code: 'GitHub वर कोड',
    stops: {
      home: { name: 'पूर्ण महिना, एकाच ठिकाणी', go: 'पुन्हा सुरुवातीपासून', text: 'तुमच्या स्वतःच्या फोनवर SpendIQ, तुम्ही हो म्हटल्यावर, बँकेचे मेसेज आणि ईमेल वाचून प्रत्येक पेमेंट त्याच्या जागी ठेवतं. काही लिहावं लागत नाही.' },
      before: { name: 'पैसे देण्याआधी', go: 'एक फूड ॲप उघडा', text: 'फूड ॲप उघडताच दिसतं की जेवणासाठी किती उरले आहेत. काही ऑर्डर करून बघा की बजेट कसं बदलतं, किंवा ते सोडून द्या.' },
      ask: { name: 'चाणक्यला विचारा', go: 'चाणक्यला विचारा', text: 'मराठीसह अकरा भाषांत, किंवा मिसळून, बोलून किंवा लिहून विचारा. ऐकणं, उत्तर देणं आणि बोलणं Sarvam ची मॉडेल्स करतात. प्रत्येक रकमेचा हिशोब फोन करतो.' },
      calendar: { name: 'पैसे कुठे गेले', go: 'कॅलेंडर बघा', text: 'रंग जितका गडद, त्या दिवशी खर्च तितका जास्त. एखाद्या दिवसावर टॅप करा, त्याची पेमेंट्स दिसतील.' },
      goals: { name: 'तारीख असलेलं ध्येय', go: 'ध्येय बघा', text: 'आजच्या वेगाने ध्येय कधी पूर्ण होईल, आणि ते लवकर कसं होऊ शकतं.' },
      month: { name: `${month}ची गोष्ट`, go: `आतापर्यंतचा ${month} बघा`, text: 'या महिन्यातल्या खास गोष्टी, एकेका पानावर. पुढे जाण्यासाठी उजवीकडे टॅप करा.' },
      sees: { name: 'AI काय बघतं', go: 'AI काय बघतं ते बघा', text: 'एका प्रश्नासोबत Sarvam कडे जे शब्द आणि रकमा जातात, अगदी तेच. तुमच्या पेमेंट्समधली लोकांची नावं, फोन नंबर आणि खात्याचे नंबर फोनवरच राहतात.' },
    },
  }),
});
