import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { hasGoal } from '../core/money.ts';
import { isFresh, placesOf } from '../core/moneyNow.ts';
import { useGoal } from '../features/useGoal.ts';
import { checkedWords, goalCopy } from '../i18n/goal.ts';
import { goalPageCopy } from '../i18n/goalPage.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Amount, Button, Card, COLUMN, Dot, OnPage, Panel, T, Whisper } from '../ui/kit.tsx';
import { Parts } from '../ui/Parts.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { c } from '../ui/tokens.ts';

/** Every rupee in the bank and the one place it has. What is covered adds up to the bank, and what isn't is said apart. */
export default function Holds() {
  const t = useNow();
  const { goal, profile } = useStore();
  const { lang } = useCopy();
  const { holds: say, cushion: keep, ...all } = goalCopy[lang];
  const { can, money: { free: f, accounts, wallets } } = useGoal(t);
  const { banks } = accounts;
  const old = banks.filter((b) => !isFresh(b, t));
  const told = (old.length ? old : banks).map((b) => b.at).sort().at(old.length ? 0 : -1);
  const checked = checkedWords({ checked: !told ? 'none' : old.length ? 'old' : 'now', ...(told && { told }) }, t, lang);
  const cushion = profile.cushion ?? 0;
  /** The way to choose it, while it has no row of its own above. */
  const always = (
    <Panel>
      <Row first icon="shield" title={keep.title} note={cushion ? (f && f.cushion < cushion && !old.length ? keep.below(cushion - f.cushion) : undefined) : keep.note} onPress={() => router.push('/wallet?do=cushion' as Href)} right={cushion ? <Amount value={cushion} w="s" style={COLUMN} /> : <T color={c.sub}>{keep.off}</T>} />
    </Panel>
  );
  // An old number is never shown as today's, so without a balance of these days there is only the way to give one.
  if (!f || old.length) return (
    <Screen title={say.plain} back>
      <Card><T>{checked}</T><Button label={all.checked.add} onPress={() => router.push({ pathname: '/money', params: { of: 'bank', ...(old[0] && { account: old[0].account }) } })} /></Card>
      {always}
    </Screen>
  );
  const p = placesOf(f);
  const parts = ([
    ['card', p.card, f.card, c.ink], ['coming', p.coming, f.coming, c.sub], ['budgets', p.budgets, f.budgets, c.faint],
    ['cushion', p.cushion, cushion, c.step], ...wallets.map((w) => [`goal:${w.name}`, w.has, w.promised, c.saved] as const), ['free', p.free, 0, c.plan],
  ] as [string, number, number, string][]).filter(([, has, all]) => has > 0 || all > 0);
  const goalLeft = hasGoal(goal) && !goal.paused;
  return (
    <Screen title={say.title(f.bank)} back>
      <OnPage style={{ paddingTop: 4, paddingBottom: 4 }}><Parts parts={parts.map(([, size, , colour]) => ({ size, colour }))} /></OnPage>
      <Panel>
        {parts.map(([id, has, needs, colour], i) => (
          <Row
            key={id} first={!i} onPress={id === 'cushion' ? () => router.push('/wallet?do=cushion' as Href) : undefined} arrow={id === 'cushion' ? 'go' : 'room'} title={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Dot color={colour} /><T w="m" style={{ flexShrink: 1 }}>{id.startsWith('goal:') ? say.goal(id.slice(5)) : say[id as 'card']}</T></View>}
            right={<View style={{ alignItems: 'flex-end' }}><Amount value={has} w="s" style={COLUMN} />{needs > has ? <T size="small" color={c.over}>{say.of(needs)}</T> : null}</View>} />
        ))}
      </Panel>
      <Card>
        <View style={{ gap: 4 }}>
          <T size="big" w="s" color={p.short ? c.over : undefined}>{p.short ? say.short(p.short) : f.free > 0 ? say.isFree(f.free) : say.none}</T>
          <T color={c.sub}>{p.short ? say.shortNote : f.free > 0 ? say.freeNote : say.noneNote}</T>
        </View>
        {can > 0 && goalLeft ? <Button label={goalPageCopy[lang].aside} onPress={() => router.push('/wallet?do=add' as Href)} /> : can > 0 && !hasGoal(goal) ? <Button label={say.start} onPress={() => router.navigate('/goal')} /> : null}
      </Card>
      {cushion ? null : always}
      <Whisper>{checked}</Whisper>
    </Screen>
  );
}
