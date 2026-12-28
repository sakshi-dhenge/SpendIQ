import { useMemo } from 'react';
import { create } from 'zustand';
import { dayKey } from '../core/money.ts';
import { monthsOf } from '../core/months.ts';
import { now, useNow, useStore } from '../state/store.ts';

/** The month on show, shared by Home and the Calendar, so going from one to the other never changes it. A page opened from them starts on it too. */
const useShown = create<{ back: number; on: string }>(() => ({ back: 0, on: '' }));
export const showMonth = (back: number) => useShown.setState({ back, on: dayKey(now()) });
/** How many months ago it is. A new day starts on this month again. */
export function useMonthShown() {
  const t = useNow();
  const { back, on } = useShown();
  return on === dayKey(t) ? back : 0;
}

/** Every month there is something to see of, newest first. */
export function useMonths(categoryId?: string) {
  const t = useNow();
  const spends = useStore((s) => s.spends);
  return useMemo(() => monthsOf(spends, t, categoryId ? (s) => s.categoryId === categoryId : undefined), [spends, dayKey(t), categoryId]);
}
