import { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { idOf, type Book, type Tell } from '../core/about.ts';
import { readAnything } from '../core/aboutTell.ts';
import type { Goal, Profile } from '../core/types.ts';
import { factLine } from '../i18n/about.ts';
import { knowCopy } from '../i18n/know.ts';
import { Strip } from '../moment/Strip.tsx';
import { coach } from '../services/coach.ts';
import type { Said } from '../services/types.ts';
import { useAbout } from '../state/about.ts';
import { now, useStore } from '../state/store.ts';
import { noOutline, T, useReducedMotion } from '../ui/kit.tsx';
import { NightButton, Rise } from '../ui/night.tsx';
import { deva, font, night } from '../ui/tokens.ts';
import { useListen } from '../voice/useListen.ts';
import { DarkCard, DarkRow, DarkTitle } from './Dark.tsx';

type Step = { s: 'listen' } | { s: 'think'; heard?: string } | { s: 'type'; note?: string } | { s: 'missed'; heard: string } | { s: 'noted'; ids: string[]; before: { book: Book; goal: Goal; profile: Profile } };
const live = coach.mode === 'live';

/** One new fact, said or typed. The rules on this phone read it, and nothing is kept from a sentence they can't place. */
export function TellMe({ onNoted, onClose }: { onNoted: (ids: string[]) => void; onClose: () => void }) {
  const { profile: { lang }, categories, demo } = useStore();
  const { book } = useAbout();
  const t = knowCopy[lang].tell;
  const still = useReducedMotion();
  // Without a server there is no one to hear them. The sample voice must not put made-up words in a real person's page.
  const canTalk = live || demo;
  const [step, setStep] = useState<Step>(canTalk ? { s: 'listen' } : { s: 'type' });
  const [draft, setDraft] = useState('');
  const [width, setWidth] = useState(0);
  const [words, setWords] = useState(0);
  const turn = useRef(0);

  const take = (heard: string) => {
    const told: Tell[] = readAnything(heard, now(), categories.find((c) => c.icon === 'groceries')?.id);
    if (!told.length) return setStep({ s: 'missed', heard });
    const about = useAbout.getState();
    const { goal, profile } = useStore.getState();
    about.tell(told, 'said');
    setStep({ s: 'noted', ids: told.map(idOf), before: { book: about.book, goal, profile } });
    onNoted(told.map(idOf));
  };
  const hear = async (said: Said) => {
    const mine = ++turn.current;
    setStep({ s: 'think' });
    const heard = await coach.route(said, lang, categories).then((r) => r.heard.trim(), () => '');
    if (mine !== turn.current) return;
    if (heard) take(heard);
    else setStep({ s: 'type', note: t.silent });
  };
  const ear = useListen((o) => (typeof o === 'object' ? void hear({ kind: 'audio', file: o.clip }) : setStep({ s: 'type', note: o === 'blocked' ? t.micOff : t.silent })));
  const sample = t.sample.split(' ');

  useEffect(() => {
    if (step.s !== 'listen') return;
    if (live) return void ear.start();
    setWords(0);
    const id = setInterval(() => setWords((n) => Math.min(n + 1, sample.length)), 380);
    return () => clearInterval(id);
  }, [step.s]);
  useEffect(() => () => { turn.current++; }, []);

  const listen = () => { turn.current++; setStep({ s: 'listen' }); };
  const type = () => { turn.current++; ear.cancel(); setDraft(''); setStep({ s: 'type' }); };
  const close = () => { turn.current++; ear.cancel(); onClose(); };
  const send = () => { if (draft.trim()) take(draft.trim()); };
  // A new goal or salary also went to the main store. That goes back first, because the book listens to it.
  const undo = ({ book, ...main }: { book: Book; goal: Goal; profile: Profile }) => { useStore.setState(main); useAbout.setState({ book }); close(); };
  const two = (a: [string, () => void], b: [string, () => void]) => <DarkRow><NightButton flex={1} label={a[0]} onPress={a[1]} /><NightButton flex={1} label={b[0]} kind="light" onPress={b[1]} /></DarkRow>;
  const quiet = (s: string) => <T size="small" color={night.sub}>{s}</T>;

  const noted = step.s === 'noted' ? book.facts.filter((f) => step.ids.includes(idOf(f))) : [];
  const listening = step.s === 'listen' || step.s === 'think';
  return (
    <DarkCard>
      {listening ? (
        <>
          {quiet(step.s === 'think' ? t.thinking : live ? (ear.on ? t.listening : t.thinking) : t.sampleVoice)}
          {/* The sentence they will read is already there, so the card doesn't grow with each word. */}
          <View style={{ minHeight: 30 }}>{live ? null : <DarkTitle>{sample.slice(0, words).join(' ') || ' '}</DarkTitle>}</View>
          <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ minHeight: 44 }}>
            {width ? <Strip mode={{ m: step.s === 'think' ? 'think' : 'voice' }} width={width} levels={live ? ear.levels : undefined} still={still} /> : null}
          </View>
          {step.s === 'think' ? <DarkRow><NightButton flex={1} label={t.cancel} onPress={close} /></DarkRow> : two([t.type, type], [t.done, live ? ear.finish : () => take(t.sample)])}
        </>
      ) : step.s === 'noted' ? (
        <Rise still={still}>
          <View style={{ gap: 14 }}>
            {quiet(t.noted)}
            {noted.map((f) => (
              <View key={idOf(f)} style={{ gap: 6 }}>
                <DarkTitle>{factLine(f, lang, categories)}</DarkTitle>
                <T color={night.sub}>{knowCopy[lang].use[f.key]}</T>
              </View>
            ))}
            {two([knowCopy[lang].undo, () => undo(step.before)], [t.good, close])}
          </View>
        </Rise>
      ) : step.s === 'missed' ? (
        <Rise still={still}>
          <View style={{ gap: 14 }}>
            <DarkTitle>{`“${step.heard}”`}</DarkTitle>
            <T color={night.sub}>{t.missed}</T>
            {two([t.cancel, close], [t.type, type])}
          </View>
        </Rise>
      ) : (
        <>
          <DarkTitle>{t.ask}</DarkTitle>
          {step.note ? <T color={night.sub}>{step.note}</T> : null}
          <TextInput
            accessibilityLabel={t.ask} autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={send} returnKeyType="done" placeholder={t.hint} placeholderTextColor="#7d8581" maxLength={160}
            style={[{ minHeight: 48, borderBottomWidth: 1.5, borderColor: night.idle, color: night.ink, fontSize: 18, fontFamily: lang === 'en-IN' ? font.m : deva.m }, noOutline]}
          />
          {two(canTalk ? [t.speak, listen] : [t.cancel, close], [t.done, send])}
        </>
      )}
    </DarkCard>
  );
}
