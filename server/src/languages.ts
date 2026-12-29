import { z } from 'zod';
import { LANGS } from '../../app/src/core/langs.ts';
import type { Lang } from './provider.ts';

/** Every check of `lang` on this server is this one, and the list itself is the app's. */
export const lang = z.enum(LANGS as readonly [Lang, ...Lang[]]);
export const wrongLang = `lang must be one of ${LANGS.join(', ')}.`;
