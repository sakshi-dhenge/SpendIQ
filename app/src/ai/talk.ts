import type { Lang } from '../core/types.ts';
import { coach } from '../services/coach.ts';
import type { PickedFile } from '../services/types.ts';

/** Writes a recording down, and gives nothing when nobody could be heard. `agent/run.ts` answers what was said. */
export const hear = (clip: PickedFile, lang: Lang): Promise<string> => coach.hear(clip, lang);
