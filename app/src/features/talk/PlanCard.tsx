import { useState } from 'react';
import { View } from 'react-native';
import { stepLine } from '../../core/ask.ts';
import { dayKey, toneOf } from '../../core/money.ts';
import type { Plan } from '../../core/plan.ts';
import type { Category, Lang } from '../../core/types.ts';
import { itemWords } from '../../i18n/items.ts';
import { pictureCopy } from '../../i18n/pictures.ts';
import { planCopy } from '../../i18n/plan.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useDid } from '../../state/did.ts';
import { now, useStore } from '../../state/store.ts';
import { Button, CategoryBadge, Panel, SavedBadge, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { BankLevel } from '../../ui/BankLevel.tsx';
import { c } from '../../ui/tokens.ts';
import { Named } from './draw.tsx';
import { budgetColour, planOf, type PlanDrawn } from './figure.ts';

const capital = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** As tall as two amounts beside it need. */
const HIGH = 108;
/** What this takes and what is left after it, as the level of Goals. What no budget can cover stands in red in place of what is left. */
function After({ drawn: d, own, item, lang }: { drawn: PlanDrawn; own: Category; item: string; lang: Lang }) {
  const say = pictureCopy[lang].plan;
  /** Little left is amber here too, as on Home and on the budget's own page. */
  const low = toneOf(d.stays, own.limit) === 'low';
  return (
    <View style={{ paddingVertical: 8 }}>
      <BankLevel tall={HIGH} parts={[
        { id: 'takes', name: item, amount: d.wants, size: d.wants - Math.min(d.short, d.wants), colour: budgetColour(own.icon) ?? c.sub, quiet: true, big: 'body' },
        d.short ? { id: 'short', name: say.over, amount: d.short, colour: c.over, ink: c.over, big: 'h1' } : { id: 'stays', name: say.after, amount: d.stays, colour: low ? c.fast : c.plan, big: 'h1', ...(low && { ink: c.low }) },
      ]} />
    </View>
  );
}

/** Something they want to do: what it leaves of that budget, what has to change for it, and one tap that changes it all. */
export function PlanCard({ plan, lang }: { plan: Plan; lang: Lang }) {
  // The plan is read against the budgets as they were when it was made, so doing it doesn't rewrite its own words.
  const [cats] = useState(() => useStore.getState().categories);
  const { doIt, undo } = useDid.getState();
  const say = planCopy[lang];
  const { want, steps } = plan;
  // Asked of the log, so a chat opened again never offers what is already done.
  const did = useDid((s) => s.log.findLast((d) => !d.undone && JSON.stringify(d.steps) === JSON.stringify(steps))?.id);
  const [moved] = useState(!!did);
  const own = cats.find((x) => x.id === want.categoryId);
  if (!own) return null;
  const drawn = planOf(plan, own.limit, moved);
  if (!drawn) return null;
  // Setting the money aside is the point of it, not one of the changes.
  const others = steps.filter((s) => s.do !== 'set_aside');
  // Money kept for today says it all in the bar and on the button. A later day is worth naming.
  const shown = others.length ? others : steps.filter((s) => did || s.do !== 'set_aside' || s.on !== dayKey(now()));
  return (
    <Wide style={{ gap: 12 }}>
      <Panel>
        <After drawn={drawn} own={own} item={want.item ? capital(itemWords(lang, want.item)) : categoryWords(lang, own).name} lang={lang} />
        {shown.map((s, i) => {
          const line = stepLine(s, cats, lang, !!did);
          const from = s.do === 'move' && cats.find((k) => k.id === s.from);
          return <Row compact key={i} icon={did ? <SavedBadge /> : from ? <CategoryBadge icon={from.icon} /> : undefined} title={<Named>{line.title}</Named>} note={line.note} />;
        })}
      </Panel>
      {!steps.length ? null : did ? <Button kind="soft" label={say.undo} onPress={() => { undo(did); }} /> : <Button label={steps.length > 1 ? say.doIt : say.keepIt} onPress={() => { doIt(own.id, steps); }} />}
    </Wide>
  );
}
