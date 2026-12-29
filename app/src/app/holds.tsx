import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { hasGoal } from '../core/money.ts';
import { isFresh, placesOf } from '../core/moneyNow.ts';
import { useGoal } from '../features/useGoal.ts';
import { accountCopy } from '../i18n/accounts.ts';
import { checkedWords, goalCopy } from '../i18n/goal.ts';
import { goalPageCopy } from '../i18n/goalPage.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Amount, Button, Card, COLUMN, Panel, T, Whisper } from '../ui/kit.tsx';
import { BankLevel, LevelTop, type Part } from '../ui/BankLevel.tsx';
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
      <Row first title={keep.title} label={cushion ? undefined : `${keep.title}, ${keep.off}. ${keep.note}`} note={cushion && f && f.cushion < cushion && !old.length ? keep.below(cushion - f.cushion) : undefined} onPress={() => router.push('/wallet?do=cushion' as Href)} right={cushion ? <Amount value={cushion} w="s" style={COLUMN} /> : <T color={c.sub}>{keep.off}</T>} />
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
  const cushioned = () => router.push('/wallet?do=cushion' as Href);
  /** `has` is what the bank covers of `needs`. */
  const part = (id: string, name: string, has: number, needs: number, colour: string, more?: Partial<Part>): Part => ({ id, name, amount: has, colour, note: needs > has ? { text: say.of(needs), colour: c.over } : undefined, ...more });
  const parts = [
    part('card', say.card, p.card, f.card, c.step), part('coming', say.coming, p.coming, f.coming, c.faint), part('budgets', say.budgets, p.budgets, f.budgets, c.sub),
    part('cushion', say.cushion, p.cushion, cushion, c.step, { onPress: cushioned }),
    part('free', say.free, p.free, 0, c.plan, { big: 'h1' }), ...wallets.map((w) => part(w.id, say.goal(w.name), w.has, w.promised, c.saved, { icon: 'wallet', ink: c.saved })),
  ].filter((x) => x.amount > 0 || x.note);
  const goalLeft = hasGoal(goal) && !goal.paused;
  return (
    <Screen title={say.plain} back>
      <Card>
        <LevelTop name={accountCopy[lang].bank} amount={f.bank} />
        <BankLevel parts={parts} tall={Math.max(2, parts.length) * 62} />
        {p.short || f.free <= 0 ? (
          <View style={{ gap: 4 }}>
            <T size="big" w="s" color={p.short ? c.over : undefined}>{p.short ? say.short(p.short) : say.none}</T>
            <T color={c.sub}>{p.short ? say.shortNote : say.noneNote}</T>
          </View>
        ) : null}
        {can > 0 && goalLeft ? <Button label={goalPageCopy[lang].aside} onPress={() => router.push('/wallet?do=add' as Href)} /> : can > 0 && !hasGoal(goal) ? <Button label={say.start} onPress={() => router.navigate('/goal')} /> : null}
      </Card>
      {cushion ? null : always}
      <Whisper>{checked}</Whisper>
    </Screen>
  );
}
