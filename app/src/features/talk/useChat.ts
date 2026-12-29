import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { agentFor, newTalk, noticedNow, openerFor, openWith, refresh, spokenOf } from '../../ai/agent/run.ts';
import type { Turn, Working } from '../../ai/agent/types.ts';
import { hear } from '../../ai/talk.ts';
import { lettersIn, type Lang } from '../../core/langs.ts';
import { replyLang } from '../../core/replyLang.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { momentCopy } from '../../i18n/moment.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { shareCopy } from '../../i18n/shared.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { coach } from '../../services/coach.ts';
import type { Failed, Trouble } from '../../services/live.ts';
import type { PickedFile } from '../../services/types.ts';
import { useAI } from '../../state/ai.ts';
import { newId, recentChat, useChats } from '../../state/chats.ts';
import { useDid } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { sampleRestarted, useStore } from '../../state/store.ts';
import { loadLetters } from '../../ui/letters.ts';
// Without its ending, so that the web gets `useLive.web.ts`.
import { useLive } from '../../voice/useLive';

/** What the answers are worked out from. */
export function useLedger() {
  const ledger = useStore();
  const choices = useRepeatChoices((x) => x.choices);
  const watches = useJobs((x) => x.watches);
  const log = useDid((x) => x.log);
  return useMemo(() => ({ ...ledger, choices, watches, log }), [ledger, choices, watches, log]);
}
const NONE: Turn[] = [];
/** Longer than an answer usually takes, so silence needs a word. */
const SLOW_MS = 6000;
/** What stands in the field. It outlives the page, so a question somebody gave up on is there when they come back. */
let unsent = '';
useStore.subscribe((a, b) => { if (a.demo !== b.demo || sampleRestarted(a, b)) unsent = ''; });

/**
 * One conversation with Chanakya: listening, working and the answers. The answers themselves come from `ai/agent/run.ts` and are
 * kept in `state/chats.ts`. This only knows what is going on right now.
 */
export function useChat({ ideas, chat: wanted }: { ideas: string[]; /** An earlier one to open. */ chat?: string }) {
  const { lang, copy } = useCopy();
  const ai = useAI();
  const [chat, setChat] = useState(() => wanted ?? recentChat() ?? newId());
  const turns = useChats((s) => s.chats.find((c) => c.id === chat)?.turns) ?? NONE;
  /** What they just said, until its answer is there. */
  const [asked, setAsked] = useState('');
  // They may ask in another language than the app's. Until its letters are here the phone draws it with its own.
  const alphabets = [...new Set([asked, ...turns.map((x) => x.heard)].flatMap((x) => lettersIn(x) ?? []))].join();
  useEffect(() => { for (const x of alphabets.split(',')) if (x) void loadLetters(x as Lang).catch(() => {}); }, [alphabets]);
  /** Spoken, so its answer is spoken too. Whoever types may be somewhere quiet. */
  const [spoken, setSpoken] = useState(false);
  /** The answers that came during this visit. */
  const [came, setCame] = useState<ReadonlySet<string>>(() => new Set());
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [working, setWorking] = useState<Working>();
  const [note, setNote] = useState('');
  const [slow, setSlow] = useState(false);
  const [draft, keepDraft] = useState(unsent);
  const setDraft = (words: string) => { unsent = words; keepDraft(words); };
  /** What they said, for as long as it isn't written down. */
  const unheard = useRef<PickedFile>(undefined);
  /** They asked something, or tapped the microphone, and haven't said yet whether Sarvam may help. */
  const [asksFirst, setAsksFirst] = useState(false);
  /** What they typed before they were asked. */
  const held = useRef<string>(undefined);
  /** Something another app handed us, numbered so that the same thing again starts afresh. */
  const [shop, setShop] = useState<number>();
  const live = coach.mode === 'live';
  const run = useRef(0);
  const abort = useRef<AbortController>(undefined);
  const talk = useRef<{ chat: string; talk: ReturnType<typeof newTalk> }>(undefined);
  const talkOf = () => {
    if (talk.current?.chat !== chat) talk.current = { chat, talk: newTalk(turns) };
    refresh(talk.current!.talk, useChats.getState().chats.find((c) => c.id === chat)?.turns ?? NONE);
    return talk.current!.talk;
  };
  const ear = useLive((o) => {
    if (typeof o === 'object') return void ('heard' in o ? ask(o.heard, o.ms) : listenTo(o.clip));
    // A call that came in the middle, or a moment in another app: what was written down stays theirs to finish.
    const seen = ear.words;
    ear.cancel();
    setListening(false);
    setThinking(false);
    if (seen) setDraft(seen);
    setNote(o === 'blocked' ? momentCopy[lang].micOff : o === 'taken' ? talkCopy[lang].taken : seen ? '' : copy.ask.missed);
  }, lang);
  // Long after the last question the way may have closed, so it opens again when they come back to the app.
  useEffect(() => {
    coach.warm?.();
    const sub = AppState.addEventListener('change', (to) => { if (to === 'active') coach.warm?.(); });
    return () => sub.remove();
  }, []);
  // Each new step of hers starts the wait again.
  useEffect(() => {
    setSlow(false);
    if (!thinking) return undefined;
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, [thinking, working]);
  useEffect(() => () => { run.current++; abort.current?.abort(); coach.hush(); }, []);

  /** Stops listening, working and speaking at once. What was asked goes back to the field, so it can be put another way. */
  const stop = () => {
    run.current++;
    abort.current?.abort();
    ear.cancel();
    coach.hush();
    unheard.current = undefined;
    setListening(false);
    setThinking(false);
    setWorking(undefined);
    setAsked('');
  };
  const start = (heard: string) => {
    stop();
    setNote('');
    setShop(undefined);
    setAsksFirst(false);
    setAsked(heard);
    return run.current;
  };
  // `speak` ends what came before by itself. A hush here would also throw away the first sentence, which is already on its way.
  const aloud = useCallback((turn: Turn) => { const words = spokenOf(turn); if (words) void coach.speak(words, turn.lang); else coach.hush(); }, []);
  /** Shows the answer once it is whole, and says it when they spoke. */
  const follow = async (mine: number, heard: string, says: boolean, answer: (on: { working(w: Working): void }, signal: AbortSignal) => Promise<Turn | undefined>) => {
    setThinking(true);
    const over = new AbortController();
    abort.current = over;
    const still = () => mine === run.current;
    const turn = await answer({ working: (w) => { if (still()) setWorking(w); } }, over.signal).catch((e: unknown) => { console.warn('No answer', e); return undefined; });
    if (!still()) return;
    setWorking(undefined);
    setThinking(false);
    setAsked('');
    if (!turn) { if (heard) setDraft(heard); return setNote(agentCopy[lang].sorry); }
    setCame((was) => new Set([...was, turn.id]));
    useChats.getState().put(chat, turn);
    if (says) aloud(turn);
  };
  const context = () => ({ talk: talkOf(), lang, ai: useAI.getState().on });

  /** `heardIn` is how long it took to write down what they said. Left out when they typed it. */
  const ask = async (heard: string, heardIn?: number) => {
    const spoken = heardIn !== undefined;
    if (!heard.trim()) return;
    const mine = start(heard.trim());
    setSpoken(spoken);
    setDraft('');
    if (live && !useAI.getState().asked) {
      held.current = heard;
      return setAsksFirst(true);
    }
    useDid.getState().say('ask');
    await follow(mine, heard.trim(), spoken, async (on, signal) => {
      const turn = await agentFor(context())(heard, on, signal, spoken);
      return turn && spoken ? { ...turn, how: { did: [], ...turn.how, heard: { ms: heardIn } } } : turn;
    });
  };
  /** She begins, with the notification they tapped or something the phone noticed. False when there is nothing worth saying. */
  const begin = (tapped?: { about: string; title: string; body: string }) => {
    const ctx = context();
    const noticed = tapped ? openerFor(tapped.about, tapped.title, tapped.body, ctx) : noticedNow(ctx);
    if (!noticed) return false;
    void follow(start(''), '', true, (on, signal) => openWith(noticed, ctx, on, signal));
    return true;
  };
  /** Turns a recording into words, and those into an answer. Without a way to our server the recording waits for their tap. */
  const listenTo = async (clip: PickedFile) => {
    const mine = run.current;
    const seen = ear.words;
    unheard.current = clip;
    setListening(false);
    setThinking(true);
    const began = Date.now();
    let why: Trouble | undefined;
    // 422 is the server's word for a recording with nobody in it.
    const heard = await hear(clip, lang).catch((e: Failed) => { if (e.code !== 422) why = e.why ?? 'busy'; return ''; });
    if (mine !== run.current) return;
    if (heard.trim()) return ask(heard.trim(), Date.now() - began);
    ear.cancel();
    setThinking(false);
    if (!why || why === 'limit') unheard.current = undefined;
    // What they already saw written stays theirs to finish by hand.
    if (seen) setDraft(seen);
    setNote(why ? talkCopy[lang].unheard[why] : copy.ask.missed);
  };
  const resend = () => { const clip = unheard.current; start(''); if (clip) void listenTo(clip); };
  /** Prices for something another app handed us, which only ever goes to the shops. */
  const compare = (what?: string) => {
    const mine = start(what || shareCopy[lang].ask);
    useDid.getState().say('ask');
    if (what) setShop(mine);
  };
  const listen = () => {
    if (live && listening) {
      setListening(false);
      setThinking(true);
      return ear.finish();
    }
    const mine = start('');
    if (live && !useAI.getState().on) return setAsksFirst(true);
    setListening(true);
    if (live) {
      coach.warm?.();
      return void ear.start();
    }
    const idea = ideas[0];
    setTimeout(() => mine === run.current && void ask(idea), 1500);
  };
  /** Goes on with what they were doing when they were asked. */
  const goOn = (instead: () => void) => { const heard = held.current; held.current = undefined; setAsksFirst(false); if (heard) void ask(heard); else instead(); };
  const turnOn = () => { ai.turnOn(); goOn(listen); };
  const notNow = () => { ai.notNow(); goOn(() => {}); };
  const anew = () => { start(''); setDraft(''); setChat(newId()); };
  const askRef = useRef(ask);
  askRef.current = ask;
  const stableAsk = useCallback((text: string) => { void askRef.current(text); }, []);
  // While they talk, the page stays as it is and their words stand over the field. Once they are done, the words are the question.
  const saying = listening ? ear.words : '';
  const said = asked || (listening ? '' : ear.words);

  return {
    chat, turns, asked: said, saying, spoken: spoken || !!ear.words, came, note, /** With a recording that is still to be heard, the note is what sends it. */ resend: note && unheard.current ? resend : undefined, live, listening, thinking, early: working?.early, doing: slow ? talkCopy[replyLang(said, lang)].slow : working?.line ?? '', draft, setDraft, asksFirst, shop, reply: replyLang(said, lang),
    // A phone can take a moment to open the microphone, and words said before that would be lost.
    hearing: listening && (!live || ear.on),
    levels: live ? ear.levels : undefined,
    ask: stableAsk, begin, compare, listen, aloud, turnOn, notNow, fresh: anew,
    /** Takes a question back while it is worked on, so it can be put another way. A recording has no words yet, so it can be sent again. */
    stop: () => {
      const [back, clip] = thinking ? [said, unheard.current] : [];
      stop();
      if (back) return setDraft(back);
      if (clip) { unheard.current = clip; setNote(talkCopy[lang].resend); }
    },
  };
}
export type Talk = ReturnType<typeof useChat>;
