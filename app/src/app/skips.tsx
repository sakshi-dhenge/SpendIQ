import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { asOf } from '../core/days.ts';
import { longDate, monthName, weekdayName } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import { seedNudges } from '../core/seed.ts';
import { nudgesIn, skipsIn, sumOf } from '../core/skips.ts';
import { useMonths } from '../features/month.ts';
import { MonthArrows } from '../features/Months.tsx';
import { SkipRow } from '../features/SpendRow.tsx';
import { skipsCopy, withTail } from '../i18n/skips.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { useVisits } from '../state/visits.ts';
import { Card, OnPage, Panel, T } from '../ui/kit.tsx';
import { Parts } from '../ui/Parts.tsx';
import { Screen } from '../ui/Screen.tsx';
import { c } from '../ui/tokens.ts';
import { Total } from '../ui/Total.tsx';
import { Listed } from '../ui/Unfold.tsx';

/** What a month of walking away comes to, how often a nudge had to do with it, and each skip to correct. */
export default function SkipsPage() {
  const { back: ago } = useLocalSearchParams<{ back?: string }>();
  const { spends, skips, demo, sample } = useStore();
  const { nudges, pretend, apps } = useVisits();
  const { lang, copy } = useCopy();
  const say = skipsCopy[lang];
  const now = useNow();
  const months = useMonths();
  const [back, setBack] = useState(Math.min(Number(ago ?? 0), months.length - 1));
  const at = asOf(back, now);
  const month = monthName(at, lang);
  const mine = useMemo(() => skipsIn(skips, at).sort((a, b) => b.at.localeCompare(a.at)), [skips, at.getTime()]);
  const { count, amount, how } = sumOf(mine);
  const ended = useMemo(() => nudgesIn({ nudges: demo ? [...sample?.nudges ?? seedNudges, ...pretend] : nudges, skips, spends, apps }, at), [demo, sample, nudges, pretend, skips, spends, apps, at.getTime()]);
  const neither = ended.shown - ended.skipped - ended.ordered;
  const day = (iso: string) => { const d = new Date(iso); return dayKey(d) === dayKey(now) ? copy.today : `${weekdayName(d.getDay(), lang)}, ${longDate(d, lang)}`; };
  return (
    <Screen title={say.title} back right={<MonthArrows back={back} months={months} onTurn={setBack} />}>
      <OnPage style={{ paddingBottom: 8 }}>
        {amount ? <Total value={amount} label={withTail(lang, how, say.notSpent(month))} /> : (
          <View style={{ gap: 4 }}>
            <T size="h1" w="s">{count ? say.inMonth(count, month) : say.none(month)}</T>
            {count ? null : <T color={c.onSky}>{say.noneNote}</T>}
          </View>
        )}
      </OnPage>
      {ended.shown ? (
        <Card>
          <T w="m">{say.nudges(ended.skipped, ended.shown)}</T>
          <Parts parts={[{ size: ended.skipped, colour: c.saved }, { size: ended.ordered, colour: c.faint }, { size: neither, colour: c.track }]} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <T size="small" w="s" color={c.saved}>{say.skipped(ended.skipped)}</T>
            {ended.ordered ? <T size="small" color={c.sub}>{say.ordered(ended.ordered)}</T> : null}
            {neither ? <T size="small" color={c.sub}>{say.neither(neither)}</T> : null}
          </View>
        </Card>
      ) : null}
      {count ? <Panel><Listed key={back} items={mine.map((s, i) => ({ key: s.id, node: <SkipRow s={s} first={!i} meta={day(s.at)} /> }))} /></Panel> : null}
    </Screen>
  );
}
