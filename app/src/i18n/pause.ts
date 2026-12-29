import type { Lang } from '../core/types.ts';

type Copy = { title: string; note: string; /** Turned on, but the phone doesn't let us draw over other apps. */ blocked: string; show: { title: string; note: string } };

/** The switch for the pause. The pause itself speaks over other apps, so its words are in `moment/nudge.ts`. */
export const pauseCopy: Record<Lang, Copy> = {
  'en-IN': {
    title: 'Pause me when I’m over budget',
    note: 'Five seconds as a shop opens, once a day',
    blocked: 'Your phone is blocking this. Tap to allow.',
    show: { title: 'See the pause', note: 'Over a pretend food app' },
  },
  'hi-IN': {
    title: 'बजट पार हो तो मुझे रोकें',
    note: 'शॉपिंग ऐप खुलते ही पाँच सेकंड, दिन में एक बार',
    blocked: 'फ़ोन ने इसे रोक रखा है। इजाज़त देने के लिए टैप करें।',
    show: { title: 'देखें कि यह कैसे रोकता है', note: 'एक नकली फ़ूड ऐप पर' },
  },
  'mr-IN': {
    title: 'बजेट ओलांडलं की मला थांबवा',
    note: 'शॉपिंग ॲप उघडताच पाच सेकंद, दिवसातून एकदा',
    blocked: 'फोनने हे अडवलं आहे. परवानगी द्यायला टॅप करा.',
    show: { title: 'हे कसं थांबवतं ते पाहा', note: 'एका नकली फूड ॲपवर' },
  },
};
