import { useEffect, useMemo } from 'react';
import { fillIn } from '../brain/forAI.ts';
import { inOrder, noteFor } from '../brain/tips.ts';
import type { Way } from '../brain/ways.ts';
import type { Ledger } from '../brain/now.ts';
import { coach } from '../services/coach.ts';
import { useAI } from '../state/ai.ts';
import { useStore } from '../state/store.ts';
import { useTipStore } from '../state/tips.ts';

/** Whether this copy of the app has an AI to ask. The sample month always has samples. */
export const useCanAsk = () => useStore((s) => s.demo) || coach.mode === 'live';

/**
 * The ways in the order AI would start with, and its tip for each by id. One visit sends one note at most, so an answer
 * given on the page doesn't change what is being read. Until AI answers, or without it, the page is the phone's own.
 */
export function useTips(l: Ledger, ways: Way[], now: Date) {
  const on = useAI((x) => x.on);
  const { last, ask } = useTipStore();
  const lang = l.profile.lang;
  const made = useMemo(() => (on ? noteFor(l, ways, now) : undefined), [on, lang]);
  useEffect(() => { if (made) void ask(made.sheet); }, [made, ask]);
  const tips = useMemo(() => (made && last?.note === JSON.stringify(made.sheet) ? fillIn(last.answer, made.key) : []), [made, last]);
  return { on, sample: !!last?.answer.sample, ways: useMemo(() => inOrder(ways, tips), [ways, tips]), tips: Object.fromEntries(tips.map((t) => [t.id, t.say])) as Record<string, string | undefined> };
}
