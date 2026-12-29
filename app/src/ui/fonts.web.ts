import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { AnekDevanagari_400Regular } from '@expo-google-fonts/anek-devanagari/400Regular';
import { AnekDevanagari_500Medium } from '@expo-google-fonts/anek-devanagari/500Medium';
import { AnekDevanagari_600SemiBold } from '@expo-google-fonts/anek-devanagari/600SemiBold';
import { useFonts } from 'expo-font';
import { useStore } from '../state/store.ts';

const LATIN = { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold };
const DEVANAGARI = { AnekDevanagari_400Regular, AnekDevanagari_500Medium, AnekDevanagari_600SemiBold };

/** On the web the Hindi letters are 500 KB to fetch. An English page doesn't wait for them, and the browser puts them in when they come. */
export function useAppFonts() {
  const english = useStore((s) => s.profile.lang === 'en-IN');
  const [latin, failed] = useFonts(LATIN);
  const [deva, missing] = useFonts(latin || !english ? DEVANAGARI : {});
  return (latin || !!failed) && (english || deva || !!missing);
}
