import { View } from 'react-native';
import { longDate, rupees } from '../../core/format.ts';
import type { MonthPlan } from '../../core/plan.ts';
import type { Lang } from '../../core/types.ts';
import { planCopy } from '../../i18n/plan.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useDid } from '../../state/did.ts';
import { useStore } from '../../state/store.ts';
import { Button, CategoryBadge, Chip, COLUMN, Panel, SavedBadge, T, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Whole } from './Figure.tsx';
import { anywayText } from './lines.ts';

/** The month to come: what goes anyway, a limit for each budget, what stays, and one tap that starts it with the month. */
export function MonthCard({ month: m, still, lang }: { month: MonthPlan; still: boolean; lang: Lang }) {
  const categories = useStore((s) => s.categories);
  const { doIt, undo } = useDid.getState();
  const limits = Object.fromEntries(m.budgets.map((x) => [x.id, x.limit]));
  const did = useDid((s) => s.log.findLast((d) => !d.undone && d.steps.some((x) => x.do === 'budgets' && x.month === m.month && JSON.stringify(x.limits) === JSON.stringify(limits))));
  const say = planCopy[lang].month;
  const from = longDate(new Date(`${m.month}-01T00:00:00`), lang);
  const rows = m.budgets.flatMap((x) => { const c = categories.find((k) => k.id === x.id); return c ? [{ ...x, c }] : []; });
  const all = rows.reduce((n, x) => n + x.limit, 0);
  const right = (n: number) => <T w="s" style={COLUMN}>{rupees(n)}</T>;
  return (
    <Wide style={{ gap: 12 }}>
      <Panel>
        {m.stays === undefined ? null : (
          <View style={{ paddingVertical: 12 }}>
            <Whole still={still} parts={m.stays < 0
              ? [{ text: say.bar.pay(m.pay!), size: m.pay!, is: 'gone' }, { text: say.bar.missing(-m.stays), size: -m.stays, is: 'over' }]
              : [{ text: say.bar.anyway(m.anyway), size: m.anyway, is: 'kept' }, { text: say.bar.budgets(all), size: all, is: 'gone' }, { text: say.bar.stays(m.stays), size: m.stays, is: 'saved' }]} />
          </View>
        )}
        {m.stays === undefined || m.stays < 0 ? <Row first={m.stays === undefined} title={say.anyway} note={anywayText(m.anywayOf, lang)} right={right(m.anyway)} /> : null}
        {rows.map(({ c, limit, usual }) => <Row key={c.id} icon={<CategoryBadge icon={c.icon} />} title={categoryWords(lang, c).name} note={say.usual(usual)} right={right(limit)} />)}
      </Panel>
      {did ? <Panel><Row first icon={<SavedBadge />} title={say.set(from)} act={<Chip label={planCopy[lang].undo} onPress={() => void undo(did.id)} />} /></Panel>
        : <Button label={say.start(from)} onPress={() => void doIt('month', [{ do: 'budgets', month: m.month, limits, was: Object.fromEntries(rows.map(({ c }) => [c.id, c.limit])) }])} />}
    </Wide>
  );
}
