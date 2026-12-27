import { useState } from 'react';
import { View } from 'react-native';
import { oneDecimal, rupees } from '../core/format.ts';
import { hoursOfWork } from '../core/money.ts';
import { monthlyTotal, mustPay, standing, upcoming, type Standing, type Upcoming } from '../core/repeats.ts';
import { useRenewal, type Choice } from '../features/Renewal.tsx';
import { useRepeatFacts } from '../features/useRepeatFacts.ts';
import { coachCopy } from '../i18n/coach.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Badge, Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const heading = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 } as const;

export default function Repeats() {
  const { spends, profile } = useStore();
  const { choices, remind } = useRepeatChoices();
  const say = useCopy().copy.repeats;
  const t = useNow();
  const { opened } = useRepeatFacts(t);
  const all = upcoming(spends, t).map((u) => ({ u, now: standing(u, choices) }));
  const live = all.filter((x) => x.now !== 'cancelled');
  const cancelled = all.filter((x) => x.now === 'cancelled');
  // The one worth deciding now gets its own card: the first that can be stopped and hasn't been answered.
  const lead = live.find((x) => !mustPay(x.u, profile.rent) && x.now !== 'kept');
  const list = live.filter((x) => x !== lead);
  const [open, setOpen] = useState<string>();
  const total = monthlyTotal(live.map((x) => x.u));
  return (
    <Screen title={say.title} back>
      {live.length ? (
        <View style={{ paddingHorizontal: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><Amount value={total} size="hero" w="s" /><T color={c.sub}>{say.aMonth}</T></View>
          <T color={c.sub}>{say.aYear(total * 12, profile.monthlyPay > 0 ? oneDecimal(hoursOfWork(total * 12, profile) / 8) : undefined)}</T>
        </View>
      ) : null}
      {lead ? (
        <Card style={{ paddingHorizontal: 16 }}>
          <Row u={lead.u} now={lead.now} opened={opened[lead.u.key]} />
          <Actions u={lead.u} now={lead.now} />
        </Card>
      ) : null}
      {list.length || !lead ? (
        <Card style={{ paddingHorizontal: 16 }}>
          {list.map(({ u, now }, i) => (
            <View key={u.key} style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
              {mustPay(u, profile.rent) ? <Row u={u} now={now} /> : (
                <Tap onPress={() => setOpen(open === u.key ? undefined : u.key)} accessibilityState={{ expanded: open === u.key }}><Row u={u} now={now} open={open === u.key} opened={opened[u.key]} /></Tap>
              )}
              {open === u.key || now === 'asking' ? <Actions u={u} now={now} /> : null}
            </View>
          ))}
          {!live.length ? <T color={c.sub} style={{ paddingVertical: 18 }}>{say.none}</T> : null}
        </Card>
      ) : null}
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

/** `open` is left out for a payment that has no choices. `opened` is when its app was last used, where the phone can tell. */
function Row({ u, now, open, opened }: { u: Upcoming; now: Standing; open?: boolean; opened?: Date }) {
  const { lang, copy } = useCopy();
  const say = copy.repeats;
  const today = useNow();
  const soon = u.inDays <= 2 && now !== 'kept';
  const when = u.inDays === 0 ? say.today : u.inDays === 1 ? say.tomorrow : say.around(u.on);
  return (
    <View style={heading}>
      <Badge icon="repeat" />
      <View style={{ flex: 1 }}>
        <T w="m">{u.merchant}</T>
        <T size="small" color={soon ? c.low : c.sub} w={soon ? 'm' : 'r'}>{when}</T>
        {/* The reason to think twice belongs beside the charge it is about. */}
        {opened ? <T size="small">{coachCopy[lang].cards.debit.opened(Math.max(0, Math.floor((today.getTime() - opened.getTime()) / 86_400_000)))}</T> : null}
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
  const shown: Choice[] = now === 'kept' && !steps ? choices.slice(1) : choices;
  return (
    <View style={{ gap: 10, paddingBottom: 14 }}>
      {words ? <View style={{ gap: 2 }}><T w="m">{words.title}</T><T size="small" color={c.sub}>{words.body}</T></View> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {shown.map(({ label, onPress }, i) => {
          // Of two, the second is the one that changes something, so it carries the weight.
          const main = shown.length > 1 && i === shown.length - 1;
          return (
            <Tap key={label} onPress={onPress} style={{ flex: i ? 1.35 : 1, minHeight: 46, borderRadius: radius.button, paddingHorizontal: 8, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: main ? c.ink : c.page }}>
              <T w={main ? 's' : 'm'} color={main ? '#fff' : c.ink} style={{ textAlign: 'center' }}>{label}</T>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}
