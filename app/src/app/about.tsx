import { useEffect, useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { current, idOf, type Fact, type Key, type Tell } from '../core/about.ts';
import { AskButton } from '../features/AskCard.tsx';
import { FactRow } from '../features/FactRow.tsx';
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
import { Button, Card, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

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
      <View style={{ gap: 10, paddingTop: 10 }}>
        <T color={c.sub} accessibilityRole="header" style={{ fontSize: 14, paddingHorizontal: 6 }}>{title}</T>
        <Card>
          {list.map((f, i) => {
            const id = idOf(f);
            return <FactRow key={id} f={f} first={!i} open={open === id} fresh={fresh.includes(id)} still={still} lang={lang} categories={categories} onOpen={() => setOpen(open === id ? undefined : id)} onSave={save} onRemove={drop} />;
          })}
          {list.length ? null : <T color={c.sub} style={{ padding: 18 }}>{empty}</T>}
        </Card>
      </View>
    ) : null;

  const pinned = telling && !gone ? undefined : (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(inset.bottom, 14), gap: 8 }}>
      {gone ? (
        <View accessibilityLiveRegion="polite" style={{ minHeight: 54, borderRadius: 18, backgroundColor: c.card, boxShadow: '0 3px 14px rgba(17,20,19,.10)', paddingLeft: 18, paddingRight: 6, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T style={{ flex: 1 }}>{gone.said ?? t.removed}</T>
          <AskButton label={t.undo} onPress={undo} />
        </View>
      ) : (
        <Button icon="mic" label={t.tell.button} onPress={() => { setOpen(undefined); setFresh([]); setTelling(true); scroll.current?.scrollTo({ y: 0, animated: !still }); }} />
      )}
    </View>
  );
  return (
    <Screen title={t.title} back nav={false} pinned={pinned} scroll={scroll}>
      <View style={{ paddingHorizontal: 6, gap: 4 }}>
        <T color={c.sub}>{t.sub}</T>
        {demo ? <T color={c.sub}>{t.sample}</T> : null}
      </View>
      {telling ? <TellMe onNoted={setFresh} onClose={() => setTelling(false)} /> : null}
      {asked.length && !telling ? (
        <View style={{ gap: 10, paddingTop: 10 }}>
          <T color={c.sub} accessibilityRole="header" style={{ fontSize: 14, paddingHorizontal: 6 }}>{say.title}</T>
          <Card>
            {asked.map((x, i) => (
              <View key={x.id} style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 18, paddingRight: 10, paddingVertical: 11 }}>
                <View style={{ flex: 1, gap: 3 }}>
                  <T w="s" style={{ fontSize: 16, lineHeight: 22 }}>{x.title}</T>
                  {x.note ? <T size="small" color={c.sub}>{x.note}</T> : null}
                </View>
                <Tap accessibilityLabel={`${x.label}, ${x.title}`} onPress={x.press} style={{ minHeight: 44, borderRadius: radius.button, backgroundColor: c.page, justifyContent: 'center', paddingHorizontal: 14 }}><T w="s">{x.label}</T></Tap>
              </View>
            ))}
          </Card>
        </View>
      ) : null}
      {/* What it worked out on its own is the part they can't see anywhere else, so it leads once there is any. */}
      {noticed.length && !telling && !fresh.length ? group(t.noticed, noticed) : null}
      {group(t.told, told)}
      {noticed.length && !telling && !fresh.length ? null : group(t.noticed, noticed, t.nothingNoticed)}
    </Screen>
  );
}
