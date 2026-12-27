import { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { readAnswer, settle, type Heard } from '../../core/aboutAnswer.ts';
import type { Lang } from '../../core/types.ts';
import { startCopy } from '../../i18n/start.ts';
import { coach } from '../../services/coach.ts';
import type { Said } from '../../services/types.ts';
import { noOutline } from '../../ui/kit.tsx';
import { NightButton } from '../../ui/night.tsx';
import { c, deva, font } from '../../ui/tokens.ts';
import { useListen } from '../../voice/useListen.ts';
import { Big, Small, type CoachView } from '../Coach.tsx';

type State = { s: 'rest' } | { s: 'talk' } | { s: 'type'; note?: string } | { s: 'think'; words?: string };

/** The sample voice is only for the sample month. Here it would put made-up facts into a real person's record. */
export const canTalk = coach.mode === 'live';

/** Read on the phone. A bare "55,000" answers the question about pay, which otherwise needs the word for it. */
export function readTyped(asked: 'goal' | 'money', words: string): Heard {
  const heard = readAnswer(asked, words, new Date());
  return asked === 'money' && !heard.told.length ? readAnswer(asked, `salary ${words}`, new Date()) : heard;
}

/** One answer, spoken or typed, read into facts. `onHeard` gets them, and may find that nothing was understood. */
export function useAnswer(asked: 'goal' | 'money', lang: Lang, onHeard: (h: Heard) => void) {
  const [state, setState] = useState<State>({ s: 'rest' });
  const [draft, setDraft] = useState('');
  const t = startCopy[lang];
  const turn = useRef(0);
  const heard = useRef(onHeard);
  heard.current = onHeard;
  useEffect(() => () => { turn.current++; }, []);

  const type = (note?: string) => { setDraft(''); setState({ s: 'type', note }); };
  const say = async (said: Said) => {
    const mine = ++turn.current;
    const words = said.kind === 'text' ? said.text.trim() : undefined;
    const offline = words ? readTyped(asked, words) : undefined;
    // Words our own reader understood in full need no model.
    if (!offline?.complete) {
      setState({ s: 'think', words });
      const answer = await coach.answer(said, lang, asked).catch(() => undefined);
      if (mine !== turn.current) return;
      if (!answer && !offline) return type(t.missed);
      setState({ s: 'rest' });
      return heard.current(answer ? settle(asked, answer, new Date()) : offline!);
    }
    setState({ s: 'rest' });
    heard.current(offline);
  };
  const ear = useListen((o) => (typeof o === 'object' ? void say({ kind: 'audio', file: o.clip }) : type(o === 'blocked' ? t.micOff : t.missed)));
  const rest = () => { turn.current++; ear.cancel(); setState({ s: 'rest' }); };
  const talk = () => { turn.current++; setState({ s: 'talk' }); void ear.start(); };
  const send = () => (draft.trim() ? void say({ kind: 'text', text: draft }) : rest());

  /** What the coach shows while they are answering, or nothing when it is the step's turn. */
  const card = (line: string | undefined, question: string, hint: string): { card: CoachView & { at: string }; actions?: React.ReactNode } | undefined => {
    if (state.s === 'talk') return {
      card: { at: 'talk', line: [t.listening], title: <Big>{question}</Big>, strip: { m: 'voice' }, levels: ear.levels },
      actions: <Pair><NightButton flex={1} label={t.type} onPress={() => { ear.cancel(); type(); }} /><NightButton flex={1} kind="light" label={t.done} onPress={ear.finish} /></Pair>,
    };
    if (state.s === 'think') return { card: { at: 'think', line: [t.thinking], title: state.words ? <Big>{state.words}</Big> : undefined, strip: { m: 'think' } } };
    // The keyboard covers the bottom, so here the buttons stay beside the field.
    if (state.s === 'type') return { card: {
      at: 'type', line: line ? [line] : undefined, title: <Big>{question}</Big>,
      below: (
        <>
          {state.note ? <Small>{state.note}</Small> : null}
          <TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={send} maxLength={300} multiline submitBehavior="blurAndSubmit" blurOnSubmit returnKeyType="done" placeholder={hint} placeholderTextColor={c.faint} accessibilityLabel={question} style={[{ minHeight: 56, paddingTop: 16, paddingBottom: 16, borderRadius: 28, backgroundColor: c.page, borderWidth: 1, borderColor: c.edge, color: c.ink, paddingHorizontal: 20, fontSize: 16, fontFamily: lang === 'en-IN' ? font.m : deva.m }, noOutline]} />
          <Pair><NightButton flex={1} label={t.back} onPress={rest} /><NightButton flex={1} kind="light" label={t.done} onPress={send} /></Pair>
        </>
      ),
    } };
    return undefined;
  };
  /** Type and Speak, or Type alone where there is no voice to hear them. */
  const ways = canTalk
    ? <Pair><NightButton flex={1} label={t.type} onPress={() => type()} /><NightButton flex={1} kind="light" icon="mic" label={t.speak} onPress={talk} /></Pair>
    : <NightButton kind="light" label={t.type} onPress={() => type()} />;
  const again = <NightButton flex={1} label={canTalk ? t.again : t.retype} onPress={() => (canTalk ? talk() : type())} />;
  return { card, ways, again, rest, busy: state.s !== 'rest', draft: state.s === 'type' ? draft : '' };
}

export const Pair = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View>;
