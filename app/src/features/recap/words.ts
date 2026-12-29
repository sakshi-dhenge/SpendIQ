import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { recapOut } from '../../ai/outbound.ts';
import { readPicks } from '../../brain/recap/editor.ts';
import type { Picked } from '../../brain/recap/wire.ts';
import type { Recap } from '../../brain/recap/types.ts';
import { dayKey } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { coach } from '../../services/coach.ts';
import { useAI } from '../../state/ai.ts';
import { now } from '../../state/store.ts';
import { owner } from './person';

type Kept = { day: string; months: Record<string, { key: string; picks: Picked[] }> };
const useEdits = create<Kept>()(persist((): Kept => ({ day: '', months: {} }), {
  name: 'spendiq-recap-edits', storage: createJSONStorage(() => AsyncStorage),
}));

const slot = (r: Recap) => owner() + '/' + r.id;
const today = () => dayKey(now());
const askFor = (r: Recap, lang: Lang, look: string) =>
  look === 'paper' || look === 'story' || look === 'magazine' ? recapOut(r, lang, look) : undefined;

/** Count an attempt before waiting for the network. A failure, another look or another language cannot spend it again. */
export async function askEditor(r: Recap, lang: Lang, look: string) {
  if (!coach.recap || !useAI.getState().on) return;
  const month = slot(r), day = today();
  if (!useEdits.persist.hasHydrated()) await new Promise<void>(done => {
    const stop = useEdits.persist.onFinishHydration(() => { stop(); done(); });
  });
  if (month !== slot(r) || day !== today() || !useAI.getState().on) return;
  const was = useEdits.getState();
  const months = day === was.day ? was.months : {};
  if (months[month]) return;
  const ask = askFor(r, lang, look);
  if (!ask) return;
  const key = JSON.stringify(ask);
  const pending = { key, picks: [] };
  useEdits.setState({ day, months: { ...months, [month]: pending } });
  try {
    const reply = await coach.recap(ask, new AbortController().signal);
    const picks = readPicks(ask, reply);
    const current = useEdits.getState();
    if (picks.length && current.months[month] === pending && useAI.getState().on && slot(r) === month) {
      useEdits.setState({ months: { ...current.months, [month]: { key, picks } } });
    }
  } catch {
    // This month's local edition is already on the phone.
  }
}

/** When a payment changes the evidence, old words no longer apply. */
export function picksFor(r: Recap, lang: Lang, look: string): Picked[] | undefined {
  const state = useEdits.getState();
  const kept = state.months[slot(r)];
  if (useAI.getState().on && state.day === today() && kept?.picks.length && kept.key === JSON.stringify(askFor(r, lang, look))) return kept.picks;
}

export function usePicks(r: Recap, lang: Lang, look: string) {
  const on = useAI(s => s.on);
  return useEdits(() => on ? picksFor(r, lang, look) : undefined);
}
