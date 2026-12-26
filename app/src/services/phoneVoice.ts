import * as Speech from 'expo-speech';
import type { Lang } from '../core/types.ts';

/** The voice built into the phone. It needs no connection. */
export const phoneVoice = {
  speak: (text: string, lang: Lang) =>
    new Promise<void>((resolve) => {
      void Speech.stop();
      Speech.speak(text, { language: lang, rate: 1, onDone: () => resolve(), onStopped: () => resolve(), onError: () => resolve() });
    }),
  hush: () => void Speech.stop(),
};
