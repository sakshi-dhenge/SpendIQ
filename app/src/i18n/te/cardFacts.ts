import { rupees } from '../../core/format.ts';
import type { cardFactCopy as Copy } from '../cardFacts.ts';
import { dated, te } from './ends.ts';

export const cardFactCopy: (typeof Copy)['en-IN'] = {
  name: (bank) => `${bank} కార్డ్`,
  owed: {
    after: (card) => `మీ ${card} మీద బాకీ`, none: (card) => `మీ ${card} మీద బాకీ ఏమీ లేదు.`, paid: (n) => `దాని చివరి బిల్లు ${rupees(n)} కట్టేశారు.`,
    due: (n, on) => `${on} నాటికి అందులో ${rupees(n)} కట్టాలి.`,
  },
  minimum: {
    after: (card) => `మీ ${te(card, 'కి')} కనీసం కట్టాల్సింది`, bill: (n, on) => `మొత్తం బిల్లు ${rupees(n)}, చివరి తేదీ ${on}. మొత్తం కడితే వడ్డీ పడదు.`,
    unknown: 'మినిమమ్ ఎంతో బ్యాంక్ మెసేజ్‌లో లేదు.', none: 'కట్టాల్సిన కార్డ్ బిల్లు ఏదీ లేదు.',
  },
  limit: { after: (card) => `మీ ${te(card, 'లో')} ఇంకా వాడొచ్చు`, said: (on) => `${dated(on)} బ్యాంక్ చెప్పింది.`, unknown: (card) => `మీ ${te(card, 'లో')} లిమిట్ ఎంత మిగిలిందో బ్యాంక్ ఇంకా చెప్పలేదు.`, line: (card, n) => `${card}: ${rupees(n)}` },
  since: { after: (card) => `చివరి బిల్లు తర్వాత మీ ${card} మీద`, none: (card) => `చివరి బిల్లు తర్వాత మీ ${te(card, 'తో')} ఏమీ కొనలేదు.` },
  afterBill: { after: 'కార్డ్ బిల్లు కట్టాక బ్యాంక్‌లో ఉంటుంది', bill: (n, on) => `బిల్లు ${rupees(n)}, చివరి తేదీ ${on}.` },
  afterCard: { after: 'కార్డ్ మొత్తం కట్టాక బ్యాంక్‌లో ఉంటుంది', bill: (n, on) => `${on} నాటికి ${rupees(n)} మాత్రమే కట్టాలి.`, card: 'కార్డ్ మొత్తం' },
};
