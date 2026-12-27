import { useState } from 'react';
import { View } from 'react-native';
import { oneDecimal, rupees } from '../core/format.ts';
import { hoursOfWork } from '../core/money.ts';
import { monthlyTotal, mustPay, standing, upcoming, type Standing, type Upcoming } from '../core/repeats.ts';
import { Listed, OpenRow, Quiet, Total, Whisper } from '../features/Open.tsx';
import { ChoicePair, useRenewal, type Choice } from '../features/Renewal.tsx';
import { Suggestion } from '../features/Suggestion.tsx';
import { useRepeatFacts } from '../features/useRepeatFacts.ts';
import { coachCopy } from '../i18n/coach.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { COLUMN, OnPage, Row, Section, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** Days until a charge leaves, from when it is worth a decision today. */
const SOON = 2;

const useWhen = () => {
  const say = useCopy().copy.repeats;
  return (u: Upcoming) => (u.inDays === 0 ? say.today : u.inDays === 1 ? say.tomorrow : say.around(u.on));
};
/** How long since they opened its app, where the phone can tell. The reason to think twice belongs beside the charge it is about. */
const useOpened = () => {
  const { lang } = useCopy();
  const today = useNow();
  return (opened?: Date) => (opened ? coachCopy[lang].cards.debit.opened(Math.max(0, Math.floor((today.getTime() - opened.getTime()) / 86_400_000))) : undefined);
};

export default function Repeats() {
  const { spends, profile } = useStore();
  const { choices, remind } = useRepeatChoices();
  const say = useCopy().copy.repeats;
  const t = useNow();
  const { opened } = useRepeatFacts(t);
  const all = upcoming(spends, t).map((u) => ({ u, now: standing(u, choices) }));
  const live = all.filter((x) => x.now !== 'cancelled');
  const cancelled = all.filter((x) => x.now === 'cancelled');
  // The one to decide now gets the page's one surface: a charge that can be stopped and leaves within two days, or one they went to cancel.
  const lead = live.find((x) => !mustPay(x.u, profile.rent) && (x.now === 'asking' || (x.now === 'open' && x.u.inDays <= SOON)));
  const list = live.filter((x) => x !== lead);
  const [open, setOpen] = useState<string>();
  const total = monthlyTotal(live.map((x) => x.u));
  return (
    <Screen title={say.title} back>
      <OnPage>{live.length ? <Total value={total} label={say.aMonth} note={say.aYear(total * 12, profile.monthlyPay > 0 ? oneDecimal(hoursOfWork(total * 12, profile) / 8) : undefined)} /> : <T color={c.onSky}>{say.none}</T>}</OnPage>
      {lead ? <View style={{ paddingTop: 8 }}><Leading key={lead.u.key} u={lead.u} now={lead.now} opened={opened[lead.u.key]} /></View> : null}
      {list.length ? (
        <Section>
          <Listed items={list.map(({ u, now }, i) => ({ key: u.key, node: <Line u={u} now={now} first={!i} fixed={!!mustPay(u, profile.rent)} opened={opened[u.key]} open={open === u.key} onOpen={() => setOpen(open === u.key ? undefined : u.key)} /> }))} />
        </Section>
      ) : null}
      {cancelled.length ? (
        <Section>
          <Listed items={cancelled.map(({ u }, i) => ({ key: u.key, node: <Row first={!i} title={u.merchant} note={say.cancelled} right={<Quiet label={say.remind} said={`${say.remind}, ${u.merchant}`} onPress={() => remind(u)} />} /> }))} />
        </Section>
      ) : null}
      {live.length ? <Whisper>{say.foot}</Whisper> : null}
    </Screen>
  );
}

/** The charge to decide about now, in the colour of the hour, with the same two choices as on Home. */
function Leading({ u, now, opened }: { u: Upcoming; now: Standing; opened?: Date }) {
  const { lang, copy } = useCopy();
  const t = coachCopy[lang].cards.debit;
  const when = useWhen();
  const since = useOpened();
  const asking = now === 'asking';
  const { steps, choices } = useRenewal(u, asking);
  const words = asking ? { title: t.asked, body: t.askedBody } : steps;
  return (
    <Suggestion>
      <View style={{ gap: 5, paddingHorizontal: 10 }}>
        {/* Money leaves within two days: the one place on this page for amber. */}
        <T size="small" w={u.inDays <= SOON ? 'm' : 'r'} color={u.inDays <= SOON ? c.low : c.sub}>{[when(u), u.every !== 'month' && copy.repeats.every[u.every]].filter(Boolean).join(', ')}</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
          <T w="s" style={{ flex: 1, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 }}>{u.merchant}</T>
          <T w="s" style={{ fontSize: 19, lineHeight: 25, letterSpacing: -0.3 }}>{rupees(u.amount)}</T>
        </View>
        {words ? <View style={{ gap: 2, paddingTop: 2 }}><T w="m">{words.title}</T><T color={c.sub}>{words.body}</T></View> : since(opened) ? <T color={c.sub}>{since(opened)}</T> : null}
      </View>
      <ChoicePair lead choices={choices} />
    </Suggestion>
  );
}

/** One charge in the list. `fixed` is one that has to be paid, so it has nothing to open. */
function Line({ u, now, first, fixed, opened, open, onOpen }: { u: Upcoming; now: Standing; first: boolean; fixed: boolean; opened?: Date; open: boolean; onOpen: () => void }) {
  const { lang, copy } = useCopy();
  const say = copy.repeats;
  const t = coachCopy[lang].cards.debit;
  const when = useWhen();
  const since = useOpened();
  const asking = now === 'asking';
  const { steps, choices } = useRenewal(u, asking);
  const words = asking ? { title: t.asked, body: t.askedBody } : steps;
  // Once a charge is kept, only the way out is left.
  const shown: Choice[] = now === 'kept' && !steps ? choices.slice(1) : choices;
  const soon = u.inDays <= SOON && now !== 'kept';
  const acts = (
    <View style={{ gap: 10, paddingBottom: 16 }}>
      {words ? <View style={{ gap: 2 }}><T w="m">{words.title}</T><T size="small" color={c.sub}>{words.body}</T></View> : since(opened) ? <T size="small" color={c.sub}>{since(opened)}</T> : null}
      <ChoicePair choices={shown} />
    </View>
  );
  return (
    <OpenRow
      first={first} open={open && !asking} onPress={fixed || asking ? undefined : onOpen}
      title={u.merchant}
      note={(
        <>
          <T size="small" w={soon ? 'm' : 'r'} color={soon ? c.low : c.sub}>{when(u)}</T>
          {u.every !== 'month' ? <T size="small" color={c.sub}>{say.every[u.every]}</T> : null}
          {now === 'kept' ? <T size="small" color={c.sub}>{say.kept}</T> : null}
        </>
      )}
      // Every amount ends at the same place, whether or not its row can open.
      right={<T w="m" style={[COLUMN, fixed || asking ? { marginRight: 28 } : null]}>{rupees(u.amount)}</T>}
      always={asking ? acts : undefined}>
      {acts}
    </OpenRow>
  );
}
