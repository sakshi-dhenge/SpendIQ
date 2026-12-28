import { useMemo } from 'react';
import { moneyNow, type Held } from '../core/moneyNow.ts';
import { useRepeatChoices } from '../state/repeats.ts';

export function useAccounts(s: Held, now: Date) {
  const choices = useRepeatChoices((x) => x.choices);
  return useMemo(() => moneyNow(s, now, choices), [s.told, s.spends, s.categories, s.goal, s.skips, s.goalElsewhere, choices, now.getTime()]);
}
