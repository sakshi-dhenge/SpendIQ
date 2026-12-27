import type { AskRoute } from '../core/ask.ts';
import { isShopping } from '../core/shopJob.ts';
import { asksToAfford, routeQuestion } from './parse.ts';
import type { CategoryHint } from './types.ts';

/** What a question is about, worked out without a model. Used by the mock and when there is no connection. */
export const routeOffline = (text: string, cats: CategoryHint[]): AskRoute => (!asksToAfford(text) && isShopping(text) ? { kind: 'shop' } : routeQuestion(text, cats));
