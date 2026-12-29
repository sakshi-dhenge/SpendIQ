import type { askedCopy as Copy } from '../asked.ts';
import { rupees } from '../../core/format.ts';
import { within } from './forms.ts';

export const askedCopy: (typeof Copy)['en-IN'] = {
  goal: {
    target: (name) => `${name} இலக்கு`, saved: (name) => `${name} இலக்குக்கு இதுவரை சேர்ந்தது`, when: (name) => `அன்று ${name} முழுவதும் சேரும்`, pace: (name, date) => `ஒரு மாதத்துக்கு வைத்தால், ${name} ${date} அன்று முடியும்`,
    toGo: (n) => `இன்னும் ${rupees(n)} சேர்க்க வேண்டும்.`, has: (n) => `இதுவரை ${rupees(n)} சேர்ந்தது.`, by: (n, date) => `மாதம் ${rupees(n)} வைத்தால் ${date} அன்று முடியும்.`, days: (days, n) => `அதற்கு இன்னும் ${days} நாள், மாதம் ${rupees(n)} வைத்தால்.`,
  },
  keep: {
    from: (n, w) => `${w.budgetOf}டிலிருந்து ${rupees(n)} எடுக்கலாம்.`, fromText: (left, till, stays, w) => (stays ? `அங்கே ${till} ${rupees(left)} மீதி, அதனால் ${w.for} ${rupees(stays)} இருக்கும்.` : `அங்கே ${till} மீதி இருப்பது அவ்வளவுதான்.`),
    few: (n) => `ஒன்றுக்கு மேற்பட்ட பட்ஜெட்டிலிருந்து ${rupees(n)} எடுக்கலாம்.`, line: (name, n, left) => `${name}: மீதி ${rupees(left)}, அதில் ${rupees(n)}`,
    most: (n) => `இந்த மாதம் பட்ஜெட்களிலிருந்து அதிகபட்சம் ${rupees(n)} எடுக்கலாம்.`, mostText: (short) => `இது நீங்கள் சேமிக்க நினைப்பதை விட ${rupees(short)} குறைவு.`,
    not: (w) => `${w.budgetOf}டிலிருந்து மட்டும் முடியாது.`, notText: (left, short, w) => `${w.for} ${rupees(left)} மீதி, நீங்கள் சேமிக்க நினைப்பதை விட ${rupees(short)} குறைவு.`, rest: (w, left) => `மீதியை ${w.budgetOf}டிலிருந்து எடுக்கலாம், அங்கே ${rupees(left)} உள்ளது.`,
  },
  due: { after: (card) => `${card} பில் கட்ட கடைசி நாள்`, text: (n, least) => `${rupees(n)} கட்ட வேண்டும்.${least ? ` மினிமம் ${rupees(least)}.` : ''}` },
  minimum: { after: (card) => `${card} பில்லில் இன்னும் மீதி இருக்கும்`, text: (least, on) => `மினிமம் ${rupees(least)}, ${within(on)}. அதை மட்டும் கட்டினால் மீதி எல்லாவற்றுக்கும் வட்டி சேரும். எவ்வளவு என்று பேங்க் மெசேஜில் இல்லை.` },
  paidWith: { card: (card) => `${card} மூலம் கட்டியது.`, bank: (bank) => `${bank} அக்கவுண்ட்டிலிருந்து போனது.`, unknown: 'எதிலிருந்து என்று பேங்க் மெசேஜில் இல்லை.', row: (name, n, on) => `${name}, ${rupees(n)}, ${on}.`, line: (from, n) => `${from}: ${rupees(n)}` },
  topOne: (name, n, on) => `பெரியது **${rupees(n)}**: ${name}, ${on}.`,
  thisOne: (name, n, on) => `**${rupees(n)}**, ${name}, ${on}.`,
  skipped: { line: (what, n) => `தவிர்த்தது ${what}, ${rupees(n)}`, note: (all, left) => `எதுவும் செலவாகக் கணக்காகவில்லை. ${left ? `${left} ` : ''}தவிர்த்ததால் இந்த மாதம் ${all} செலவாகவில்லை.` },
  back: 'மற்றவர்கள் தர வேண்டியது',
  inYear: 'ஒரு வருடத்தில் மிச்சமாவது',
  sum: 'மொத்தம்',
  under: (what, w) => `${what} ${w.budgetOf}டில் உள்ளது. மாற்ற, “ஷாப்பிங்குக்கு மாற்றுங்கள்” என்று சொல்லுங்கள்.`,
  noBudget: (what) => `${what} எந்த பட்ஜெட்டிலும் இல்லை, அதனால் பட்ஜெட்டில் எதுவும் குறையாது. மாத மொத்தத்தில் மட்டும் வரும். மாற்ற, “ஷாப்பிங்குக்கு மாற்றுங்கள்” என்று சொல்லுங்கள்.`,
};
