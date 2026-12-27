import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { leavingTomorrow } from '../brain/now.ts';
import { dayKey } from '../core/money.ts';
import { lastUsed } from '../guard/usage';
import { useRepeatChoices } from '../state/repeats.ts';
import { useStore } from '../state/store.ts';

type Opened = Record<string, Date>;
/** Invented, like everything else in the sample month. */
const SAMPLE_OPENED: Opened = { videostreaming: new Date(2026, 10, 21) };
const NOTHING: Opened = {};

/** What Home needs beyond the ledger: what the person decided, and when they last opened what renews tomorrow. */
export function useRepeatFacts(now: Date) {
  const demo = useStore((s) => s.demo);
  const spends = useStore((s) => s.spends);
  const choices = useRepeatChoices((s) => s.choices);
  const [opened, setOpened] = useState(NOTHING);
  const today = dayKey(now);
  useEffect(() => {
    if (demo) return;
    let gone = false;
    const read = async () => {
      const apps = leavingTomorrow({ spends }, now).flatMap((u) => (u.service?.pkg ? [{ key: u.key, pkg: u.service.pkg }] : []));
      const found = await Promise.all(apps.map(async (a) => [a.key, await lastUsed(a.pkg)] as const));
      if (!gone) setOpened(Object.fromEntries(found.filter((x): x is readonly [string, Date] => !!x[1])));
    };
    const start = () => void read().catch((e: unknown) => console.warn('Could not read when apps were last opened', e));
    start();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && start());
    return () => { gone = true; sub.remove(); };
  }, [demo, spends, today]);
  return useMemo(() => ({ choices, opened: demo ? SAMPLE_OPENED : opened }), [choices, demo, opened]);
}
