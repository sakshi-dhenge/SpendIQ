import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { NotoSansDevanagari_400Regular, NotoSansDevanagari_500Medium, NotoSansDevanagari_600SemiBold } from '@expo-google-fonts/noto-sans-devanagari';
import { useFonts } from 'expo-font';

/** Both roots (the app and the card over other apps) need these before they draw text. */
export const useAppFonts = () =>
  useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, NotoSansDevanagari_400Regular, NotoSansDevanagari_500Medium, NotoSansDevanagari_600SemiBold })[0];
