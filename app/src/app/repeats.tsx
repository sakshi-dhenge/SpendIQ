import { useState } from 'react';
import { View } from 'react-native';
import { oneDecimal, rupees } from '../core/format.ts';
import { hoursOfWork } from '../core/money.ts';
import { monthlyTotal, mustPay, standing, upcoming, type Standing, type Upcoming } from '../core/repeats.ts';
import { ChoicePair, useRenewal } from '../features/Renewal.tsx';
import { coachCopy } from '../i18n/coach.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Badge, Card, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const heading = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 } as const;

export default function Repeats() {
  const { spends, profile } = useStore();
  const { choices, remind } = useRepeatChoices();
  const say = useCopy().copy.repeats;
  const all = upcoming(spends, useNow()).map((u) => ({ u, now: standing(u, choices) }));
  const list = all.filter((x) => x.now !== 'cancelled');
  const cancelled = all.filter((x) => x.now === 'cancelled');
  // One plan at a time shows its two buttons, starting with the one that renews first.
  const [picked, setPicked] = useState<string | null>();
  const open = picked === undefined ? list.find((x) => !mustPay(x.u, profile.rent) && x.now !== 'kept')?.u.key : picked;
  const total = monthlyTotal(list.map((x) => x.u));
  return (
    <Screen title={say.title} back>
      <View style={{ paddingHorizontal: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><Amount value={total} size="hero" w="s" /><T color={c.sub}>{say.aMonth}</T></View>
        <T color={c.sub}>{say.aYear(total * 12, profile.monthlyPay > 0 ? oneDecimal(hoursOfWork(total * 12, profile) / 8) : undefined)}</T>
      </View>
      <Card style={{ paddingHorizontal: 16 }}>
        {list.map(({ u, now }, i) => (
          <View key={u.key} style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
            {mustPay(u, profile.rent) ? <Row u={u} now={now} /> : (
              <Tap onPress={() => setPicked(open === u.key ? null : u.key)} accessibilityState={{ expanded: open === u.key }}><Row u={u} now={now} open={open === u.key} /></Tap>
            )}
            {open === u.key || now === 'asking' ? <Actions u={u} now={now} /> : null}
          </View>
        ))}
        {!list.length ? <T color={c.sub} style={{ paddingVertical: 18 }}>{say.none}</T> : null}
      </Card>
      {cancelled.length ? (
        <Card style={{ paddingHorizontal: 16 }}>
          {cancelled.map(({ u }, i) => (
            <View key={u.key} style={{ ...heading, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
              <View style={{ flex: 1 }}><T w="m">{u.merchant}</T><T size="small" color={c.sub}>{say.cancelled}</T></View>
              <Tap onPress={() => remind(u)} style={{ minHeight: 44, justifyContent: 'center' }}><T size="small" w="m">{say.remind}</T></Tap>
            </View>
          ))}
        </Card>
      ) : null}
      <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>{say.foot}</T>
    </Screen>
  );
}

/** `open` is left out for a payment that has no choices. */
function Row({ u, now, open }: { u: Upcoming; now: Standing; open?: boolean }) {
  const say = useCopy().copy.repeats;
  const soon = u.inDays <= 2 && now !== 'kept';
  const when = u.inDays === 0 ? say.today : u.inDays === 1 ? say.tomorrow : say.around(u.on);
  return (
    <View style={heading}>
      <Badge icon="repeat" />
      <View style={{ flex: 1 }}>
        <T w="m">{u.merchant}</T>
        <T size="small" color={soon ? c.low : c.sub} w={soon ? 'm' : 'r'}>{when}</T>
        {u.every !== 'month' ? <T size="small" color={c.sub}>{say.every[u.every]}</T> : null}
        {now === 'kept' ? <T size="small" color={c.sub}>{say.kept}</T> : null}
      </View>
      <T w="s">{rupees(u.amount)}</T>
      {open === undefined ? null : <View style={{ marginLeft: -4, transform: [{ rotate: open ? '-90deg' : '90deg' }] }}><Icon name="next" size={16} color={c.sub} /></View>}
    </View>
  );
}

/** The same two choices as on Home. Once a charge is kept, only the way out is left. */
function Actions({ u, now }: { u: Upcoming; now: Standing }) {
  const t = coachCopy[useCopy().lang].cards.debit;
  const asking = now === 'asking';
  const { steps, choices } = useRenewal(u, asking);
  const words = asking ? { title: t.asked, body: t.askedBody } : steps;
  return (
    <View style={{ gap: 10, paddingBottom: 14 }}>
      {words ? <View style={{ gap: 2 }}><T w="m">{words.title}</T><T size="small" color={c.sub}>{words.body}</T></View> : null}
      <ChoicePair choices={now === 'kept' && !steps ? choices.slice(1) : choices} />
    </View>
  );
}
