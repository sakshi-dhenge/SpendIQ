import { useStore } from '../state/store.ts';
import { screenCopy } from './screens.ts';

/** The chosen language and the screens' text in it. */
export function useCopy() {
  const lang = useStore((s) => s.profile.lang);
  return { lang, copy: screenCopy[lang] };
}
