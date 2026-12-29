import type { Lang } from '../core/types.ts';
import type { Live, Said } from './useLive.ts';
import { useListen } from './useListen.ts';

/** A browser gives us no sound while it records, so the words come at the end. */
export const useLive = (onEnd: (o: Said) => void, _lang: Lang): Live => ({ ...useListen(onEnd), words: '' });
