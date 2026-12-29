import { inEvery } from './every.ts';

/** Choosing a language, and what the phone can do in one while AI is off. */
export type LanguageCopy = {
  title: string;
  /** Under the few on the first page: opens the list of all eleven. */
  all: string;
  /** A language's words are fetched the first time it is chosen. `name` is in its own letters: "தமிழ்". */
  failed: (name: string) => string;
  /** They typed in one of the eight languages while AI is off. Questions to tap follow. */
  typed: string;
};

export const languageCopy = inEvery<LanguageCopy>('languageCopy', {
  'en-IN': {
    title: 'Language', all: 'All languages',
    failed: (name) => `${name} didn’t load. Check your connection and tap it again.`,
    typed: 'With AI off, I can read typed questions only in English, Hindi and Marathi. Tap one of these instead.',
  },
  'hi-IN': {
    title: 'भाषा', all: 'सभी भाषाएँ',
    failed: (name) => `${name} लोड नहीं हुई। इंटरनेट देखकर उसे दोबारा चुनें।`,
    typed: 'AI बंद होने पर मैं सिर्फ़ English, हिन्दी और मराठी में लिखे सवाल पढ़ सकती हूँ। इनमें से कोई चुनें।',
  },
  'mr-IN': {
    title: 'भाषा', all: 'सगळ्या भाषा',
    failed: (name) => `${name} लोड झाली नाही. इंटरनेट तपासून ती पुन्हा निवडा.`,
    typed: 'AI बंद असताना मला फक्त English, हिन्दी आणि मराठीत लिहिलेले प्रश्न वाचता येतात. यापैकी एक निवडा.',
  },
});
