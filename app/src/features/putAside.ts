import { stepLine } from '../core/ask.ts';
import type { Step } from '../core/plan.ts';
import type { Lang } from '../core/types.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { useStore } from '../state/store.ts';
import { feedback } from '../ui/kit.tsx';
import { act } from './act.ts';

/** Puts an amount in the picked goal's wallet and says so, with Undo. `payday` is the one it is the answer to, `plan` the days that a tip showed. */
export function putAside(n: number, lang: Lang, { payday, plan }: { payday?: string; plan?: number } = {}) {
  const { goal, categories, setGoal } = useStore.getState();
  feedback('confirm');
  const step: Step = { do: 'add', id: payday ?? `free-${Date.now().toString(36)}`, by: payday ? 'pay' : 'free', amount: n, goal: goal.name };
  const put = act({ kind: 'do', about: 'goal', steps: [step] });
  const day = plan ? andBack(useStore, () => setGoal({ planDays: plan })) : undefined;
  justDid(stepLine(step, categories, lang, true).title, () => { day?.(); put?.(); });
}
