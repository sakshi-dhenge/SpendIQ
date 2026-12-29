import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { langOf, type Lang } from '../core/langs.ts';
import { hasWords, loadWords } from '../i18n/load.ts';
import { loadLetters } from '../ui/letters.ts';
import { useStore } from './store.ts';

/** The language being fetched, which is already marked in the list, and the last one that couldn't be. */
export const useChoosing = create<{ to?: Lang; failed?: Lang }>(() => ({}));

/** Letters are nice to have, and words aren't. */
const LETTERS_MS = 4000;
let asked = 0;
/** The app changes over only once the words are there. A later tap wins. */
export async function chooseLanguage(lang: Lang): Promise<boolean> {
  const mine = ++asked;
  useChoosing.setState({ to: lang, failed: undefined });
  const [ok] = await Promise.all([loadWords(lang), Promise.race([loadLetters(lang).catch(() => {}), new Promise((r) => setTimeout(r, LETTERS_MS))])]);
  if (mine !== asked) return false;
  useChoosing.setState({ to: undefined, failed: ok ? undefined : lang });
  if (ok) useStore.getState().setProfile({ lang });
  return ok;
}

/** Counts up when the saved language's words came after the first drawing, so that everything is drawn again in it. */
export function useLateWords(): number {
  const lang = useStore((s) => s.profile.lang);
  const [late, setLate] = useState(0);
  useEffect(() => {
    if (hasWords(lang)) return;
    let gone = false;
    void loadWords(lang).then((ok) => { if (ok && !gone) setLate((n) => n + 1); });
    return () => { gone = true; };
  }, [lang]);
  return late;
}

/** What their phone or browser is set to, when it is one of ours. */
export function phoneLanguage(): Lang | undefined {
  const own = typeof navigator !== 'undefined' && navigator.language ? navigator.language : Intl.DateTimeFormat().resolvedOptions().locale;
  return own ? langOf(own) : undefined;
}
