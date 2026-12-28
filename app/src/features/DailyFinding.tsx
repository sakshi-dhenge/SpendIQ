import { useIsFocused } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { AppState, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { dayKey } from '../core/money.ts';
import { coach } from '../services/coach.ts';
import { useAI } from '../state/ai.ts';
import { useDid, world } from '../state/did.ts';
import { reactToFound, searchToday, useFound } from '../state/found.ts';
import { useMail } from '../state/mail.ts';
import { usePlaces } from '../state/places.ts';
import { useStore } from '../state/store.ts';

/** Give the inbox and the payment sorter time to finish before using today's one search. */
export function useDailyFinding(now: Date) {
  const on = useAI(s => s.on);
  const { demo, ready, spends } = useStore();
  const choice = useFound(s => s[demo ? 'sample' : 'mine'].choice);
  const reading = useMail(s => s.busy);
  const sorting = usePlaces(s => s.busy);
  const day = dayKey(now);
  useEffect(() => {
    if (!ready || !on || reading || sorting || !coach.notice) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (useDid.persist.hasHydrated() && AppState.currentState !== 'background') void searchToday(world, coach.notice);
      }, 1500);
    };
    const stop = [useDid, useFound, useAI, useStore].map(s => s.persist.onFinishHydration(schedule));
    const wake = AppState.addEventListener('change', state => { if (state === 'active') schedule(); });
    schedule();
    return () => { clearTimeout(timer); stop.forEach(f => f()); wake.remove(); };
  }, [on, ready, demo, spends, reading, sorting, day]);
  return on ? choice : undefined;
}

/** Home is often taller than the screen. Mounting a row below the fold isn't an impression. */
export function VisibleFinding({ id, scroll, children }: { id: string; scroll: SharedValue<number>; children: ReactNode }) {
  const box = useRef<ViewInstance>(null);
  const focused = useIsFocused();
  const { height } = useWindowDimensions();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const demo = useStore(s => s.demo);
  const seen = useFound(s => s[demo ? 'sample' : 'mine'].choice?.seen);
  const check = () => {
    clearTimeout(timer.current);
    if (seen || !focused) return;
    timer.current = setTimeout(() => box.current?.measureInWindow((_x, y, _w, h) => {
      if (h > 0 && y >= 0 && y + h <= height && AppState.currentState === 'active') reactToFound(id, 'seen');
    }), 900);
  };
  useAnimatedReaction(() => !focused || seen ? 0 : Math.round(scroll.value / 48), () => scheduleOnRN(check), [scroll, focused, seen, id, height]);
  useEffect(() => { check(); return () => clearTimeout(timer.current); }, [id, height, focused, seen]);
  return <View ref={box} onLayout={check} collapsable={false}>{children}</View>;
}
