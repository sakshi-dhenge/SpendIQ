import { router } from 'expo-router';
import { View } from 'react-native';
import { clock, longDate } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import { plainOf } from '../ai/agent/words.ts';
import { talkCopy } from '../i18n/talk.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useChats } from '../state/chats.ts';
import { justDid } from '../state/justDid.ts';
import { useNow } from '../state/store.ts';
import type { Chat } from '../ai/agent/types.ts';
import { Button, Section, T, Whisper } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { c } from '../ui/tokens.ts';

const first = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Every conversation so far, by day, with the number that mattered. Opening one goes on from there. */
export default function Chats() {
  const { lang } = useCopy();
  const t = talkCopy[lang];
  const say = t.chats;
  const now = useNow();
  const chats = useChats((x) => x.chats);
  const last = (k: Chat) => new Date(k.turns.at(-1)?.at ?? k.at);
  const byDay = new Map<string, Chat[]>();
  for (const k of [...chats].filter((x) => x.turns.length).sort((a, b) => +last(b) - +last(a))) { const day = dayKey(last(k)); byDay.set(day, [...(byDay.get(day) ?? []), k]); }
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const nameOf = (day: string) => (day === dayKey(now) ? say.today : day === yesterday ? say.yesterday : longDate(new Date(`${day}T12:00:00`), lang));
  const clear = () => justDid(say.cleared, useChats.getState().clear());
  return (
    <Screen title={say.title} back>
      {byDay.size ? [...byDay].map(([day, all]) => (
        <Section key={day} label={nameOf(day)}>
          {all.map((k, i) => {
            const opened = k.turns[0];
            // Named by what they asked, and under it how the answer began.
            const name = opened.heard || plainOf(opened.say);
            const answer = opened.heard ? plainOf(opened.say).split('\n')[0] : '';
            return (
              <Row
                key={k.id} first={!i} title={<T w="m" numberOfLines={1}>{first(name)}</T>}
                note={answer ? <T size="small" color={c.sub} numberOfLines={1}>{answer}</T> : undefined}
                right={<T size="small" color={c.sub}>{clock(last(k), lang)}</T>}
                onPress={() => router.replace({ pathname: '/ask', params: { chat: k.id } })}
              />
            );
          })}
        </Section>
      )) : <Section><View style={{ paddingVertical: 12 }}><T w="s" size="big" accessibilityRole="header">{say.none}</T><T size="small" color={c.sub}>{say.noneNote}</T></View></Section>}
      <Whisper>{say.where}</Whisper>
      {byDay.size ? <Button kind="soft" label={say.clear} onPress={clear} /> : null}
    </Screen>
  );
}
