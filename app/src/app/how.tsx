import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import type { ToolName } from '../ai/agent/types.ts';
import { longDate, oneDecimal, rupees } from '../core/format.ts';
import { proofOf } from '../features/talk/proof.ts';
import { SpendRow } from '../features/SpendRow.tsx';
import { talkCopy } from '../i18n/talk.ts';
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
const ICON: Record<ToolName, IconName> = { look: 'search', work_out: 'add', status: 'target', shops: 'store', web: 'search', do: 'check' };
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
  const tall = useWindowDimensions().height;
  const turn = useChats((s) => s.chats.find((x) => x.id === chat)?.turns.find((x) => x.id === id));
  const { spends, categories } = useStore();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  if (!turn) return <Sheet onClose={leave}>{null}</Sheet>;
  const proof = proofOf(turn, only);
  const known = new Map(spends.map((s) => [s.id, s]));
  const paid = proof.payments.flatMap((x) => known.get(x) ?? []).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const shown = all || paid.length <= FIRST + 1 ? paid : paid.slice(0, FIRST);
  const how = turn.how;
  const test = coach.standIn?.() || how?.model === 'stand-in';
  const seconds = (ms?: number) => (ms ? say.how.took(oneDecimal(Math.max(0.1, ms / 1000))) : undefined);
  const by = ([title, who]: string[], ms?: number) => ({ title, note: [test ? say.how.test : who, seconds(ms)].filter(Boolean).join(', ') });
  const steps: { icon: IconName; title: string; note?: string }[] = [
    ...(how?.heard ? [{ icon: 'mic' as const, ...by(say.how.heard, how.heard.ms) }] : []),
    ...(turn.by === 'ai' ? [{ icon: 'message' as const, ...by(say.how.chose, how?.ms) }] : [{ icon: 'phone' as const, title: say.how.alone }]),
    ...(how?.did ?? []).map((x) => ({ icon: ICON[x.tool], title: x.line })),
  ];
  const nothing = !paid.length && !proof.sums.length && !proof.pages.length;
  return (
    <Sheet onClose={leave}>
      <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: tall * 0.8 }}>
        <T size="h1" w="s" accessibilityRole="header">{say.how.title}</T>
        {nothing ? <T color={c.sub} style={{ paddingTop: 8 }}>{turn.by === 'ai' && !proof.bank ? say.proof.none : say.how.here}</T> : null}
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
        <View style={{ paddingTop: 16 }}>
          <Row first title={say.proof.done} open={open || nothing} onPress={nothing ? undefined : () => setOpen(!open)}>
            {steps.map((x, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ height: 24, justifyContent: 'center' }}><Icon name={x.icon} size={16} color={c.sub} /></View>
                <View style={{ flex: 1 }}><T>{x.title}</T>{x.note ? <T size="small" color={c.sub}>{x.note}</T> : null}</View>
              </View>
            ))}
            <T size="small" color={c.sub}>{say.how.stays}</T>
            <Button kind="soft" label={say.how.sees} onPress={() => { leave(); setTimeout(() => router.push('/sees'), 0); }} />
          </Row>
        </View>
      </ScrollView>
    </Sheet>
  );
}
