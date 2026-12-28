import { useEffect, useMemo, useRef, useState } from 'react';
import { converse, hear, type Shown } from '../ai/talk.ts';
import { waysAnswer } from '../brain/ways.ts';
import type { Tell } from '../core/about.ts';
import { answer, paidRow, type AskAnswer, type AskRoute } from '../core/ask.ts';
import { namesFromMail } from '../core/money.ts';
import { noteIn, type Note } from '../core/notes.ts';
import { replyLang } from '../core/replyLang.ts';
import type { Look, Screen } from '../core/screen.ts';
import { momentCopy } from '../i18n/moment.ts';
import { planCopy } from '../i18n/plan.ts';
import { shareCopy } from '../i18n/shared.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { coach } from '../services/coach.ts';
import { readScreen } from '../services/screenRead.ts';
import type { PickedFile } from '../services/types.ts';
import { useAbout } from '../state/about.ts';
import { useAI } from '../state/ai.ts';
import { useDid, world } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { useNotes } from '../state/notes.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { now, undoable, useStore } from '../state/store.ts';
import { useListen } from '../voice/useListen.ts';

/**
 * The picture comes at once when the phone is sure, and builds for about this long. The model's sentence is the one that is
 * shown and said if it arrives by then. Otherwise the phone's own is.
 */
const BEFORE_SPEAKING = 1800;
const STAND_IN_SPEAKS = 9000;

/** What the answers are worked out from. */
export function useLedger() {
  const ledger = useStore();
  const choices = useRepeatChoices((x) => x.choices);
  const watches = useJobs((x) => x.watches);
  const log = useDid((x) => x.log);
  return useMemo(() => ({ ...ledger, choices, watches, log }), [ledger, choices, watches, log]);
}

/** One answered question about money that was spent. The numbers are drawn from the payments each time, so they stay true. */
export type Turn = { n: number; heard: string; lang: ReturnType<typeof replyLang>; looks: Look[]; /** The sentence that was said. */ say: string };
type Clip = { file: PickedFile; levels: number[] };

/** One conversation with the coach: listening, thinking, and the answer it said aloud. */
export function useTalk(ideas: string[]) {
  const s = useLedger();
  const { lang, copy } = useCopy();
  const ai = useAI();
  const [asked, setAsked] = useState('');
  /** The answers about spending so far, the one on show last. */
  const [turns, setTurns] = useState<Turn[]>([]);
  /** Whether the last of `turns` is what is on show. */
  const [looking, setLooking] = useState(false);
  const [a, setA] = useState<AskAnswer>();
  /** A reply with nothing to draw: a greeting, a question back, or what a word means. */
  const [words, setWords] = useState('');
  /** What else they asked in the same breath. */
  const [also, setAlso] = useState<AskAnswer[]>([]);
  /** The last thing on the screen, so that "and tomorrow?" makes sense. */
  const last = useRef<Screen>(undefined);
  /** What was just done because they asked outright. */
  const [done, setDone] = useState<{ undo: () => void }>();
  /** What they said about themselves, which is kept, and the way back. */
  const [noted, setNoted] = useState<{ told: Tell[]; undo: () => void }>();
  /** A question for the shops, numbered so that asking the same thing again starts afresh. */
  const [shop, setShop] = useState<number>();
  /** They asked for prices along with something else, so that waits for one tap. */
  const [shopsToo, setShopsToo] = useState(false);
  /** What they just asked us to tell them later. */
  const [left, setLeft] = useState<Note>();
  /** The language of the last question, which its answer keeps. */
  const [reply, setReply] = useState(lang);
  const [draft, setDraft] = useState('');
  /** The field is open instead of the microphone. */
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  /** They asked something, or tapped the microphone, and haven't said yet whether Sarvam may help. */
  const [asksFirst, setAsksFirst] = useState(false);
  /** What they typed before they were asked. */
  const held = useRef<string>(undefined);
  const [note, setNote] = useState('');
  const live = coach.mode === 'live';
  const turn = useRef(0);
  const abort = useRef<AbortController>(undefined);
  const ear = useListen((o) => {
    if (typeof o === 'object') return void listenTo({ file: o.clip, levels: [...ear.levels.value] });
    setListening(false);
    setNote(o === 'blocked' ? momentCopy[lang].micOff : copy.ask.missed);
  });
  useEffect(() => () => { turn.current++; abort.current?.abort(); coach.hush(); }, []);

  const clear = () => {
    setNote('');
    setA(undefined);
    setWords('');
    setAlso([]);
    setLeft(undefined);
    setShopsToo(false);
    setDone(undefined);
    setNoted(undefined);
    setShop(undefined);
    setLooking(false);
    setAsksFirst(false);
  };
  /** Stops listening and speaking at once. What was said last stays. */
  const stop = () => {
    turn.current++;
    abort.current?.abort();
    ear.cancel();
    coach.hush();
    setListening(false);
    setThinking(false);
  };
  const start = (heard: string) => {
    stop();
    clear();
    setAsked(heard);
    setDraft('');
    setTyping(false);
    return turn.current;
  };
  const speak = (words: string, speaks: Turn['lang'], here?: boolean) => { if (words) void coach.speak(words, speaks, here || namesFromMail(words, useStore.getState().spends)); };

  /** Remembers what they said about themselves. */
  const keep = (told: Tell[] | undefined) => {
    if (!told?.length) return;
    const [{ book }, { goal, profile }] = [useAbout.getState(), useStore.getState()];
    useAbout.getState().tell(told, 'said');
    // A goal or salary also went to the main store. That goes back first, because the book listens to it.
    setNoted({ told, undo: () => { useStore.setState({ goal, profile }); useAbout.setState({ book }); setNoted(undefined); } });
  };
  /** Puts an answer on the page and does what they asked for. Returns what to say. */
  const respond = ({ heard, screen, say, told }: Shown, clip?: Clip): { words: string; /** Written under the picture as it is said. */ text?: string; speaks: Turn['lang']; here?: boolean } | undefined => {
    const mine = turn.current;
    setAsked(heard);
    const speaks = replyLang(heard, lang);
    setReply(speaks);
    const found = noteIn(heard, now(), s.categories);
    if (found) setLeft(useNotes.getState().leave(found.note, clip && { uri: clip.file.uri, levels: clip.levels }));
    // What is left of the sentence is read on the phone: the answer was for all of it.
    const seen = found ? readScreen(found.rest, undefined, s, now()).screen : screen;
    const looks = seen.looks.filter((x) => x.as !== 'route');
    const routes = seen.looks.flatMap((x): AskRoute[] => (x.as === 'route' ? [x.route] : []))
      // Adding a spend already says what its budget has left.
      .filter((x, i, all) => (x.kind === 'category_left' ? !all.some((y) => y.kind === 'log' && y.categoryId === x.categoryId) : true) && (x.kind === 'log' || all.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i));
    keep(told);
    const plain = !looks.length && routes.every((x) => x.kind === 'unknown');
    if (found && plain) return undefined;
    // What was on the screen stays what they are talking about, so the answer to a question back still fits.
    if (plain && (say.text || told?.length)) {
      setWords(say.text);
      return { words: say.aloud, speaks };
    }
    last.current = seen;
    if (looks.length) {
      setTurns((all) => [...all, { n: mine, heard, lang: speaks, looks, say: '' }].slice(-12));
      setLooking(true);
    }
    const [route, ...more] = routes;
    if (!route) return { words: say.aloud, text: say.text, speaks };
    if (route.kind === 'shop' && !looks.length) { setShop(mine); return undefined; }
    // What they paid goes in first, so that every answer already counts it.
    const undos = routes.flatMap((x, i): (() => void)[] => {
      if (x.kind !== 'log') return [];
      const row = paidRow(x, `said-${Date.now().toString(36)}-${i}`, clip ? 'voice' : 'manual', s.categories, now(), speaks);
      return [undoable(() => useStore.getState().importSpends([row]))];
    });
    const here = { ...s, spends: useStore.getState().spends };
    const answers = (x: AskRoute) => (x.kind === 'shop' ? [] : [(x.kind === 'talk' && x.about === 'save' && waysAnswer({ ...world(), spends: here.spends }, now(), speaks)) || answer(x, here, now(), speaks)]);
    const all = [route, ...more].flatMap(answers);
    setShopsToo(routes.some((x) => x.kind === 'shop'));
    if (looks.length) setAlso(all);
    else { setA(all[0]); setAlso(all.slice(1)); }
    const { doIt, undo, hush } = useDid.getState();
    // Every part that says it was done has to be done, not only the first.
    for (const { does, hush: about } of all) {
      if (does) { const id = doIt(does.about, does.steps); undos.push(() => undo(id)); }
      if (about) { hush(about); undos.push(() => hush(about, false)); }
    }
    if (undos.length) setDone({ undo: () => undos.reverse().forEach((u) => u()) });
    const aloud = (x: AskAnswer) => [x.after ? `${x.headline} ${x.after}.` : x.headline, x.text, ...(x.lines ?? [])].filter(Boolean).join(' ');
    return { words: [looks.length ? say.aloud : '', ...all.map(aloud)].filter(Boolean).join(' '), text: say.text, speaks, here: all.some((x) => x.here) };
  };

  const ask = async (heard: string, clip?: Clip) => {
    if (!heard.trim()) return;
    if (live && !useAI.getState().asked) {
      start(heard);
      held.current = heard;
      return setAsksFirst(true);
    }
    const mine = start(heard);
    useDid.getState().say('ask');
    setThinking(true);
    const over = new AbortController();
    abort.current = over;
    let next: ReturnType<typeof respond>;
    let shown = false;
    let spoken = false;
    let waits: ReturnType<typeof setTimeout> | undefined;
    const say = () => {
      clearTimeout(waits);
      if (spoken || mine !== turn.current || !next) return;
      spoken = true;
      const { text } = next;
      if (text) setTurns((all) => all.map((t) => (t.n === mine ? { ...t, say: text } : t)));
      speak(next.words, next.speaks, next.here);
    };
    await converse(heard, { ledger: s, lang, now: now(), last: last.current, ai: useAI.getState().on }, (x) => {
      if (mine !== turn.current) return;
      if (!shown) {
        shown = true;
        setThinking(false);
        next = respond(x, clip);
        waits = setTimeout(say, coach.standIn?.() ? STAND_IN_SPEAKS : BEFORE_SPEAKING);
        return;
      }
      keep(x.told);
      // The picture is already in front of them, so a second answer only brings its sentence, and only while nothing was said.
      if (spoken || !next || next.here || !x.say.aloud || x.screen.looks.some((l) => l.as === 'route')) return;
      next = { ...next, words: x.say.aloud, text: x.say.text };
      say();
    }, over.signal).catch(() => {});
    if (mine !== turn.current) return;
    setThinking(false);
    if (!shown) setNote(copy.ask.missed);
    say();
  };
  /** Turns a recording into words, and those into an answer. */
  const listenTo = async (clip: Clip) => {
    const mine = turn.current;
    setListening(false);
    setThinking(true);
    const heard = await hear(clip.file, lang).catch(() => '');
    if (mine !== turn.current) return;
    if (heard.trim()) return ask(heard.trim(), clip);
    setThinking(false);
    setNote(copy.ask.missed);
  };
  /** Prices for something another app handed us, which only ever goes to the shops. */
  const compare = (what?: string) => {
    const mine = start(what || shareCopy[lang].ask);
    useDid.getState().say('ask');
    last.current = undefined;
    if (what) setShop(mine);
  };
  const listen = () => {
    if (live && listening) return ear.finish();
    stop();
    clear();
    setTyping(false);
    if (live && !useAI.getState().on) return setAsksFirst(true);
    setListening(true);
    setAsked('');
    if (live) return void ear.start();
    const mine = turn.current;
    const idea = ideas.find((x) => x !== asked) ?? ideas[0];
    setAsked(idea);
    setTimeout(() => mine === turn.current && void ask(idea), 1500);
  };
  const type = () => { stop(); setAsksFirst(false); setTyping(true); };
  /** Goes on with what they were doing when they were asked. */
  const goOn = (instead: () => void) => { const heard = held.current; held.current = undefined; setAsksFirst(false); if (heard) void ask(heard); else instead(); };
  const turnOn = () => { ai.turnOn(); goOn(listen); };
  const notNow = () => { ai.notNow(); goOn(() => {}); };
  /** Goes back to the answer before this one. */
  const back = () => {
    const before = looking ? turns.slice(0, -1) : turns;
    const to = before.at(-1);
    if (!to) return;
    stop();
    clear();
    setTurns(before);
    setLooking(true);
    setAsked(to.heard);
    setReply(to.lang);
    last.current = { looks: to.looks };
  };

  const undone: AskAnswer = { headline: planCopy[reply].undone, after: '', fraction: 0, tone: 'plain', text: '' };
  const takeBack = () => {
    done?.undo();
    setDone(undefined);
    // A plan is still waiting for its answer, and a picture stays.
    if (a?.plan || looking) return setAlso([undone]);
    setA(undone);
    setAlso([]);
  };
  const forget = () => {
    if (left) useNotes.getState().remove(left.id);
    setLeft(undefined);
    if (!a && !looking) setA(undone);
  };
  const thenShops = () => { setShopsToo(false); setLooking(false); setShop(++turn.current); };

  const now_ = looking ? turns.at(-1) : undefined;
  return {
    asked, a, words, also, done: !!done, shop, shopsToo, left, reply, note, live, listening, thinking, typing, draft, setDraft, turn: turn.current, asksFirst, noted,
    /** The answer on show, and the one before it. */
    look: now_, before: looking ? turns.at(-2) : turns.at(-1),
    // A phone can take a moment to open the microphone, and words said before that would be lost.
    hearing: listening && (!live || ear.on),
    levels: live ? ear.levels : undefined,
    ask: (text: string) => void ask(text), compare, listen, type, stopTyping: () => setTyping(false), stop, back, takeBack, forget, thenShops, turnOn, notNow,
  };
}
export type Talk = ReturnType<typeof useTalk>;
