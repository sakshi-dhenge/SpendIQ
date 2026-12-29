/** One page the phone can draw, as the editor sees it: always in English, without a shop's name. */
export type Offer = { id: string; weight: number; title: string; focus: string; line: string };
export type RecapAsk = { facts: Offer[] };
