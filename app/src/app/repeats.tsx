import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { rupees } from '../core/format.ts';
import { canStop, mayStop, monthlyTotal, standing, upcoming, type Standing, type Upcoming } from '../core/repeats.ts';
import { ChoicePair, useRenewal, type Choice } from '../features/Renewal.tsx';
import { Suggestion } from '../features/Suggestion.tsx';
import { useRepeatFacts } from '../features/useRepeatFacts.ts';
import { coachCopy } from '../i18n/coach.ts';
import { payeeName } from '../i18n/payee.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Chip, COLUMN, OnPage, Panel, Section, T, Whisper } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c } from '../ui/tokens.ts';
import { Total } from '../ui/Total.tsx';
import { Listed } from '../ui/Unfold.tsx';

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

/** `of` is the charge they came for, which is open when the page is. */
export default function Repeats() {
  const { of } = useLocalSearchParams<{ of?: string }>();
  const { spends, profile } = useStore();
  const { choices, remind } = useRepeatChoices();
  const { lang, copy } = useCopy();
  const say = copy.repeats;
  const t = useNow();
  const { opened } = useRepeatFacts(t);
  const all = upcoming(spends, t).map((u) => ({ u, now: standing(u, choices) }));
  const live = all.filter((x) => x.now !== 'cancelled');
  const cancelled = all.filter((x) => x.now === 'cancelled');
  // The one to decide now leads: a charge that can be stopped and leaves within two days, or one they went to cancel.
  const lead = live.find((x) => (x.now === 'asking' ? canStop(x.u, profile.rent) : x.now === 'open' && x.u.inDays <= SOON && mayStop(x.u, profile.rent)));
  const list = live.filter((x) => x !== lead);
  const [open, setOpen] = useState(of);
  const total = monthlyTotal(live.map((x) => x.u));
  return (
    <Screen title={say.title} back>
      <OnPage>{live.length ? <Total value={total} label={say.aMonth} note={say.aYear(total * 12)} /> : null}</OnPage>
      {live.length ? null : <Panel><Row first title={<T color={c.sub}>{say.none}</T>} onPress={() => router.push('/add')} /></Panel>}
      {lead ? <Leading key={lead.u.key} u={lead.u} now={lead.now} opened={opened[lead.u.key]} /> : null}
      {list.length ? (
        <Section>
          <Listed items={list.map(({ u, now }, i) => ({ key: u.key, node: <Line u={u} now={now} first={!i} fixed={!canStop(u, profile.rent)} opened={opened[u.key]} open={open === u.key} onOpen={() => setOpen(open === u.key ? undefined : u.key)} /> }))} />
        </Section>
      ) : null}
      {cancelled.length ? (
        <Section>
          <Listed items={cancelled.map(({ u }, i) => ({ key: u.key, node: <Row first={!i} title={payeeName(u.merchant, lang)} note={say.cancelled} act={<Chip label={say.remind} said={`${say.remind}, ${u.merchant}`} onPress={() => remind(u)} />} /> }))} />
        </Section>
      ) : null}
      {live.length ? <Whisper>{say.foot}</Whisper> : null}
    </Screen>
  );
}

/** The charge to decide about now, with the same two choices as on Home. */
function Leading({ u, now, opened }: { u: Upcoming; now: Standing; opened?: Date }) {
  const { lang, copy } = useCopy();
  const t = coachCopy[lang].cards.debit;
  const when = useWhen();
  const since = useOpened();
  const asking = now === 'asking';
  const { steps, choices } = useRenewal(u, asking);
  const words = asking ? { title: t.asked, body: t.askedBody } : steps;
  return (
    <Suggestion
      why={[when(u), u.every !== 'month' && copy.repeats.every[u.every]].filter(Boolean).join(', ')} soon={u.inDays <= SOON} title={payeeName(u.merchant, lang)} amount={u.amount}
      body={words ? <View><T w="m">{words.title}</T><T color={c.sub}>{words.body}</T></View> : since(opened)}>
      <ChoicePair lead={!steps} choices={choices} />
    </Suggestion>
  );
}

/** One charge in the list. `fixed` is one that has to be paid, or a person, so it has nothing to open. */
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
    <View style={{ gap: 12 }}>
      {words ? <View><T w="m">{words.title}</T><T size="small" color={c.sub}>{words.body}</T></View> : since(opened) ? <T size="small" color={c.sub}>{since(opened)}</T> : null}
      <ChoicePair choices={shown} />
    </View>
  );
  return (
    <Row
      first={first} open={open && !asking} onPress={fixed || asking ? undefined : onOpen} arrow={fixed || asking ? 'room' : 'open'}
      title={payeeName(u.merchant, lang)}
      note={(
        <>
          <T size="small" w={soon ? 'm' : 'r'} color={soon ? c.low : c.sub}>{when(u)}</T>
          {u.every !== 'month' ? <T size="small" color={c.sub}>{say.every[u.every]}</T> : null}
          {now === 'kept' ? <T size="small" color={c.sub}>{say.kept}</T> : null}
        </>
      )}
      right={<T w="s" style={COLUMN}>{rupees(u.amount)}</T>} below={asking ? acts : undefined}>
      {fixed || asking ? undefined : acts}
    </Row>
  );
}
