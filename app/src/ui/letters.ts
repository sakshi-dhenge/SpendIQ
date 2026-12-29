import { isLoaded, loadAsync } from 'expo-font';
import { isLater, type Lang, type Later } from '../core/langs.ts';
import { LETTERS } from './alphabets.ts';

export { LETTERS, lettersFor, type Letters } from './alphabets.ts';

/** Three files for each language. Naming a file fetches nothing: that happens in `loadLetters`. */
const FILES: Record<Later, () => [r: number, m: number, s: number]> = {
  'bn-IN': () => [require('@expo-google-fonts/anek-bangla/400Regular/AnekBangla_400Regular.ttf'), require('@expo-google-fonts/anek-bangla/500Medium/AnekBangla_500Medium.ttf'), require('@expo-google-fonts/anek-bangla/600SemiBold/AnekBangla_600SemiBold.ttf')],
  'ta-IN': () => [require('@expo-google-fonts/anek-tamil/400Regular/AnekTamil_400Regular.ttf'), require('@expo-google-fonts/anek-tamil/500Medium/AnekTamil_500Medium.ttf'), require('@expo-google-fonts/anek-tamil/600SemiBold/AnekTamil_600SemiBold.ttf')],
  'te-IN': () => [require('@expo-google-fonts/anek-telugu/400Regular/AnekTelugu_400Regular.ttf'), require('@expo-google-fonts/anek-telugu/500Medium/AnekTelugu_500Medium.ttf'), require('@expo-google-fonts/anek-telugu/600SemiBold/AnekTelugu_600SemiBold.ttf')],
  'kn-IN': () => [require('@expo-google-fonts/anek-kannada/400Regular/AnekKannada_400Regular.ttf'), require('@expo-google-fonts/anek-kannada/500Medium/AnekKannada_500Medium.ttf'), require('@expo-google-fonts/anek-kannada/600SemiBold/AnekKannada_600SemiBold.ttf')],
  'ml-IN': () => [require('@expo-google-fonts/anek-malayalam/400Regular/AnekMalayalam_400Regular.ttf'), require('@expo-google-fonts/anek-malayalam/500Medium/AnekMalayalam_500Medium.ttf'), require('@expo-google-fonts/anek-malayalam/600SemiBold/AnekMalayalam_600SemiBold.ttf')],
  'gu-IN': () => [require('@expo-google-fonts/anek-gujarati/400Regular/AnekGujarati_400Regular.ttf'), require('@expo-google-fonts/anek-gujarati/500Medium/AnekGujarati_500Medium.ttf'), require('@expo-google-fonts/anek-gujarati/600SemiBold/AnekGujarati_600SemiBold.ttf')],
  'pa-IN': () => [require('@expo-google-fonts/anek-gurmukhi/400Regular/AnekGurmukhi_400Regular.ttf'), require('@expo-google-fonts/anek-gurmukhi/500Medium/AnekGurmukhi_500Medium.ttf'), require('@expo-google-fonts/anek-gurmukhi/600SemiBold/AnekGurmukhi_600SemiBold.ttf')],
  'od-IN': () => [require('@expo-google-fonts/anek-odia/400Regular/AnekOdia_400Regular.ttf'), require('@expo-google-fonts/anek-odia/500Medium/AnekOdia_500Medium.ttf'), require('@expo-google-fonts/anek-odia/600SemiBold/AnekOdia_600SemiBold.ttf')],
};
export const hasLetters = (lang: Lang) => !isLater(lang) || isLoaded(LETTERS[lang].r);
/** Fetched when the language is chosen, or before the first drawing when it is the saved one. Without them the phone's own letters are used. */
export async function loadLetters(lang: Lang): Promise<void> {
  if (!isLater(lang) || hasLetters(lang)) return;
  const [r, m, s] = FILES[lang]();
  const names = LETTERS[lang];
  const web = (src: number) => (typeof src === 'string' ? (src as string).replaceAll('@', '%40') : src);
  await loadAsync({ [names.r]: web(r), [names.m]: web(m), [names.s]: web(s) });
}
