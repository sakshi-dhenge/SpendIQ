import { LANGS } from '../core/langs.ts';
import { inEvery } from './every.ts';

/** The live demo on a laptop: what the app does, one feature at a time, beside a phone that does it. */
export type StopId = 'home' | 'before' | 'ask' | 'calendar' | 'goals' | 'month' | 'sees';
type Stop = { name: string; text: string; /** The action for this stop. */ go: string };
type Tour = { tour: string; sarvam: (languages: number) => string; language: string; android: string; code: string; stops: Record<StopId, Stop> };

/** `month` is the name of the month the demo is in. */
export const tourCopy = inEvery<(month: string) => Tour>('tourCopy', {
  'en-IN': (month) => ({
    sarvam: (n) => `Sarvam’s AI hears, answers and speaks in ${n}\u00a0languages.`,
    tour: 'Try it in the phone', language: 'Language', android: 'Android app', code: 'Code on GitHub',
    stops: {
      home: { name: 'Your month, sorted', go: 'See your money', text: 'On your own phone, SpendIQ reads the bank’s texts and emails after a yes, and sorts every payment. There is nothing to type.' },
      before: { name: 'Smart nudge', go: 'See the food budget', text: 'SpendIQ nudges you whenever you open a shopping or food app, so you know what’s left before you pay.' },
      ask: { name: 'Ask Chanakya', go: 'Ask Chanakya', text: `Ask by voice or text, in ${LANGS.length}\u00a0languages. Sarvam understands the question, and your phone does the maths.` },
      calendar: { name: 'Where it went', go: 'See every place', text: 'The stronger the colour, the more was spent that day. Tap a day to see its payments.' },
      goals: { name: 'Virtual wallet', go: 'Find ways to save', text: 'Money you set aside for a goal. It never leaves your bank, but SpendIQ stops counting it as free to spend.' },
      month: { name: `${month} as a story`, go: 'Replay the story', text: 'What stood out this month, one page at a time. Tap the right side to go on.' },
      sees: { name: 'What AI sees', go: 'Show the budget details', text: 'The exact words and amounts a question sends to Sarvam. Names, phone numbers and account numbers from your payments stay on the phone.' },
    },
  }),
  'hi-IN': (month) => ({
    sarvam: (n) => `आपकी हाँ पर Sarvam का AI ${n} भाषाओं में सुनता है, जवाब देता है और बोलता है।`,
    tour: 'यह क्या-क्या करता है', language: 'भाषा', android: 'Android ऐप', code: 'GitHub पर कोड',
    stops: {
      home: { name: 'पूरा महीना, एक जगह', go: 'अपना हिसाब देखें', text: 'आपके अपने फ़ोन पर SpendIQ, आपकी हाँ के बाद, बैंक के मैसेज और ईमेल पढ़कर हर पेमेंट को उसकी जगह रखता है। कुछ लिखना नहीं पड़ता।' },
      before: { name: 'पेमेंट से पहले', go: 'खाने का बजट देखें', text: 'Swiggy खुलते ही SpendIQ बताता है कि खाने के लिए कितना बाकी है। ऑर्डर का पेमेंट करके देखिए, हिसाब अपने-आप बदलता है। या “Skip it” दबाइए।' },
      ask: { name: 'चाणक्य से पूछें', go: 'चाणक्य से पूछें', text: 'अपनी भाषा में बोलें या लिखें। दो भाषाएँ मिला भी सकते हैं। Sarvam सवाल समझता है और फ़ोन हिसाब करता है।' },
      calendar: { name: 'पैसे कहाँ गए', go: 'सभी जगहें देखें', text: 'रंग जितना गहरा, उस दिन खर्च उतना ज़्यादा। किसी दिन को दबाइए, उसके पेमेंट दिखेंगे।' },
      goals: { name: 'तारीख़ वाला लक्ष्य', go: 'बचत के तरीके देखें', text: 'उसके पैसे वर्चुअल वॉलेट में जाते हैं। रहते बैंक में ही हैं, पर खर्च के लिए खाली नहीं गिने जाते।' },
      month: { name: `${month} की कहानी`, go: 'कहानी फिर से देखें', text: 'इस महीने की ख़ास बातें, एक-एक पन्ने में। आगे जाने के लिए दाईं तरफ़ दबाइए।' },
      sees: { name: 'AI क्या देखता है', go: 'बजट का ब्योरा देखें', text: 'एक सवाल के साथ Sarvam को जो शब्द और रकम जाते हैं, हूबहू वही। आपके पेमेंट से लोगों के नाम, फ़ोन नंबर और खाते के नंबर फ़ोन पर ही रहते हैं।' },
    },
  }),
  'mr-IN': (month) => ({
    sarvam: (n) => `तुम्ही हो म्हटल्यावर Sarvam चं AI ${n} भाषांत ऐकतं, उत्तर देतं आणि बोलतं.`,
    tour: 'हे काय काय करतं', language: 'भाषा', android: 'Android ॲप', code: 'GitHub वर कोड',
    stops: {
      home: { name: 'पूर्ण महिना, एकाच ठिकाणी', go: 'तुमचे पैसे बघा', text: 'तुमच्या स्वतःच्या फोनवर SpendIQ, तुम्ही हो म्हटल्यावर, बँकेचे मेसेज आणि ईमेल वाचून प्रत्येक पेमेंट त्याच्या जागी ठेवतं. काही लिहावं लागत नाही.' },
      before: { name: 'पैसे देण्याआधी', go: 'जेवणाचं बजेट बघा', text: 'Swiggy उघडताच SpendIQ सांगतं की जेवणासाठी किती बाकी आहे. ऑर्डरचे पैसे भरून बघा, हिशोब आपोआप बदलतो. किंवा “Skip it” दाबा.' },
      ask: { name: 'चाणक्यला विचारा', go: 'चाणक्यला विचारा', text: 'तुमच्या भाषेत बोला किंवा लिहा. दोन भाषा मिसळल्या तरी चालतील. Sarvam प्रश्न समजून घेतं आणि फोन हिशोब करतो.' },
      calendar: { name: 'पैसे कुठे गेले', go: 'सगळी ठिकाणं बघा', text: 'रंग जितका गडद, त्या दिवशी खर्च तितका जास्त. एखाद्या दिवसावर टॅप करा, त्याची पेमेंट्स दिसतील.' },
      goals: { name: 'तारीख असलेलं ध्येय', go: 'बचतीचे मार्ग बघा', text: 'त्याचे पैसे व्हर्च्युअल वॉलेटमध्ये जातात. राहतात बँकेतच, पण खर्चासाठी मोकळे धरले जात नाहीत.' },
      month: { name: `${month}ची गोष्ट`, go: 'गोष्ट पुन्हा बघा', text: 'या महिन्यातल्या खास गोष्टी, एकेका पानावर. पुढे जाण्यासाठी उजवीकडे टॅप करा.' },
      sees: { name: 'AI काय बघतं', go: 'बजेटचा तपशील बघा', text: 'एका प्रश्नासोबत Sarvam कडे जे शब्द आणि रकमा जातात, अगदी तेच. तुमच्या पेमेंट्समधली लोकांची नावं, फोन नंबर आणि खात्याचे नंबर फोनवरच राहतात.' },
    },
  }),
});
