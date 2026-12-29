import { useEffect, useState } from 'react';
import type { Lang } from '../core/langs.ts';
import { useStore } from '../state/store.ts';
import { hasLetters, loadLetters } from './letters.ts';

/** Whether the letters of the saved language are here, or couldn't be fetched. One that is chosen later has them before the app changes over. */
export function useOwnLetters(): boolean {
  const lang = useStore((s) => s.profile.lang);
  const [tried, setTried] = useState<Lang>();
  useEffect(() => {
    if (hasLetters(lang)) return;
    let gone = false;
    void loadLetters(lang).catch(() => {}).finally(() => { if (!gone) setTried(lang); });
    return () => { gone = true; };
  }, [lang]);
  return hasLetters(lang) || tried === lang;
}
