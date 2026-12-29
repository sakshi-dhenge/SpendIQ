import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { AppState, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { useAI } from '../../state/ai.ts';
import { useRecapLooks } from '../../state/recap.ts';
import { drawable } from './look.ts';
import { LOOKS } from './looks.ts';
import { askEditor } from './words.ts';
import { isDue, recapOf, type Recap } from '../../brain/recap/index.ts';
import { monthName } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import { recapCopy } from '../../i18n/recap.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useDid, world } from '../../state/did.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Panel } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { useRepeatFacts } from '../useRepeatFacts.ts';

/** The recap of a month when it is worth offering: any month that is over, and this one from the 25th. */
export function useRecapOffer(back: number): Recap | undefined {
  const now = useNow();
  const s = useStore();
  const did = useDid();
  const repeats = useRepeatFacts(now);
  return useMemo(() => (isDue(now, back) ? recapOf({ ...world(), ...repeats }, now, back) : undefined), [s, did, repeats, dayKey(now), back]);
}

export function RecapRow({ recap }: { recap: Recap }) {
  const { lang } = useCopy();
  const say = recapCopy[lang];
  const box = useRef<ViewInstance>(null);
  const focused = useIsFocused();
  const on = useAI(s => s.on);
  const { height, width } = useWindowDimensions();
  useEffect(() => {
    if (!on || !focused) return;
    // The row can start below the fold. Stop measuring once the whole row clears the tab bar.
    let active = true;
    const timer = setInterval(() => {
      if (AppState.currentState !== 'active' || !useRecapLooks.persist.hasHydrated()) return;
      box.current?.measureInWindow((x, y, w, h) => {
        if (!active || w <= 0 || h <= 0 || x < 0 || x + w > width + 1 || y < 0 || y + h > height - 96) return;
        clearInterval(timer);
        const look = useRecapLooks.getState().draw(recap.id, drawable(LOOKS));
        void askEditor(recap, lang, look);
      });
    }, 900);
    return () => { active = false; clearInterval(timer); };
  }, [on, focused, recap, lang, height, width]);
  return <View ref={box} collapsable={false}><Row first icon="calendar" title={say.row(monthName(recap.at, lang), recap.soFar)} note={say.rowNote} onPress={() => router.push({ pathname: '/recap', params: { back: recap.back } })} /></View>;
}

/** At the top of a month that is over. */
export function PastRecap({ back }: { back: number }) {
  const recap = useRecapOffer(back);
  return recap ? <Panel><RecapRow recap={recap} /></Panel> : null;
}
