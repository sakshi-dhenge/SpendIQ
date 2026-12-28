import { useMemo } from 'react';
import { accountsNow, freeToSave } from '../core/accounts.ts';
import { goalState, hasGoal } from '../core/money.ts';
import { paceOf } from '../core/pace.ts';
import { running } from '../core/repeats.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useStore } from '../state/store.ts';

/** What is in the bank and on the card right now, and what is left after everything that already has a job. */
export function useAccounts(s: Pick<ReturnType<typeof useStore.getState>, 'told' | 'spends' | 'categories' | 'goal' | 'skips' | 'goalElsewhere'>, now: Date) {
  const choices = useRepeatChoices((x) => x.choices);
  return useMemo(() => {
    const accounts = accountsNow(s.told, s.spends, now);
    const saved = hasGoal(s.goal) ? goalState(s.goal, s.skips, now).saved : 0;
    const free = freeToSave(accounts, running(s.spends, now, choices), paceOf(s.categories, s.spends, now).left, s.goalElsewhere ? 0 : saved, now);
    return { accounts, free, saved };
  }, [s.told, s.spends, s.categories, s.goal, s.skips, s.goalElsewhere, choices, now.getTime()]);
}
