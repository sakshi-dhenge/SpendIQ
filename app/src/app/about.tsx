import { useEffect, useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fade } from '../ui/Fade.tsx';
import { current, idOf, type Fact, type Key, type Tell } from '../core/about.ts';
import { FactRow } from '../features/FactRow.tsx';
import { Listed, Quiet, Whisper } from '../features/Open.tsx';
import { fromLine, whenLine } from '../i18n/notes.ts';
import { planCopy } from '../i18n/plan.ts';
import { categoryWords } from '../i18n/words.ts';
import { TellMe } from '../features/TellMe.tsx';
import { knowCopy } from '../i18n/know.ts';
import { isOver } from '../core/notes.ts';
import { goalName } from '../core/money.ts';
import { useAbout } from '../state/about.ts';
import { useDid } from '../state/did.ts';
import { useNotes } from '../state/notes.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Button, Row, Section, T, useReducedMotion } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const ORDER: Key[] = ['goal', 'goalWhy', 'splits', 'payday', 'pay', 'bill'];
const rank = (f: Fact) => (ORDER.includes(f.key) ? ORDER.indexOf(f.key) : ORDER.length);
const UNDO_MS = 5000;

/** Everything the app holds about the person, where each thing came from, and a way to change it or take it out. */
export default function About() {
  const { profile, categories, demo, goal } = useStore();
  const { book, tell, remove } = useAbout();
  const { lang } = profile;
  const t = knowCopy[lang];
  const now = useNow();
  const still = useReducedMotion();
  const inset = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const [open, setOpen] = useState<string>();
  const [telling, setTelling] = useState(false);
  const [fresh, setFresh] = useState<string[]>([]);
  const [gone, setGone] = useState<{ back: () => void; said?: string }>();
  useEffect(() => {
    if (!gone) return;
    const id = setTimeout(() => setGone(undefined), UNDO_MS);
    return () => clearTimeout(id);
  }, [gone]);

  const facts = current(book, now);
  // What was just told comes first, where they are looking.
  const told = facts.filter((f) => f.from !== 'noticed').sort((a, b) => Number(fresh.includes(idOf(b))) - Number(fresh.includes(idOf(a))) || rank(a) - rank(b));
  const noticed = facts.filter((f) => f.from === 'noticed');

  const drop = (id: string) => {
    setOpen(undefined);
    setGone({ back: remove(id) });
  };
  const undo = () => {
    gone?.back();
    setGone(undefined);
  };
  const save = (x: Tell) => { tell([x], 'chose'); setOpen(undefined); };

  // What they asked for by voice: words to hear later, and subjects to leave alone.
  const say = planCopy[lang].asked;
  const notes = useNotes((s) => s.notes).filter((n) => !isOver(n, now));
  const hushed = useDid((s) => s.quiet).flatMap((about) => {
    const budget = categories.find((x) => x.id === about);
    const name = budget ? categoryWords(lang, budget).name : about === 'goal' ? goalName(goal) : undefined;
    return name ? [{ about, name }] : [];
  });
  const asked = [
    ...notes.map((n) => ({
      id: n.id, title: `“${n.words}”`, note: `${whenLine(n, categories.find((x) => x.id === n.categoryId) ?? categories[0], lang, now)}\n${fromLine(new Date(n.at), lang, now)}`, label: t.remove,
      press: () => { useNotes.getState().remove(n.id); setGone({ back: () => useNotes.getState().restore(n) }); },
    })),
    ...hushed.map(({ about, name }) => ({
      id: about, title: say.quiet(name), note: '', label: say.again,
      press: () => { const { hush } = useDid.getState(); hush(about, false); setGone({ back: () => hush(about), said: say.back(name) }); },
    })),
  ];

  const group = (title: string, list: Fact[], empty?: string) =>
    list.length || empty ? (
      <Section label={title}>
        <Listed items={list.map((f, i) => {
          const id = idOf(f);
          return { key: id, node: <FactRow f={f} first={!i} open={open === id} fresh={fresh.includes(id)} still={still} lang={lang} categories={categories} onOpen={() => setOpen(open === id ? undefined : id)} onSave={save} onRemove={drop} /> };
        })} />
        {list.length ? null : <T size="small" color={c.sub} style={{ paddingVertical: 12 }}>{empty}</T>}
      </Section>
    ) : null;

  // The bar is white and has its own line, so the list passes under it without showing through.
  const pinned = telling && !gone ? undefined : (
    <View style={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(inset.bottom, 16), backgroundColor: c.page }}>
      <Fade />
      {gone ? (
        <View accessibilityLiveRegion="polite" style={{ minHeight: 56, borderRadius: 19, backgroundColor: c.card, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T style={{ flex: 1, paddingVertical: 8 }}>{gone.said ?? t.removed}</T>
          <Quiet label={t.undo} onPress={undo} />
        </View>
      ) : (
        <Button icon="mic" label={t.tell.button} onPress={() => { setOpen(undefined); setFresh([]); setTelling(true); scroll.current?.scrollTo({ y: 0, animated: !still }); }} />
      )}
    </View>
  );
  return (
    <Screen title={t.title} back pinned={pinned} scroll={scroll}>
      <T size="small" color={c.sub}>{t.sub}</T>
      {telling ? <View style={{ marginHorizontal: -8, paddingTop: 6 }}><TellMe onNoted={setFresh} onClose={() => setTelling(false)} /></View> : null}
      {asked.length && !telling ? (
        <Section label={say.title}>
          <Listed items={asked.map((x, i) => ({
            key: x.id,
            node: <Row first={!i} title={x.title} note={x.note || undefined} right={<Quiet label={x.label} said={`${x.label}, ${x.title}`} onPress={x.press} />} />,
          }))} />
        </Section>
      ) : null}
      {/* What it worked out on its own is the part they can't see anywhere else, so it leads once there is any. */}
      {noticed.length && !telling && !fresh.length ? group(t.noticed, noticed) : null}
      {group(t.told, told)}
      {noticed.length && !telling && !fresh.length ? null : group(t.noticed, noticed, t.nothingNoticed)}
      {demo ? <Whisper>{t.sample}</Whisper> : null}
    </Screen>
  );
}
