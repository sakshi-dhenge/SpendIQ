import { useEffect, useMemo, useRef, useState } from 'react';
import { waysAnswer } from '../brain/ways.ts';
import { answer, paidRow, type AskAnswer, type AskRoute } from '../core/ask.ts';
import { namesFromMail } from '../core/money.ts';
import { noteIn, type Note } from '../core/notes.ts';
import { replyLang } from '../core/replyLang.ts';
import { momentCopy } from '../i18n/moment.ts';
import { planCopy } from '../i18n/plan.ts';
import { shareCopy } from '../i18n/shared.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { coach } from '../services/coach.ts';
import { routesOffline, settle } from '../services/route.ts';
import type { Asked, Said } from '../services/types.ts';
import { useDid, world } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { useNotes } from '../state/notes.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { now, undoable, useStore } from '../state/store.ts';
import { useListen } from '../voice/useListen.ts';

/** Something that is understood and not answered yet. */
export type Heard = { said: Said; read: Asked; /** What the microphone heard, for drawing a note. */ levels?: number[]; /** What was asked before it. */ last?: AskRoute };

let carried: Heard | undefined;
/** Takes a question to the page that has room for its answer, so it is never sent twice. */
export const carry = (h: Heard) => { carried = h; };
export const carriedFor = (q?: string) => { const h = carried; carried = undefined; return h?.read.heard === q ? h : undefined; };

/** What the answers are worked out from. */
export function useLedger() {
  const ledger = useStore();
  const choices = useRepeatChoices((x) => x.choices);
  const watches = useJobs((x) => x.watches);
  const log = useDid((x) => x.log);
  return useMemo(() => ({ ...ledger, choices, watches, log }), [ledger, choices, watches, log]);
}

/**
 * One conversation with the coach: listening, thinking, and the answer it said aloud. The whole page and the sky on Home
 * both use it. `roomier` takes the answers that need more than a few lines: a plan, a note, or prices.
 */
export function useTalk(ideas: string[], roomier?: (h: Heard) => void) {
  const s = useLedger();
  const { lang, copy } = useCopy();
  const [asked, setAsked] = useState('');
  const [a, setA] = useState<AskAnswer>();
  /** What else they asked in the same breath. */
  const [also, setAlso] = useState<AskAnswer[]>([]);
  /** The last thing asked, so that "and tomorrow?" makes sense. */
  const last = useRef<AskRoute>(undefined);
  /** What was just done because they asked outright. */
  const [done, setDone] = useState<{ undo: () => void }>();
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
  const [note, setNote] = useState('');
  const live = coach.mode === 'live';
  const turn = useRef(0);
  /** Whether anything has been said here since it was last at rest. */
  const begun = useRef(false);
  const ear = useListen((o) => {
    if (typeof o === 'object') return void ask({ kind: 'audio', file: o.clip });
    setListening(false);
    setNote(o === 'blocked' ? momentCopy[lang].micOff : copy.ask.missed);
  });
  useEffect(() => () => { turn.current++; coach.hush(); }, []);

  const clear = () => {
    setNote('');
    setA(undefined);
    setAlso([]);
    setLeft(undefined);
    setShopsToo(false);
    setDone(undefined);
    setShop(undefined);
  };
  /** Stops listening and speaking at once. What was said last stays. */
  const stop = () => {
    begun.current = true;
    turn.current++;
    ear.cancel();
    coach.hush();
    setListening(false);
    setThinking(false);
  };
  const start = (said: Said) => {
    stop();
    clear();
    setAsked(said.kind === 'text' ? said.text : '');
    setDraft('');
    setTyping(false);
    return turn.current;
  };
  const respond = ({ said, read, levels, last: before }: Heard) => {
    setAsked(read.heard);
    const speaks = replyLang(read.heard, lang);
    setReply(speaks);
    const found = noteIn(read.heard, now(), s.categories);
    // What is left of the sentence is read on the phone: the server answered for all of it.
    const heard = found ? found.rest : read.heard;
    const [route, ...more] = (found ? routesOffline(heard, s.categories) : [read.route, ...(read.more ?? [])]).map((x) => settle(x, heard, found ? undefined : before, now(), s.categories))
      // Two parts can turn out to ask one thing: "Uber and DMart". And adding a spend already says what its budget has left.
      .filter((x, i, all) => (x.kind === 'category_left' ? !all.some((y) => y.kind === 'log' && y.categoryId === x.categoryId) : true) && (x.kind === 'log' || all.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i));
    // Decided before anything is kept or added, so the next page is the only one that does it.
    if (roomier && (found || [route, ...more].some((x) => x.kind === 'shop' || (x.kind !== 'log' && answer(x, s, now(), speaks).plan)))) {
      reset();
      return roomier({ said, read, levels, last: before });
    }
    if (found) setLeft(useNotes.getState().leave(found.note, said.kind === 'audio' ? { uri: said.file.uri, levels } : undefined));
    if (found && route.kind === 'unknown') return;
    last.current = route;
    if (route.kind === 'shop') return setShop(turn.current);
    // What they paid goes in first, so that every answer already counts it.
    const undos = [route, ...more].flatMap((x, i): (() => void)[] => {
      if (x.kind !== 'log') return [];
      const row = paidRow(x, `said-${Date.now().toString(36)}-${i}`, said.kind === 'audio' ? 'voice' : 'manual', s.categories, now(), speaks);
      return [undoable(() => useStore.getState().importSpends([row]))];
    });
    const here = { ...s, spends: useStore.getState().spends };
    const say = (x: AskRoute) => (x.kind === 'shop' ? [] : [(x.kind === 'talk' && x.about === 'save' && waysAnswer({ ...world(), spends: here.spends }, now(), speaks)) || answer(x, here, now(), speaks)]);
    const [next] = say(route);
    const rest = more.flatMap(say);
    setShopsToo(more.some((x) => x.kind === 'shop'));
    setA(next);
    setAlso(rest);
    const { doIt, undo, hush } = useDid.getState();
    // Every part that says it was done has to be done, not only the first.
    for (const { does, hush: about } of [next, ...rest]) {
      if (does) { const id = doIt(does.about, does.steps); undos.push(() => undo(id)); }
      if (about) { hush(about); undos.push(() => hush(about, false)); }
    }
    if (undos.length) setDone({ undo: () => undos.reverse().forEach((u) => u()) });
    const aloud = (x: AskAnswer) => [x.after ? `${x.headline} ${x.after}.` : x.headline, x.text, ...(x.lines ?? [])].filter(Boolean).join(' ');
    const words = [next, ...rest].map(aloud).join(' ');
    void coach.speak(words, speaks, [next, ...rest].some((x) => x.here) || namesFromMail(words, here.spends));
  };
  const ask = async (said: Said) => {
    if (said.kind === 'text' && !said.text.trim()) return;
    const mine = start(said);
    useDid.getState().say('ask');
    setThinking(true);
    // Typed words can still be understood on the phone when there is no connection.
    const read = await coach.route(said, s.profile.lang, s.categories).catch((): Asked | undefined => {
      if (said.kind !== 'text') return undefined;
      const [route, ...more] = routesOffline(said.text, s.categories);
      return { heard: said.text, route, more };
    });
    if (mine !== turn.current) return;
    setThinking(false);
    if (!read) return setNote(copy.ask.missed);
    respond({ said, read, levels: ear.levels.value, last: last.current });
  };
  /** Answers what another page understood. */
  const carryOn = (h: Heard) => { start(h.said); respond(h); };
  /** Prices for something another app handed us, which only ever goes to the shops. */
  const compare = (what?: string) => {
    const mine = start({ kind: 'text', text: what || shareCopy[lang].ask });
    useDid.getState().say('ask');
    last.current = undefined;
    if (what) setShop(mine);
  };
  const listen = () => {
    if (live && listening) return ear.finish();
    stop();
    clear();
    setTyping(false);
    setListening(true);
    if (live) {
      setAsked('');
      return void ear.start();
    }
    const mine = turn.current;
    const idea = ideas.find((x) => x !== asked) ?? ideas[0];
    setAsked(idea);
    setTimeout(() => mine === turn.current && void ask({ kind: 'text', text: idea }), 1500);
  };
  const type = () => { stop(); setTyping(true); };
  /** Back to rest, with nothing said. One already at rest leaves the voice alone, which may be answering on another page. */
  const reset = () => {
    if (!begun.current) return;
    stop();
    begun.current = false;
    clear();
    setAsked('');
    setDraft('');
    setTyping(false);
    last.current = undefined;
  };

  const undone: AskAnswer = { headline: planCopy[reply].undone, after: '', fraction: 0, tone: 'plain', text: '' };
  const takeBack = () => {
    done?.undo();
    setDone(undefined);
    // A plan is still waiting for its answer.
    if (a?.plan) return setAlso([undone]);
    setA(undone);
    setAlso([]);
  };
  const forget = () => {
    if (left) useNotes.getState().remove(left.id);
    setLeft(undefined);
    if (!a) setA(undone);
  };
  const thenShops = () => { setShopsToo(false); setShop(++turn.current); };

  return {
    asked, a, also, done: !!done, shop, shopsToo, left, reply, note, live, listening, thinking, typing, draft, setDraft, turn: turn.current,
    // A phone can take a moment to open the microphone, and words said before that would be lost.
    hearing: listening && (!live || ear.on),
    levels: live ? ear.levels : undefined,
    ask: (text: string) => void ask({ kind: 'text', text }), carryOn, compare, listen, type, stopTyping: () => setTyping(false), stop, reset, takeBack, forget, thenShops,
  };
}
export type Talk = ReturnType<typeof useTalk>;
