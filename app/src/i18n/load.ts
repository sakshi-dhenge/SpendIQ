import { isLater, type Lang, type Later } from '../core/langs.ts';
import { retryChunk } from '../core/retry.ts';
import { speak } from './every.ts';

/** One bundle for each language, so the web page grows only for whoever chooses it. */
const FOLDERS: Record<Later, () => Promise<Record<string, unknown>>> = {
  'bn-IN': () => import('./bn/index.ts'), 'ta-IN': () => import('./ta/index.ts'), 'te-IN': () => import('./te/index.ts'), 'kn-IN': () => import('./kn/index.ts'),
  'ml-IN': () => import('./ml/index.ts'), 'gu-IN': () => import('./gu/index.ts'), 'pa-IN': () => import('./pa/index.ts'), 'od-IN': () => import('./od/index.ts'),
};
const here = new Set<Lang>();
const loading = new Map<Later, Promise<boolean>>();
export const hasWords = (lang: Lang) => !isLater(lang) || here.has(lang);

/** Puts a language's words into every table. False when they couldn't be fetched, and then the app goes on in English. */
export async function loadWords(lang: Lang): Promise<boolean> {
  if (!isLater(lang) || here.has(lang)) return true;
  const active = loading.get(lang);
  if (active) return active;
  const work = retryChunk(FOLDERS[lang])
    .then((words) => { speak(lang, words); here.add(lang); return true; })
    .catch(() => false)
    .finally(() => { loading.delete(lang); });
  loading.set(lang, work);
  return work;
}
