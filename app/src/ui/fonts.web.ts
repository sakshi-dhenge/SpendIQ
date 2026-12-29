import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { AnekDevanagari_400Regular } from '@expo-google-fonts/anek-devanagari/400Regular';
import { AnekDevanagari_500Medium } from '@expo-google-fonts/anek-devanagari/500Medium';
import { AnekDevanagari_600SemiBold } from '@expo-google-fonts/anek-devanagari/600SemiBold';
import { useFonts } from 'expo-font';
import { useStore } from '../state/store.ts';
import { useOwnLetters } from './ownLetters.ts';

// Cloudflare Assets redirects `@` to `%40`; matching the preloaded URL avoids a 307 round trip and double fetch.
const web = (src: unknown) => (typeof src === 'string' ? src.replaceAll('/@', '/%40') : src) as number;
const LATIN = { Figtree_400Regular: web(Figtree_400Regular), Figtree_500Medium: web(Figtree_500Medium), Figtree_600SemiBold: web(Figtree_600SemiBold) };
const DEVANAGARI = { AnekDevanagari_400Regular: web(AnekDevanagari_400Regular), AnekDevanagari_500Medium: web(AnekDevanagari_500Medium), AnekDevanagari_600SemiBold: web(AnekDevanagari_600SemiBold) };

/** On the web the Hindi letters are 500 KB to fetch. Only a page in Hindi or Marathi waits for them, and on the others the browser puts them in when they come. */
export function useAppFonts() {
  const hindi = useStore((s) => s.profile.lang === 'hi-IN' || s.profile.lang === 'mr-IN');
  const own = useOwnLetters();
  const [latin, failed] = useFonts(LATIN);
  const [deva, missing] = useFonts(latin || hindi ? DEVANAGARI : {});
  return (latin || !!failed) && own && (!hindi || deva || !!missing);
}
