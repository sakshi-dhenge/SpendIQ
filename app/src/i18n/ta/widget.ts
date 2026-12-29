import type { widgetCopy as Copy } from '../widget.ts';

export const widgetCopy: (typeof Copy)['en-IN'] = {
  start: 'தொடங்க, தட்டுங்கள்', ask: 'SpendIQ-இடம் கேட்க',
  pin: { title: 'ஹோம் ஸ்கிரீனில் சேர்க்க', note: 'SpendIQ-ஐத் திறக்காமலே எவ்வளவு மீதி என்று பார்க்கலாம்.' },
  over: 'இந்த மாதம் அதிகம்',
  plan: (item) => `இன்று ${item}`, counted: 'ஏற்கனவே பட்ஜெட்டில் உள்ளது',
  kept: (n) => `${n} செலவாகவில்லை`, saved: 'செலவாகவில்லை', stays: 'இன்னும் பட்ஜெட்டில் உள்ளது',
  sooner: (goal, days) => (days ? `சேர்ந்தது, ${goal} ${days} நாள் முன்னதாக முடியும்` : `${goal} வாலட்டில் சேர்ந்தது`),
};
