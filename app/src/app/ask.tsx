import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { answer, type AskAnswer } from '../core/ask.ts';
import { coach } from '../services/coach.ts';
import { now, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Bar, Card, T, Tap } from '../ui/kit.tsx';
import { c, font, radius } from '../ui/tokens.ts';

export default function Ask() {
  const s = useStore();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const ideas = [`How far is my ${s.goal.name}?`, 'What is left for food?', 'Where did I spend the most?'];
  const [asked, setAsked] = useState('');
  const [a, setA] = useState<AskAnswer>();
  const [draft, setDraft] = useState('');
  const turn = useRef(0);
  const ask = async (text: string) => {
    if (!text.trim()) return;
    const mine = ++turn.current;
    coach.hush();
    setAsked(text);
    setA(undefined);
    setDraft('');
    const r = await coach.route({ kind: 'text', text }, s.profile.lang, s.categories);
    if (mine !== turn.current) return;
    const next = answer(r.route, s, now());
    setA(next);
    void coach.speak(`${next.headline} ${next.after}. ${next.text}`, 'en-IN');
  };
  useEffect(() => {
    if (q) void ask(q);
    return () => {
      turn.current++;
      coach.hush();
    };
  }, [q]);
  const bar = a?.tone === 'saved' ? c.saved : a?.tone === 'low' ? c.low : c.ink;
  return (
    <Screen nav={false}>
      <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingLeft: 4 }}>
        <T size="h1" w="s" style={{ flex: 1 }}>Ask</T>
        <Tap accessibilityLabel="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" /></Tap>
      </View>
      <T w="s" style={{ fontSize: 24, lineHeight: 31, letterSpacing: -0.5, paddingHorizontal: 4, paddingVertical: 10 }}>{asked || 'What would you like to know about your money?'}</T>
      {asked ? (
        <Card style={{ padding: 20, minHeight: 150, justifyContent: 'center' }}>
          {a ? (
            <View accessibilityLiveRegion="polite">
              <T w="s" style={{ fontSize: 34, lineHeight: 41, letterSpacing: -1 }}>{a.headline}</T>
              {a.after ? <T color={c.sub}>{a.after}</T> : null}
              {a.after ? <View style={{ marginVertical: 18 }}><Bar height={6} fraction={a.fraction} color={bar} /></View> : <View style={{ height: 8 }} />}
              <T style={{ fontSize: 16, lineHeight: 23 }}>{a.text}</T>
            </View>
          ) : <T color={c.sub}>Checking your month</T>}
        </Card>
      ) : null}
      <T w="s" style={{ marginTop: 8, marginLeft: 4 }}>{asked ? 'You can also ask' : 'Try one of these'}</T>
      {ideas.filter((x) => x !== asked).map((x) => (
        <Tap key={x} onPress={() => void ask(x)} style={{ minHeight: 52, borderRadius: radius.card, backgroundColor: c.card, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
          <T w="m" style={{ flex: 1 }}>{x}</T><Icon name="next" size={18} color={c.sub} />
        </Tap>
      ))}
      <View style={{ flex: 1, minHeight: 20 }} />
      <View style={{ alignItems: 'center', gap: 14 }}>
        <Tap accessibilityLabel="Ask a sample question by voice" onPress={() => void ask(ideas[0])} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="mic" size={28} color="#fff" /></Tap>
        <T color={c.sub} style={{ fontSize: 14 }}>{coach.mode === 'mock' ? 'Sample voice question for now' : 'Speak in Hindi, English or Marathi'}</T>
        <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={() => void ask(draft)} placeholder="Or type here" placeholderTextColor={c.sub} accessibilityLabel="Type a question" returnKeyType="send" style={{ width: '100%', height: 48, borderWidth: 1, borderColor: c.line, borderRadius: radius.button, backgroundColor: c.card, paddingHorizontal: 16, fontFamily: font.r, fontSize: 16, color: c.ink }} />
      </View>
    </Screen>
  );
}
