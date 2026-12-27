import type { Tell } from '../../core/about.ts';
import { firstBudgets, goalThisMonth } from '../../core/budgets.ts';
import type { Spend } from '../../core/types.ts';
import { startCopy } from '../../i18n/start.ts';
import { useAbout } from '../../state/about.ts';
import { useStore } from '../../state/store.ts';
import type { Told } from './view.ts';

export type FirstRunAnswers = Told & {
  /** Payments seen in the first look, for the first budgets. The normal import adds them. */
  spends: Spend[];
  /** Ids of things we noticed and they said are wrong. */
  wrong: string[];
  readMessages: boolean;
};

/** Until they choose a goal, the goal screens need some amount to save towards. It is never kept as something they said. */
const NO_GOAL = { target: 9000, planDays: 90 };

/** Ends the first run. Everything is written at once, so leaving halfway keeps nothing and the sample month stays whole. */
export function saveFirstRun({ chose, said, spends, wrong, readMessages }: FirstRunAnswers) {
  const now = new Date();
  const s = useStore.getState();
  const told: Tell[] = [...said, ...chose];
  const goal = told.find((t) => t.key === 'goal');
  const bills = told.reduce((n, t) => n + (t.key === 'bill' ? t.value.amount : 0), 0);
  const pay = told.find((t) => t.key === 'pay');
  // The sample person's salary, rent and goal go first, or they would pass for this person's own.
  s.setProfile({ monthlyPay: 0, rent: undefined });
  s.setGoal({ name: startCopy[s.profile.lang].savings, ...NO_GOAL, picture: undefined });
  for (const k of firstBudgets(s.categories, spends, { pay: pay?.key === 'pay' ? pay.value : undefined, bills, goal: goalThisMonth(goal?.key === 'goal' ? goal.value : undefined, now) }, now)) s.saveCategory(k);
  s.finishSetup(false);
  const about = useAbout.getState();
  about.tell(said, 'said');
  about.tell(chose, 'chose');
  wrong.forEach(about.remove);
  if (readMessages) s.setReadMessages(true);
}
