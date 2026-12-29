import { View } from 'react-native';
import { longDate, rupees } from '../../core/format.ts';
import type { MonthPlan } from '../../core/plan.ts';
import type { Lang } from '../../core/types.ts';
import { pictureCopy } from '../../i18n/pictures.ts';
import { planCopy } from '../../i18n/plan.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useDid } from '../../state/did.ts';
import { useStore } from '../../state/store.ts';
import { Button, CategoryBadge, Chip, Panel, SavedBadge, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c } from '../../ui/tokens.ts';
import { Named, Worth } from './draw.tsx';
import { Bar } from './Figure.tsx';
import { budgetColour } from './figure.ts';
import { anywayText } from './lines.ts';

/** The month to come: what goes anyway, a limit for each budget, what stays, and one tap that starts it with the month. */
export function MonthCard({ month: m, still, lang }: { month: MonthPlan; still: boolean; lang: Lang }) {
  const categories = useStore((s) => s.categories);
  const { doIt, undo } = useDid.getState();
  const limits = Object.fromEntries(m.budgets.map((x) => [x.id, x.limit]));
  const did = useDid((s) => s.log.findLast((d) => !d.undone && d.steps.some((x) => x.do === 'budgets' && x.month === m.month && JSON.stringify(x.limits) === JSON.stringify(limits))));
  const say = planCopy[lang].month;
  const from = longDate(new Date(`${m.month}-01T00:00:00`), lang);
  const rows = m.budgets.flatMap((x) => { const k = categories.find((b) => b.id === x.id); return k ? [{ ...x, k }] : []; });
  const all = rows.reduce((n, x) => n + x.limit, 0);
  const right = (n: number) => <Worth>{rupees(n)}</Worth>;
  return (
    <Wide style={{ gap: 12 }}>
      <Panel>
        {m.stays === undefined ? null : (
          <View style={{ paddingVertical: 12 }}>
            <Bar still={still} title={m.stays < 0 ? pictureCopy[lang].overPay : pictureCopy[lang].stays(Math.round((100 * m.stays) / Math.max(1, m.anyway + all + m.stays)))}
              slabs={m.stays < 0 ? undefined : [{ size: m.anyway, colour: c.step }, ...rows.map(({ k, limit }) => ({ size: limit, colour: budgetColour(k.icon) ?? c.ink })), { size: m.stays, colour: c.saved }]}
              parts={m.stays < 0 ? [{ text: say.bar.pay(m.pay!), size: m.pay!, is: 'gone' }, { text: say.bar.missing(-m.stays), size: -m.stays, is: 'over' }]
              : [{ text: say.bar.anyway(m.anyway), size: m.anyway, is: 'kept' }, { text: say.bar.budgets(all), size: all, is: 'gone' }, { text: say.bar.stays(m.stays), size: m.stays, is: 'saved' }]} />
          </View>
        )}
        {m.stays === undefined || m.stays < 0 ? <Row compact first={m.stays === undefined} title={say.anyway} note={anywayText(m.anywayOf, lang)} right={right(m.anyway)} /> : null}
        {rows.map(({ k, limit, usual }) => <Row compact key={k.id} icon={<CategoryBadge icon={k.icon} />} title={<Named>{categoryWords(lang, k).name}</Named>} note={say.usual(usual)} right={right(limit)} />)}
      </Panel>
      {did ? <Panel><Row compact first icon={<SavedBadge />} title={say.set(from)} act={<Chip label={planCopy[lang].undo} onPress={() => void undo(did.id)} />} /></Panel>
        : <Button label={say.start(from)} onPress={() => void doIt('month', [{ do: 'budgets', month: m.month, limits, was: Object.fromEntries(rows.map(({ k }) => [k.id, k.limit])) }])} />}
    </Wide>
  );
}
