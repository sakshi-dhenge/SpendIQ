import { useMemo } from 'react';
import { canAdd, goalsNow, goalState } from '../core/goal.ts';
import { moneyNow } from '../core/moneyNow.ts';
import { useDid, world } from '../state/did.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useStore } from '../state/store.ts';

const NOBODY_TOLD: never[] = [];
/** The picked goal, all of them, what can go in its wallet, and the bank behind it, from the same facts everything else decides from. */
export function useGoal(now: Date) {
  const s = useStore();
  const did = useDid();
  const choices = useRepeatChoices((x) => x.choices);
  return useMemo(() => {
    const l = world();
    return { l, g: goalState(l, now), goals: goalsNow(l, now), can: canAdd(l, now), money: moneyNow({ ...l, told: l.told ?? NOBODY_TOLD }, now, l.choices) };
  }, [s, did, choices, now.getTime()]);
}
