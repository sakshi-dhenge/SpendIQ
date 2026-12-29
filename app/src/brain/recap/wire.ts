import type { Lang } from '../../core/types.ts';

export type Style = 'paper' | 'story' | 'magazine';
export type Offer = { id: string; weight: number; title: string; focus: string; line: string };
export type RecapAsk = { lang: Lang; look: Style; facts: Offer[] };
export type Picked = { id: string; title?: string; line?: string };
