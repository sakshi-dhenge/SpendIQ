import { useEffect, useRef, useState } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { current, idOf, type Book, type Fact, type Key, type Tell } from '../core/about.ts';
import type { Profile } from '../core/types.ts';
import { FactRow } from '../features/FactRow.tsx';
import { TellMe } from '../features/TellMe.tsx';
import { knowCopy } from '../i18n/know.ts';
import { useAbout } from '../state/about.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Button, Card, T, useReducedMotion } from '../ui/kit.tsx';
import { NightButton } from '../ui/night.tsx';
import { c, night } from '../ui/tokens.ts';

const ORDER: Key[] = ['goal', 'goalWhy', 'splits', 'payday', 'pay', 'bill'];
const rank = (f: Fact) => (ORDER.includes(f.key) ? ORDER.indexOf(f.key) : ORDER.length);
const UNDO_MS = 5000;

/** Everything the app holds about the person, where each thing came from, and a way to change it or take it out. */
export default function About() {
  const { profile, categories, demo } = useStore();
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
  const [gone, setGone] = useState<{ book: Book; forgotten: string[]; profile: Profile }>();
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
    setGone({ book, forgotten: useStore.getState().forgotten, profile });
    setOpen(undefined);
    remove(id);
  };
  const undo = () => {
    if (!gone) return;
    useStore.setState({ forgotten: gone.forgotten, profile: { ...useStore.getState().profile, rent: gone.profile.rent } });
    useAbout.setState({ book: gone.book });
    setGone(undefined);
  };
  const save = (x: Tell) => { tell([x], 'chose'); setOpen(undefined); };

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
        <View accessibilityLiveRegion="polite" style={{ minHeight: 54, borderRadius: 18, backgroundColor: night.bg, paddingLeft: 18, paddingRight: 6, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T color={night.ink} style={{ flex: 1 }}>{t.removed}</T>
          <NightButton label={t.undo} onPress={undo} />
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
      {group(t.told, told)}
      {group(t.noticed, noticed, t.nothingNoticed)}
    </Screen>
  );
}
