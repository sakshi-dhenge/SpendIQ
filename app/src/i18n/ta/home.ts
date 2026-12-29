import type { homeCopy as Copy } from '../home.ts';
import { rupees } from '../../core/format.ts';
import { within } from './forms.ts';

const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')}, ${names.at(-1)}` : names[0]);

export const homeCopy: (typeof Copy)['en-IN'] = {
  parts: { morning: 'காலை', day: 'மதியம்', evening: 'மாலை', night: 'இரவு' },
  low: (w) => `${listed(w.map((x) => x.for))} கொஞ்சம்தான் மீதி`,
  todo: 'செய்ய வேண்டியவை', know: 'தெரிந்துகொள்ள',
  calm: { title: 'இன்று செய்ய எதுவுமில்லை', note: 'ஏதாவது இருந்தால் சொல்கிறேன்.' },
  more: (n) => `இன்னும் ${n} பார்க்க`, less: 'குறைவாகப் பார்க்க',
  known: {
    renews: (name) => `${name} ரின்யூ ஆகும்`, every: { week: 'வாரா வாரம்', month: 'மாதா மாதம்', quarter: 'மூன்று மாதத்துக்கு ஒருமுறை', year: 'வருடத்துக்கு ஒருமுறை' },
    goal: (saved, target, by) => `${rupees(target)}-ல் ${rupees(saved)}${by ? `, ${within(by)}` : ''}`,
    goalEmpty: 'விர்ச்சுவல் வாலட்டில் இன்னும் எதுவும் இல்லை',
    goalPaused: 'நிறுத்தி வைத்தது',
  },
  pill: { debit: 'ரத்து செய்ய', how: 'நிறுத்துவது எப்படி', learn: 'சேர்க்க', move: (n) => `${rupees(n)} மாற்ற`, yes: 'ஒன்றுதான்' },
  guess: { title: 'நான் போட்ட பட்ஜெட் ஒரு கணிப்புதான்', note: 'வழக்கமாகச் செலவாகும் அளவை வைக்கலாம்', action: 'வைக்க' },
  starting: (more) => `முதலில் நான் கணித்த தொகையை இந்த பட்ஜெட்களுக்குப் பிரித்திருக்கிறேன். ${more ? `இன்னும் ${rupees(more)} எந்த பட்ஜெட்டிலும் இல்லை. ` : ''}மாற்ற, ஒன்றைத் தட்டுங்கள்.`,
  leftFor: (what) => `${what} மீதி`,
  budgets: 'இந்த மாதம் ஒவ்வொரு பட்ஜெட்டிலும் எவ்வளவு மீதி',
  budgetLeft: (n) => `இந்த மாதம் ${rupees(n)} மீதி`,
  budgetOver: (n) => `இந்த மாதம் ${rupees(n)} அதிகம்`,
  goalDone: 'முழுவதும் சேர்ந்துவிட்டது',
  hintSay: '31 அன்று நண்பர்களோடு டின்னர், 1200',
  thenShops: 'இப்போது விலையை ஒப்பிடலாம்',
  start: { title: 'மாதம் எவ்வளவு பணம் வருகிறது?', text: 'அப்போது மாதம் முழுக்க எவ்வளவு மீதி என்று காட்ட முடியும்.', action: 'சம்பளத்தைச் சேர்க்க' },
  first: { title: 'இன்று என்ன செலவு?', text: 'எல்லாவற்றையும் ஒரே முறையில் சொல்லுங்கள், “டீ 20, ஆட்டோ 80, லஞ்ச் 150” மாதிரி.', action: 'சொல்ல', pay: 'சேர்க்க' },
};
