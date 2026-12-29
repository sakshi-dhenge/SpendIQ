import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Kept sentences for a month's story; split out so `state/people.ts` can clear it without importing AI/story modules. */
export type StoryWordsState = {
  day: string;
  asked: Record<string, 'got' | 'failed'>;
  lines: Record<string, string[]>;
};

export const useStoryWords = create<StoryWordsState>()(
  persist((): StoryWordsState => ({ day: '', asked: {}, lines: {} }), {
    name: 'spendiq-story',
    version: 2,
    storage: createJSONStorage(() => AsyncStorage),
  }),
);
