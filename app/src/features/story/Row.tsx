import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { AppState, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { FROM_DAY, storyOf, type Story } from '../../brain/story.ts';
import { monthName } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import { storyCopy } from '../../i18n/story.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useDid, world } from '../../state/did.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Panel } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { useRepeatFacts } from '../useRepeatFacts.ts';
import { askStoryWords } from './words.ts';

/** The story of a month when it is worth offering: any month that is over, and this one from the 25th. */
export function useStoryOffer(back: number): Story | undefined {
  const now = useNow();
  const s = useStore();
  const did = useDid();
  const repeats = useRepeatFacts(now);
  const { lang } = useCopy();
  const due = back > 0 || now.getDate() >= FROM_DAY;
  return useMemo(() => (due ? storyOf({ ...world(), ...repeats }, now, back, lang) : undefined), [due, s, did, repeats, dayKey(now), back, lang]);
}

/** The bar of pages lies over the bottom of the window, and a row behind it isn't on show. */
const UNDER = 96;

/**
 * The row that opens a story. Home is often taller than the screen, so Savvy's wording is asked for only once the whole row
 * has really been on show for a moment, and then it is there by the time they tap.
 */
export function StoryRow({ story, scroll, first = true }: { story: Story; /** How far the page under it has moved. */ scroll?: SharedValue<number>; first?: boolean }) {
  const { lang } = useCopy();
  const say = storyCopy[lang];
  const box = useRef<ViewInstance>(null);
  const focused = useIsFocused();
  const { height } = useWindowDimensions();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const check = () => {
    clearTimeout(timer.current);
    if (!focused) return;
    timer.current = setTimeout(() => box.current?.measureInWindow((_x, y, _w, h) => {
      if (h > 0 && y >= 0 && y + h <= height - UNDER && AppState.currentState === 'active') void askStoryWords(story, lang);
    }), 900);
  };
  useAnimatedReaction(() => (focused ? Math.round((scroll?.value ?? 0) / 48) : 0), () => scheduleOnRN(check), [scroll, focused, story, lang, height]);
  useEffect(() => { check(); return () => clearTimeout(timer.current); }, [story, lang, height, focused]);
  return (
    <View ref={box} onLayout={check} collapsable={false}>
      <Row first={first} icon="sound" title={say.row(monthName(story.at, lang), !story.back)} note={say.rowNote} onPress={() => router.push({ pathname: '/story', params: { back: story.back } })} />
    </View>
  );
}

/** At the top of a month that is over. */
export function PastStory({ back }: { back: number }) {
  const story = useStoryOffer(back);
  return story ? <Panel><StoryRow story={story} /></Panel> : null;
}
