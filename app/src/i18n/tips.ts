import type { Sheet } from '../brain/forAI.ts';
import type { Lang } from '../core/types.ts';

type Place = Sheet['places'][number];
type Line = { title: string; note: string };

/** Tips from AI, and the page that shows all it is told. */
const en = {
  title: 'What AI sees', more: 'And what stays on your phone',
  head: 'No names. No rupees. No dates.',
  sub: 'Your phone swaps them out before it asks Sarvam’s AI for a tip.',
  here: 'On your phone', example: 'For example', there: 'In the note',
  share: (n: number) => `about ${n}% of the month`,
  paid: { once: 'once', a_few_times: 'a few times', often: 'often', very_often: 'very often' } satisfies Record<Place['paid'], string>,
  days: { weekdays: 'on weekdays', weekends: 'at weekends', any_day: 'on any day' } satisfies Record<Place['days'], string>,
  hours: { morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening', late_night: 'late at night', any_time: 'at any time' } satisfies Record<Place['hours'], string>,
  never: { title: 'Never in the note', note: 'People you pay, your bank and cards, payment references, what you bought, your goal’s name and where you are.' } as Line,
  whole: { title: 'When you speak or upload', note: 'Your words and files go to Sarvam as they are, and so does a line it reads aloud. A shop your phone can’t place goes by its name alone.' } as Line,
  read: 'Read the note', every: 'Every word of it', sent: (when: string) => `Every word, as it went on ${when}`,
  size: (n: number) => `${n.toLocaleString('en-IN')} characters, and nothing else.`,
  use: { title: 'Tips from AI', note: 'When you open Ways to save' } as Line,
  none: 'This copy of the app isn’t connected to AI',
  row: {
    off: { title: 'Get tips from AI', note: 'It never sees names, rupees or dates' },
    on: { title: 'Tips from AI', note: 'See everything it is told' },
    sample: { title: 'These tips are samples', note: 'See what AI would be told' },
  } satisfies Record<string, Line>,
};
export type TipsCopy = typeof en;

const hi: TipsCopy = {
  title: 'AI क्या देखता है', more: 'और क्या आपके फ़ोन पर ही रहता है',
  head: 'न नाम, न रुपये, न तारीख़।',
  sub: 'Sarvam के AI से टिप माँगने से पहले आपका फ़ोन इन्हें बदल देता है।',
  here: 'आपके फ़ोन पर', example: 'जैसे', there: 'नोट में',
  share: (n) => `महीने का करीब ${n}%`,
  paid: { once: 'एक बार', a_few_times: 'कुछ बार', often: 'अक्सर', very_often: 'बहुत बार' },
  days: { weekdays: 'सोमवार से शुक्रवार', weekends: 'शनिवार-रविवार', any_day: 'किसी भी दिन' },
  hours: { morning: 'सुबह', afternoon: 'दोपहर में', evening: 'शाम को', late_night: 'देर रात', any_time: 'किसी भी समय' },
  never: { title: 'नोट में कभी नहीं', note: 'जिन लोगों को पैसे भेजते हैं, आपका बैंक और कार्ड, पेमेंट के रेफ़रेंस, क्या ख़रीदा, लक्ष्य का नाम और आप कहाँ हैं।' },
  whole: { title: 'जब आप बोलें या अपलोड करें', note: 'आपके शब्द, फ़ाइलें और बोलकर सुनाई जाने वाली लाइन वैसे ही Sarvam को जाती हैं। जो दुकान फ़ोन न पहचाने, उसका सिर्फ़ नाम जाता है।' },
  read: 'नोट पढ़ें', every: 'इसका हर शब्द', sent: (when) => `हर शब्द, जैसा ${when} को गया`,
  size: (n) => `${n.toLocaleString('en-IN')} अक्षर, और कुछ नहीं।`,
  use: { title: 'AI से टिप', note: 'जब आप बचाने के तरीके खोलें' },
  none: 'ऐप की यह कॉपी AI से जुड़ी नहीं है',
  row: {
    off: { title: 'AI से टिप लें', note: 'वह नाम, रुपये या तारीख़ कभी नहीं देखता' },
    on: { title: 'AI से मिली टिप', note: 'देखें कि उसे क्या बताया गया' },
    sample: { title: 'ये टिप सैंपल हैं', note: 'देखें कि AI को क्या बताया जाएगा' },
  },
};

const mr: TipsCopy = {
  title: 'AI काय बघतं', more: 'आणि काय तुमच्या फोनवरच राहतं',
  head: 'नावं नाहीत, रुपये नाहीत, तारखा नाहीत.',
  sub: 'Sarvam च्या AI ला टिप विचारण्याआधी तुमचा फोन हे सगळं बदलतो.',
  here: 'तुमच्या फोनवर', example: 'उदाहरणार्थ', there: 'नोटमध्ये',
  share: (n) => `महिन्याचा सुमारे ${n}%`,
  paid: { once: 'एकदा', a_few_times: 'काही वेळा', often: 'बऱ्याचदा', very_often: 'खूप वेळा' },
  days: { weekdays: 'सोमवार ते शुक्रवार', weekends: 'शनिवार-रविवार', any_day: 'कोणत्याही दिवशी' },
  hours: { morning: 'सकाळी', afternoon: 'दुपारी', evening: 'संध्याकाळी', late_night: 'उशिरा रात्री', any_time: 'कोणत्याही वेळी' },
  never: { title: 'नोटमध्ये कधीच नाही', note: 'तुम्ही ज्यांना पैसे देता ती माणसं, तुमची बँक आणि कार्ड, पेमेंटचे रेफरन्स, काय घेतलं, ध्येयाचं नाव आणि तुम्ही कुठे आहात.' },
  whole: { title: 'तुम्ही बोलता किंवा अपलोड करता तेव्हा', note: 'तुमचे शब्द, फाइल्स आणि बोलून सांगितली जाणारी ओळ जशीच्या तशी Sarvam कडे जाते. फोनला न कळलेल्या दुकानाचं फक्त नाव जातं.' },
  read: 'नोट वाचा', every: 'त्यातला प्रत्येक शब्द', sent: (when) => `प्रत्येक शब्द, ${when} ला गेला तसा`,
  size: (n) => `${n.toLocaleString('en-IN')} अक्षरं, आणि बाकी काही नाही.`,
  use: { title: 'AI कडून टिप', note: 'तुम्ही वाचवायचे मार्ग उघडता तेव्हा' },
  none: 'ॲपची ही कॉपी AI ला जोडलेली नाही',
  row: {
    off: { title: 'AI कडून टिप घ्या', note: 'ते नावं, रुपये किंवा तारखा कधीच बघत नाही' },
    on: { title: 'AI कडून आलेल्या टिप', note: 'त्याला काय सांगितलं ते बघा' },
    sample: { title: 'या टिप नमुना आहेत', note: 'AI ला काय सांगितलं जाईल ते बघा' },
  },
};

export const tipsCopy: Record<Lang, TipsCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
