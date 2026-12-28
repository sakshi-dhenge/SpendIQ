import type { Lang } from '../core/types.ts';

type Line = { title: string; note: string };

/** Tips from AI: the row that leads to them, and what a tip sends, which is less than a question does. */
const en = {
  title: 'What AI sees', more: 'And what stays on your phone',
  goes: 'What goes for a tip',
  less: { title: 'Less than for a question', note: 'No names, rupees or dates. Swiggy goes as “food_app_1”, and an amount as a rough share of your month. The real names go back in on this phone.' } as Line,
  read: 'Read the note', every: 'Every word of it', sent: (when: string) => `Every word, as it went on ${when}`,
  row: {
    off: { title: 'Get tips from AI', note: 'The note for a tip has no names, rupees or dates' },
    on: { title: 'Tips from AI', note: 'See everything it is told' },
    sample: { title: 'These tips are samples', note: 'See what AI would be told' },
  } satisfies Record<string, Line>,
};
export type TipsCopy = typeof en;

const hi: TipsCopy = {
  title: 'AI क्या देखता है', more: 'और क्या आपके फ़ोन पर ही रहता है',
  goes: 'टिप के लिए क्या जाता है',
  less: { title: 'सवाल से कम', note: 'न नाम, न रुपये, न तारीख़। Swiggy की जगह “food_app_1” जाता है, और रकम की जगह महीने का मोटा हिस्सा। असली नाम इसी फ़ोन पर वापस जुड़ते हैं।' },
  read: 'नोट पढ़ें', every: 'इसका हर शब्द', sent: (when) => `हर शब्द, जैसा ${when} को गया`,
  row: {
    off: { title: 'AI से टिप लें', note: 'टिप के नोट में नाम, रुपये या तारीख़ नहीं होती' },
    on: { title: 'AI से मिली टिप', note: 'देखें कि उसे क्या बताया गया' },
    sample: { title: 'ये टिप सैंपल हैं', note: 'देखें कि AI को क्या बताया जाएगा' },
  },
};

const mr: TipsCopy = {
  title: 'AI काय बघतं', more: 'आणि काय तुमच्या फोनवरच राहतं',
  goes: 'टिपसाठी काय जातं',
  less: { title: 'प्रश्नापेक्षा कमी', note: 'नावं नाहीत, रुपये नाहीत, तारखा नाहीत. Swiggy ऐवजी “food_app_1” जातं, आणि रकमेऐवजी महिन्याचा साधारण हिस्सा. खरी नावं याच फोनवर परत येतात.' },
  read: 'नोट वाचा', every: 'त्यातला प्रत्येक शब्द', sent: (when) => `प्रत्येक शब्द, ${when} ला गेला तसा`,
  row: {
    off: { title: 'AI कडून टिप घ्या', note: 'टिपच्या नोटमध्ये नावं, रुपये किंवा तारखा नसतात' },
    on: { title: 'AI कडून आलेल्या टिप', note: 'त्याला काय सांगितलं ते बघा' },
    sample: { title: 'या टिप नमुना आहेत', note: 'AI ला काय सांगितलं जाईल ते बघा' },
  },
};

export const tipsCopy: Record<Lang, TipsCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
