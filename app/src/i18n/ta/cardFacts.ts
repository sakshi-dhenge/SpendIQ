import type { cardFactCopy as Copy } from '../cardFacts.ts';
import { rupees } from '../../core/format.ts';
import { within } from './forms.ts';

export const cardFactCopy: (typeof Copy)['en-IN'] = {
  name: (bank) => `${bank} கார்டு`,
  owed: {
    after: (card) => `${card}, மொத்தம் கட்ட வேண்டியது`, none: (card) => `${card}: கட்ட வேண்டியது எதுவும் இல்லை.`, paid: (n) => `கடைசி பில் ${rupees(n)} கட்டிவிட்டீர்கள்.`,
    due: (n, on) => `அதில் ${rupees(n)} கட்ட வேண்டிய நாள் ${on}.`,
  },
  minimum: {
    after: (card) => `${card}, குறைந்தபட்சம் கட்ட வேண்டியது`, bill: (n, on) => `முழு பில் ${rupees(n)}, கட்ட வேண்டிய நாள் ${on}. முழுவதும் கட்டினால் வட்டி சேராது.`,
    unknown: 'பேங்க் மெசேஜில் மினிமம் தொகை இல்லை.', none: 'கட்ட வேண்டிய கார்டு பில் எதுவும் இல்லை.',
  },
  limit: { after: (card) => `${card}, இன்னும் பயன்படுத்தக்கூடியது`, said: (on) => `${on} அன்று பேங்க் சொன்னது.`, unknown: (card) => `${card}: லிமிட்டில் எவ்வளவு மீதி என்று பேங்க் இன்னும் சொல்லவில்லை.`, line: (card, n) => `${card}: ${rupees(n)}` },
  since: { after: (card) => `${card}, கடைசி பில்லுக்குப் பிறகு`, none: (card) => `${card}: கடைசி பில்லுக்குப் பிறகு எதுவும் வாங்கவில்லை.` },
  afterBill: { after: 'கார்டு பில் போக பேங்க்கில் மீதி', bill: (n, on) => `பில் ${rupees(n)}, ${within(on)}.` },
  afterCard: { after: 'கார்டு தொகை முழுவதையும் கட்டிய பிறகு பேங்க்கில் மீதி', bill: (n, on) => `கார்டில் ${rupees(n)} மட்டும் ${within(on)} கட்ட வேண்டும்.`, card: 'கார்டு முழுவதும்' },
};
