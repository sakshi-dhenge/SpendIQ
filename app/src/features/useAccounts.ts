import { useMemo } from 'react';
import { moneyNow, type Held } from '../core/moneyNow.ts';
import { useDid, world } from '../state/did.ts';
import { useRepeatChoices } from '../state/repeats.ts';

export function useAccounts(s: Held, now: Date) {
  const choices = useRepeatChoices((x) => x.choices);
  const did = useDid();
  const { payday } = useMemo(world, [s, did, choices, now.getTime()]);
  return useMemo(() => moneyNow({ ...s, payday }, now, choices), [payday, s.told, s.spends, s.categories, s.goal, s.otherGoals, s.profile, choices, now.getTime()]);
}
