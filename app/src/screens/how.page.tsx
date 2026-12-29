import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import { longDate, oneDecimal, rupees } from '../core/format.ts';
import { spokenOf } from '../ai/agent/run.ts';
import { proofOf } from '../features/talk/proof.ts';
import { SpendRow } from '../features/SpendRow.tsx';
import { talkCopy, termsCopy } from '../i18n/talk.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { coach } from '../services/coach.ts';
import { useChats } from '../state/chats.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Button, COLUMN, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Payments shown before "Show more". */
const FIRST = 12;

const Part = ({ name, right, children }: { name: string; right?: string; children: ReactNode }) => (
  <View style={{ paddingTop: 16 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T size="small" w="m" color={c.sub} accessibilityRole="header">{name}</T>{right ? <T size="small" w="m" color={c.sub}>{right}</T> : null}</View>
    {children}
  </View>
);

/** What an answer rests on: each sum with its steps, every payment that was counted, the pages that were read, and who did what. */
export default function How() {
  const { chat, turn: id, only } = useLocalSearchParams<{ chat: string; turn: string; /** Just the card an amount came from. */ only?: string }>();
  const { lang } = useCopy();
  const say = talkCopy[lang];
  // A wide window draws a phone of its own, which is shorter than the window can be.
  const tall = Math.min(useWindowDimensions().height, 844);
  const turn = useChats((s) => s.chats.find((x) => x.id === chat)?.turns.find((x) => x.id === id));
  const { spends, categories } = useStore();
  const [all, setAll] = useState(false);
  if (!turn) return <Sheet onClose={leave}>{null}</Sheet>;
  const proof = proofOf(turn, only);
  const known = new Map(spends.map((s) => [s.id, s]));
  const paid = proof.payments.flatMap((x) => known.get(x) ?? []).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const shown = all || paid.length <= FIRST + 1 ? paid : paid.slice(0, FIRST);
  const how = turn.how;
  const test = coach.standIn?.() || how?.model === 'stand-in';
  const seconds = (ms?: number) => (ms ? say.how.took(oneDecimal(Math.max(0.1, ms / 1000))) : undefined);
  const by = ([title, who]: string[], ms?: number) => ({ title, notes: [[test ? say.how.test : who, seconds(ms)].filter(Boolean).join(', ')] });
  // Who did what: Sarvam hears and understands, and every amount is the phone's.
  const steps: { icon: IconName; title: string; notes: (string | undefined)[] }[] = [
    ...(how?.heard ? [{ icon: 'mic' as const, ...by(say.how.heard, how.heard.ms) }] : []),
    ...(turn.by === 'ai' ? [{ icon: 'message' as const, ...by(say.how.chose, how?.ms) }] : []),
    { icon: 'phone', title: turn.by === 'ai' ? say.how.here : say.how.alone, notes: [...new Set(how?.did.map((x) => x.line))] },
  ];
  const nothing = !paid.length && !proof.sums.length && !proof.pages.length;
  // With no server the phone did it alone, so what Sarvam does with this very question is told and never claimed.
  const dry = coach.mode !== 'live' && turn.by === 'phone' && !only && !!turn.heard;
  const tools = [...new Set(how?.did.map((x) => x.tool))];
  const quoted = (words: string) => (words ? `“${words}”` : undefined);
  const sarvam: typeof steps = dry ? [
    { icon: 'mic', title: say.how.sarvam.heard, notes: [quoted(turn.heard), say.how.sarvam.mixed] },
    { icon: 'message', title: say.how.sarvam.chose, notes: [tools.length ? say.how.sarvam.tools(tools.join(', ')) : say.how.sarvam.knows] },
    { icon: 'phone', title: say.how.sarvam.phone, notes: steps.at(-1)!.notes },
    { icon: 'sound', title: say.how.sarvam.said, notes: [quoted(spokenOf(turn))] },
  ] : [];
  return (
    <Sheet onClose={leave}>
      <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: tall * 0.8 }}>
        <T size="h1" w="s" accessibilityRole="header">{dry ? say.how.sarvam.open : say.how.title}</T>
        {dry ? <T color={c.sub} style={{ paddingTop: 8 }}>{say.how.sarvam.note}</T> : null}
        <View style={{ gap: dry ? 16 : 12, paddingTop: 16 }}>
          {(dry ? sarvam : steps).map((x) => (
            <View key={x.title} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ height: 24, justifyContent: 'center' }}><Icon name={x.icon} size={16} color={c.sub} /></View>
              <View style={{ flex: 1 }}><T>{x.title}</T>{x.notes.map((n, i) => (n ? <T key={i} size="small" color={c.sub}>{n}</T> : null))}</View>
            </View>
          ))}
        </View>
        {nothing && turn.by === 'ai' && !proof.bank ? <T color={c.sub} style={{ paddingTop: 16 }}>{say.proof.none}</T> : null}
        {proof.sums.map((sum, i) => (
          <Part key={i} name={say.proof.sum}>
            {sum.map((x, n) => <Row key={x.name} first={!n} title={n === sum.length - 1 ? <T w="s">{x.name}</T> : <T>{x.name}</T>} right={<T w={n === sum.length - 1 ? 's' : 'r'} style={COLUMN}>{rupees(x.amount)}</T>} />)}
          </Part>
        ))}
        {paid.length ? (
          <Part name={say.payments(paid.length)} right={rupees(paid.reduce((n, s) => n + s.amount, 0))}>
            {shown.map((s, i) => <SpendRow key={s.id} s={s} category={categories.find((x) => x.id === s.categoryId)} withDate first={!i} />)}
            {shown.length < paid.length ? <Row title={say.more(paid.length - shown.length)} onPress={() => setAll(true)} arrow="open" /> : null}
          </Part>
        ) : null}
        {proof.pages.length ? (
          <Part name={say.proof.pages}>
            {proof.pages.map((x, i) => <Row key={x.url} first={!i} title={<T w="m" numberOfLines={2}>{x.title}</T>} note={[x.site, x.date && !Number.isNaN(Date.parse(x.date)) && longDate(new Date(x.date), lang)].filter(Boolean).join(', ')} arrow="none" right={<Icon name="open" size={16} color={c.faint} />} onPress={() => void Linking.openURL(x.url).catch(() => {})} />)}
          </Part>
        ) : null}
        <View style={{ paddingTop: 24, gap: 12 }}>
          <T size="small" color={c.sub}>{`${say.how.stays} ${termsCopy[lang]}`}</T>
          <Button kind="soft" label={say.how.sees} onPress={() => { leave(); setTimeout(() => router.push('/sees'), 0); }} />
        </View>
      </ScrollView>
    </Sheet>
  );
}
