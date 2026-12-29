import { View } from 'react-native';
import { longDate, monthName, monthShort, rupees, shortDate } from '../core/format.ts';
import type { BudgetTone } from '../core/money.ts';
import { isShort, thanBefore, type MonthSum } from '../core/months.ts';
import type { Lang } from '../core/types.ts';
import { monthsCopy } from '../i18n/months.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { COLUMN, feedback, Round, T, Tap } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c, radius } from '../ui/tokens.ts';

/** With its year once the name alone could mean this year's. */
export const titleOf = ({ at, back }: MonthSum, lang: Lang) => (back < 12 ? monthName(at, lang) : `${monthName(at, lang)} ${at.getFullYear()}`);

/** The two arrows at the top right of every page that is about a month. Not there until a second month is. */
export function MonthArrows({ back, months, onTurn }: { back: number; months: MonthSum[]; onTurn: (back: number) => void }) {
  const { copy } = useCopy();
  if (months.length < 2) return null;
  const arrow = (by: 1 | -1, off: boolean) => <Round icon={by > 0 ? 'back' : 'next'} label={by > 0 ? copy.calendar.earlier : copy.calendar.later} disabled={off} onPress={() => { feedback('tick'); onTurn(back + by); }} fill={c.panel} />;
  return <View style={{ flexDirection: 'row', gap: 8 }}>{arrow(1, back >= months.length - 1)}{arrow(-1, !back)}</View>;
}

/** The first day of a month that is over and was only seen from its middle, so its total says little. */
const seenFrom = (m?: MonthSum) => (m?.back && m.from && m.from > 1 && !m.whole ? new Date(m.at.getFullYear(), m.at.getMonth(), m.from) : undefined);

/** What to say of a month beside its total: how it was against the one before, or that only a part of it was seen. */
export function monthNote(months: MonthSum[], back: number, lang: Lang) {
  const say = monthsCopy[lang];
  const m = months[back];
  const by = thanBefore(months, back);
  if (by !== undefined) return say.than(by, monthName(months[back + 1].at, lang));
  const from = seenFrom(m);
  return from && say.from(longDate(from, lang));
}

const COLUMNS = 6;
const HIGH = 72;

/** What each month took, side by side. A tap on one goes there. */
export function MonthBars({ months, back, tone, onPick }: { months: MonthSum[]; back: number; /** How this month's budget stands, where the bars are of one. */ tone?: BudgetTone; onPick: (back: number) => void }) {
  const { lang } = useCopy();
  const say = monthsCopy[lang];
  // The last six, or the six that end at the one on show.
  const start = Math.max(0, back - COLUMNS + 1);
  const shown = months.slice(start, start + COLUMNS).reverse();
  const most = Math.max(1, ...shown.map((m) => m.spent));
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-around', gap: 8 }}>
      {shown.map((m) => {
        const on = m.back === back;
        const from = seenFrom(m);
        const fill = isShort(m, tone) ? (tone === 'over' ? c.overBar : c.lowBar)[on ? 1 : 0] : on ? c.heat[4] : c.heat[1];
        const name = from ? say.since(shortDate(from, lang)) : monthShort(m.at, lang);
        return (
          <Tap
            key={m.back} onPress={() => { if (!on) { feedback('tick'); onPick(m.back); } }} accessibilityState={{ selected: on }}
            accessibilityLabel={[monthName(m.at, lang), rupees(m.spent), !m.back && say.soFar, from && name].filter(Boolean).join(', ')} style={{ flex: 1, maxWidth: 72, alignItems: 'center', gap: 4 }}>
            <View style={{ height: HIGH + 20, justifyContent: 'flex-end', alignItems: 'center', gap: 4, alignSelf: 'stretch' }}>
              <T size="tiny" w={on ? 's' : 'r'} color={on ? c.ink : c.sub} numberOfLines={1} style={COLUMN}>{say.short(m.spent)}</T>
              <View style={{ width: '100%', maxWidth: 40, height: Math.max(4, Math.round((HIGH * m.spent) / most)), borderRadius: radius.mark, ...(from ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: on ? c.heat[4] : c.heat[3] } : { backgroundColor: fill }) }} />
            </View>
            <T size="tiny" w={on ? 's' : 'm'} color={on ? c.ink : c.sub} numberOfLines={from ? 2 : 1} style={{ textAlign: 'center' }}>{name}</T>
          </Tap>
        );
      })}
    </View>
  );
}

/** How long the month before is news. */
const NEWS = 5;

/** In the first days of a month Home offers the one that just ended, because there is little to say about this one yet. */
export function LastMonth({ months, onOpen }: { months: MonthSum[]; onOpen: () => void }) {
  const { lang, copy } = useCopy();
  const last = months[1];
  return <Row first icon="tab_calendar" title={monthsCopy[lang].went(monthName(last.at, lang))} note={[copy.calendar.total(last.spent), monthNote(months, 1, lang)].filter(Boolean).join('. ')} onPress={onOpen} />;
}
export const lastIsNews = (months: MonthSum[], now: Date) => now.getDate() <= NEWS && !!months[1]?.from;
