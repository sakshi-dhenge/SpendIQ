import { useState } from 'react';
import { View } from 'react-native';
import { stepLine, type AskAnswer } from '../../core/ask.ts';
import { dayKey } from '../../core/money.ts';
import type { Plan } from '../../core/plan.ts';
import type { Lang } from '../../core/types.ts';
import { planCopy } from '../../i18n/plan.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useDid } from '../../state/did.ts';
import { now, useStore } from '../../state/store.ts';
import { Button, Panel, SavedBadge, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Whole } from './Figure.tsx';

/** Something they want to do: what it leaves of that budget, what has to change for it, and one tap that changes it all. */
export function PlanCard({ plan, still, lang }: { a: AskAnswer; plan: Plan; still: boolean; lang: Lang }) {
  // The plan is read against the budgets as they were when it was made, so doing it doesn't rewrite its own words.
  const [cats] = useState(() => useStore.getState().categories);
  const { doIt, undo } = useDid.getState();
  const say = planCopy[lang];
  const { want, left, steps } = plan;
  // Asked of the log, so a chat opened again never offers what is already done.
  const did = useDid((s) => s.log.findLast((d) => !d.undone && JSON.stringify(d.steps) === JSON.stringify(steps))?.id);
  const [moved] = useState(!!did);
  const own = cats.find((x) => x.id === want.categoryId);
  if (!own) return null;
  // Setting the money aside is the point of it, not one of the changes.
  const others = steps.filter((s) => s.do !== 'set_aside');
  const lent = moved ? 0 : steps.reduce((n, s) => n + (s.do === 'move' ? s.amount : 0), 0);
  // Money kept for today says it all in the bar and on the button. A later day is worth naming.
  const shown = others.length ? others : steps.filter((s) => did || s.do !== 'set_aside' || s.on !== dayKey(now()));
  const spent = Math.max(own.limit + lent, want.amount + left) - want.amount - left;
  return (
    <Wide style={{ gap: 12 }}>
      <Panel>
        <View style={{ paddingVertical: 12 }}>
          <Whole still={still} parts={[
            { text: say.bar.spent(spent), size: spent, is: 'gone' },
            { text: say.bar.takes(want.amount, want.item ? say.forItem(want.item) : categoryWords(lang, own).for), size: want.amount, is: 'low' },
            { text: say.bar.stays(left), size: left, is: 'left' },
          ]} />
        </View>
        {shown.map((s, i) => { const line = stepLine(s, cats, lang, !!did); return <Row key={i} icon={did ? <SavedBadge /> : undefined} title={line.title} note={line.note} />; })}
      </Panel>
      {did ? <Button kind="soft" label={say.undo} onPress={() => { undo(did); }} /> : <Button label={steps.length > 1 ? say.doIt : say.keepIt} onPress={() => { doIt(own.id, steps); }} />}
    </Wide>
  );
}
