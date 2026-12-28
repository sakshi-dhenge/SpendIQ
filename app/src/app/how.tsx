import { router, useLocalSearchParams } from 'expo-router';
import { useWindowDimensions, ScrollView, View } from 'react-native';
import type { ToolName } from '../ai/agent/types.ts';
import { oneDecimal } from '../core/format.ts';
import { talkCopy } from '../i18n/talk.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { coach } from '../services/coach.ts';
import { useChats } from '../state/chats.ts';
import { Badge, Button, T } from '../ui/kit.tsx';
import type { IconName } from '../ui/Icon.tsx';
import { Row } from '../ui/Row.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
const ICON: Record<ToolName, IconName> = { look: 'search', work_out: 'add', status: 'target', shops: 'store', web: 'book', do: 'check' };

/** Behind her sentence: who heard, who chose, what the phone worked out, and what never left it. */
export default function How() {
  const { chat, turn: id } = useLocalSearchParams<{ chat: string; turn: string }>();
  const { lang } = useCopy();
  const say = talkCopy[lang].how;
  const tall = useWindowDimensions().height;
  const turn = useChats((s) => s.chats.find((x) => x.id === chat)?.turns.find((x) => x.id === id));
  const how = turn?.how;
  const test = coach.standIn?.() || how?.model === 'stand-in';
  const seconds = (ms?: number) => (ms ? say.took(oneDecimal(Math.max(0.1, ms / 1000))) : undefined);
  const by = ([title, who]: string[], ms?: number) => ({ title, note: [test ? say.test : who, seconds(ms)].filter(Boolean).join(', ') });
  const rows: { icon: IconName; title: string; note?: string }[] = [
    ...(how?.heard ? [{ icon: 'mic' as const, ...by(say.heard, how.heard.ms) }] : []),
    ...(turn?.by === 'ai' ? [{ icon: 'message' as const, ...by(say.chose, how?.ms) }] : [{ icon: 'phone' as const, title: say.alone }]),
  ];
  return (
    <Sheet onClose={leave}>
      <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: tall * 0.8 }}>
        <T size="h1" w="s" accessibilityRole="header" style={{ paddingBottom: 8 }}>{say.title}</T>
        {rows.map((x, i) => <Row key={x.title} first={!i} icon={x.icon} title={x.title} note={x.note} />)}
        {how?.did.length ? (
          <>
            <T size="small" w="m" color={c.sub} accessibilityRole="header" style={{ paddingTop: 16 }}>{say.here}</T>
            {how.did.map((x, i) => <Row key={i} first={!i} icon={<Badge icon={ICON[x.tool]} />} title={<T>{x.line}</T>} />)}
          </>
        ) : null}
        {turn?.here ? <Row icon="phone" title={say.own[0]} note={say.own[1]} /> : null}
        <T size="small" color={c.sub} style={{ paddingTop: 16 }}>{say.stays}</T>
        <View style={{ paddingTop: 16 }}><Button kind="soft" label={say.sees} onPress={() => { leave(); setTimeout(() => router.push('/sees'), 0); }} /></View>
      </ScrollView>
    </Sheet>
  );
}
