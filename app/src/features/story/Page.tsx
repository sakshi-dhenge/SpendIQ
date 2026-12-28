import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PixelRatio, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { storyOf, type Part, type Story } from '../../brain/story.ts';
import { monthName } from '../../core/format.ts';
import { wayKey, type Way } from '../../brain/ways.ts';
import { wide, type Placed, type PlacedMark } from '../../core/marks.ts';
import { categoryState } from '../../core/money.ts';
import { REST } from '../../core/screen.ts';
import { storyCopy } from '../../i18n/story.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { waysCopy, wayWords } from '../../i18n/ways.ts';
import { categoryWords } from '../../i18n/words.ts';
import { coach } from '../../services/coach.ts';
import { useDid, world } from '../../state/did.ts';
import { andBack, justDid } from '../../state/justDid.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Button, Round, T, useReducedMotion } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { c, EDGE, TEXT } from '../../ui/tokens.ts';
import { Sky } from '../Sky.tsx';
import { useSky } from '../sky.ts';
import { useRepeatFacts } from '../useRepeatFacts.ts';
import { lay } from './lay.ts';
import { Marks } from './Marks.tsx';
import { paintFor } from './paint.ts';
import { askStoryWords, useStoryLines } from './words.ts';

/** The marks have two fifths of the page, within these, and stand as low on it as their names allow. */
const MARKS = { part: 0.4, least: 200, most: 360 };
/** Under the marks: their names. */
const NAMES = 36;
/** The two buttons of the last part take this much of the marks' room, so the page keeps its shape. */
const BUTTONS = 136;
/** From the top of the page to where a sentence may start, under the lines and the two round buttons. */
const BAR = 72;
const LINE = 3;
/** Read in silence, a sentence stays long enough to be read twice. Said aloud, this is only a guess until the voice ends. */
const readTwice = (text: string) => Math.max(5000, text.split(/\s+/).length * 520 + 1200);
const spoken = (text: string) => text.split(/\s+/).length * 400 + 1800;
/** Shorter than this, nothing was really said. */
const NO_VOICE = 1200;
const AFTER = 700;

/** One thin line for each part. The one being told fills as it plays. */
function Line({ p, state }: { p: SharedValue<number>; state: 'done' | 'now' | 'next' }) {
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: state === 'done' ? 1 : state === 'now' ? p.value : 0 }] }), [state]);
  return (
    <View style={{ flex: 1, height: LINE, borderRadius: LINE / 2, backgroundColor: c.panel, overflow: 'hidden' }}>
      <Animated.View style={[{ flex: 1, borderRadius: LINE / 2, backgroundColor: c.ink, transformOrigin: [0, 0, 0] }, fill]} />
    </View>
  );
}

/** What the last part offers to do, as `app/ways.tsx` does for the same way: lower the budget while it has that much, or go and see. */
function useAct(way: Way | undefined, now: Date, leave: () => void): { label: string; run: () => void } | undefined {
  const s = useStore();
  const { lang } = useCopy();
  if (!way) return undefined;
  const say = waysCopy[lang];
  const k = s.categories.find((x) => x.id === way.budget);
  if (k && categoryState(k, s.spends, now).left >= way.saves) {
    const words = categoryWords(lang, k);
    const key = wayKey(way.id, now);
    return { label: say.lower(words, way.saves), run: () => {
      useDid.getState().say(key);
      const undo = andBack(useStore, () => s.resize(k.id, -way.saves));
      justDid(say.lowered(words, k.limit - way.saves), () => { undo(); useDid.setState((x) => { const { [key]: _, ...said } = x.said; return { said }; }); });
      leave();
    } };
  }
  return { label: way.charge ? say.go : way.kind === 'twice' ? say.plans : way.kind === 'card' ? say.theCard : say.see, run: () => router.replace((way.charge ? '/ways' : way.go) as Href) };
}

/** A sentence with its amounts in semibold. */
const wordsOf = (line: string) => line.split(/(₹\s?[\d,]+)/).filter(Boolean).map((text) => ({ text, bold: text.startsWith('₹') }));

/**
 * A month told in half a minute: one sentence at a time, said aloud, while their own payments move to show it. Tap the right
 * side for the next sentence and the left for the one before, and hold to pause. It ends on the last one and stays there.
 */
export default function StoryPage() {
  const { back: asked } = useLocalSearchParams<{ back?: string }>();
  const back = Math.max(0, Math.round(Number(asked)) || 0);
  const { lang } = useCopy();
  const say = storyCopy[lang];
  const now = useNow();
  const repeats = useRepeatFacts(now);
  const inset = useSafeAreaInsets();
  const sky = useSky();
  const still = useReducedMotion();
  // It is told as it was when it opened: a payment arriving in the middle doesn't change a sentence under their eyes.
  const [story] = useState<Story | undefined>(() => storyOf({ ...world(), ...repeats }, now, back, lang));
  const [ledger] = useState(() => { const { spends, categories } = useStore.getState(); return { spends, categories }; });
  const warm = useStoryLines(story, lang);
  const shown = useRef<string[]>([]);
  const [page, setPage] = useState<{ width: number; height: number }>();
  const [i, setI] = useState(0);
  const [sound, setSound] = useState(true);
  /** The first sentence, from its start once more. */
  const [again, setAgain] = useState(0);
  const p = useSharedValue(0);
  const seen = useSharedValue(still ? 1 : 0);
  const leave = () => { coach.hush(); if (router.canGoBack()) router.back(); else router.replace('/'); };

  const parts = story?.parts ?? [];
  const part: Part | undefined = parts[i];
  // A warmer line that comes in late is used from the next sentence on.
  const line = part ? (shown.current[i] ??= warm[i]) : '';
  useEffect(() => { if (!story) leave(); else void askStoryWords(story, lang, true); }, [story]);
  useEffect(() => { seen.value = withTiming(1, { duration: still ? 0 : 260 }); }, [seen, still]);

  const run = useRef({ turn: 0, timer: undefined as ReturnType<typeof setTimeout> | undefined, ends: 0, left: 0, held: false, voice: true, over: false });
  const last = i >= parts.length - 1;
  const next = () => setI((n) => Math.min(n + 1, parts.length - 1));
  const play = (ms: number) => {
    const r = run.current;
    clearTimeout(r.timer);
    [r.left, r.ends, r.over] = [ms, Date.now() + ms, false];
    p.value = withTiming(1, { duration: ms, easing: Easing.linear });
    r.timer = setTimeout(() => { r.over = true; if (r.voice) next(); }, ms);
  };
  useEffect(() => {
    if (!line || !page) return;
    const r = run.current;
    const mine = ++r.turn;
    const began = Date.now();
    const quiet = readTwice(line);
    p.value = 0;
    r.held = false;
    r.voice = !sound;
    play(sound ? spoken(line) : quiet);
    if (sound) void coach.speak(line, lang).catch(() => {}).then(() => {
      if (mine !== r.turn) return;
      r.voice = true;
      const took = Date.now() - began;
      // Sound that is off, fails or has no voice here ends at once, and then the sentence is timed by its length.
      const rest = took < NO_VOICE ? Math.max(AFTER, quiet - took) : AFTER;
      if (r.held) r.left = rest; else play(r.over ? AFTER : took < NO_VOICE ? rest : Math.min(rest, Math.max(0, r.ends - Date.now())) || AFTER);
    });
    else coach.hush();
    return () => { r.turn++; clearTimeout(r.timer); cancelAnimation(p); };
  }, [i, sound, again, !page]);
  useEffect(() => () => coach.hush(), []);

  const hold = () => { const r = run.current; r.held = true; clearTimeout(r.timer); r.left = Math.max(AFTER, r.ends - Date.now()); cancelAnimation(p); };
  const letGo = () => { const r = run.current; if (!r.held) return; r.held = false; play(r.left); };
  const tap = (x: number) => { if (page && x < page.width * 0.32) { if (i) setI(i - 1); else setAgain((n) => n + 1); } else if (!last) next(); };

  const width = page ? page.width - TEXT * 2 : 0;
  const high = page ? Math.round(Math.min(MARKS.most, Math.max(MARKS.least, page.height * MARKS.part))) : 0;
  const text = 14 * Math.min(1.2, PixelRatio.getFontScale());
  // Where the last part has buttons, its picture ends above them and reaches as high as the others.
  const placed = useMemo<Placed[]>(() => (width ? parts.map((x) => lay(x.picture, { width, height: high - (x.way ? BUTTONS : 0), text })) : []), [story, width, high, text]);
  const paint = useMemo(() => {
    if (!part || !placed[i]) return undefined;
    const of = paintFor(part, ledger);
    const rest = new Set(part.picture.lanes.flatMap((l) => l.groups.filter((g) => g.key === REST).flatMap((g) => g.marks.flatMap((m) => m.ids))));
    return (m: PlacedMark) => of(m, m.ids.some((id) => rest.has(id)));
  }, [part, placed, i, ledger]);
  const act = useAct(last ? part?.way : undefined, now, leave);
  const appear = useAnimatedStyle(() => ({ opacity: seen.value }));
  if (!story || !part) return <View style={{ flex: 1, backgroundColor: c.page }} />;
  const title = part.way ? wayWords(part.way, lang).title : '';
  const above = Math.max(inset.top, 12) + BAR;
  const marksTop = page ? page.height - Math.max(inset.bottom, 12) - NAMES - high : 0;
  const room = Math.max(0, marksTop - above - 24);
  // At its usual size unless that needs more lines than there is room for.
  const plan = say.plan(monthName(new Date(story.at.getFullYear(), story.at.getMonth() + 1, 1), lang));
  const deva = /[\u0900-\u097F]/.test(line);
  const fitsLarge = !width || Math.ceil(wide(line, deva ? 35 : 32) / width) * (deva ? 49 : 40) <= room;

  return (
    <View style={{ flex: 1, backgroundColor: c.page }} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (width !== page?.width || height !== page?.height) setPage({ width, height }); }}>
      <Sky part={sky.part} />
      <Pressable accessibilityLabel={say.part(i + 1, parts.length)} accessibilityHint={say.hint} delayLongPress={240} onPress={(e) => tap(e.nativeEvent.pageX)} onLongPress={hold} onPressOut={letGo} style={StyleSheet.absoluteFill} />
      <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, appear]}>
        <View pointerEvents="box-none" style={{ paddingTop: Math.max(inset.top, 12) + 4, paddingHorizontal: TEXT }}>
          <View pointerEvents="none" style={{ flexDirection: 'row', gap: 4 }}>
            {parts.map((x, n) => <Line key={x.is} p={p} state={n < i ? 'done' : n === i ? 'now' : 'next'} />)}
          </View>
          <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingTop: 12, marginRight: -EDGE }}>
            <Round icon="sound" label={say.sound(sound)} state={{ selected: sound }} fill={c.panel} color={sound ? c.ink : c.faint} onPress={() => setSound(!sound)} />
            <Round icon="close" label={say.close} fill={c.panel} onPress={leave} />
          </View>
        </View>
        {page ? (
          <>
            <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: TEXT, right: TEXT, top: above, height: room, justifyContent: 'flex-end' }}>
              <Rise key={i} still={still}><T size={fitsLarge ? 'title' : 'h1'} w="m" accessibilityRole="header" words={wordsOf(line)} /></Rise>
            </View>
            <View pointerEvents="none" style={{ position: 'absolute', left: TEXT, top: marksTop }}>
              {paint && placed[i] ? <Marks at={`${i}`} placed={placed[i]} width={width} height={high} paint={paint} said={line} still={still} notes={parts[i].notes} /> : null}
            </View>
            {act ? (
              <View pointerEvents="box-none" style={{ position: 'absolute', left: TEXT - 4, right: TEXT - 4, bottom: Math.max(inset.bottom, 12) }}>
                <Rise still={still} gap={8} wait={900}>
                  <Button label={act.label} onPress={act.run} />
                  <Button kind="soft" icon="message" label={story.back ? say.ask : plan.label} onPress={() => router.replace({ pathname: '/ask', params: { q: story.back ? say.question(title) : plan.ask } })} />
                </Rise>
              </View>
            ) : null}
          </>
        ) : null}
      </Animated.View>
    </View>
  );
}
