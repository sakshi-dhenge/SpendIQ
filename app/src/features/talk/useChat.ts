import { useEffect, useMemo, useRef, useState } from 'react';
import { agentFor, newTalk, noticedNow, openerFor, openWith, spokenOf } from '../../ai/agent/run.ts';
import type { Turn, Working } from '../../ai/agent/types.ts';
import { hear } from '../../ai/talk.ts';
import { replyLang } from '../../core/replyLang.ts';
import { momentCopy } from '../../i18n/moment.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { shareCopy } from '../../i18n/shared.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { coach } from '../../services/coach.ts';
import type { PickedFile } from '../../services/types.ts';
import { useAI } from '../../state/ai.ts';
import { newId, recentChat, useChats } from '../../state/chats.ts';
import { useDid } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useStore } from '../../state/store.ts';
import { useListen } from '../../voice/useListen.ts';

/** What the answers are worked out from. */
export function useLedger() {
  const ledger = useStore();
  const choices = useRepeatChoices((x) => x.choices);
  const watches = useJobs((x) => x.watches);
  const log = useDid((x) => x.log);
  return useMemo(() => ({ ...ledger, choices, watches, log }), [ledger, choices, watches, log]);
}
type Clip = { file: PickedFile; levels: number[]; /** How long it took to be written down. */ ms?: number };
const NONE: Turn[] = [];

/**
 * One conversation with Savvy: listening, working and the answer she says aloud. The answers themselves come from
 * `ai/agent/run.ts` and are kept in `state/chats.ts`. This only knows what is going on right now.
 */
export function useChat({ ideas, chat: wanted }: { ideas: string[]; /** An earlier one to open. */ chat?: string }) {
  const { lang, copy } = useCopy();
  const ai = useAI();
  const [chat, setChat] = useState(() => wanted ?? recentChat() ?? newId());
  const turns = useChats((s) => s.chats.find((c) => c.id === chat)?.turns) ?? NONE;
  /** The turn on show. The ones before it are above, and with none they are all above. */
  const [on, setOn] = useState<string | undefined>(() => (wanted ? turns.at(-1)?.id : undefined));
  const [asked, setAsked] = useState('');
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [working, setWorking] = useState<Working>();
  const [note, setNote] = useState('');
  const [draft, setDraft] = useState('');
  /** The field is open instead of the microphone. */
  const [typing, setTyping] = useState(false);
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
    return talk.current!.talk;
  };
  const ear = useListen((o) => {
    if (typeof o === 'object') return void listenTo({ file: o.clip, levels: [...ear.levels.value] });
    setListening(false);
    setNote(o === 'blocked' ? momentCopy[lang].micOff : copy.ask.missed);
  });
  useEffect(() => () => { run.current++; abort.current?.abort(); coach.hush(); }, []);

  /** Stops listening, working and speaking at once. What is on show stays. */
  const stop = () => {
    run.current++;
    abort.current?.abort();
    ear.cancel();
    coach.hush();
    setListening(false);
    setThinking(false);
    setWorking(undefined);
  };
  const start = (heard: string) => {
    stop();
    setNote('');
    setShop(undefined);
    setAsksFirst(false);
    setOn(undefined);
    setAsked(heard);
    setTyping(false);
    return run.current;
  };
  const say = (turn: Turn) => { const words = spokenOf(turn); if (words) void coach.speak(words, turn.lang, turn.here); };
  const keep = (turn: Turn) => { useChats.getState().put(chat, turn); setThinking(false); setOn(turn.id); };
  /** Shows a turn as it grows, and says it once it is whole. */
  const follow = async (mine: number, answer: (on: { working(w: Working): void; show(t: Turn): void }, signal: AbortSignal) => Promise<Turn | undefined>) => {
    setThinking(true);
    const over = new AbortController();
    abort.current = over;
    const still = () => mine === run.current;
    const turn = await answer({ working: (w) => { if (still()) setWorking(w); }, show: (t) => { if (still()) keep(t); } }, over.signal).catch((e: unknown) => { console.warn('No answer', e); return undefined; });
    if (!still()) return;
    setWorking(undefined);
    setThinking(false);
    if (!turn) return setNote(copy.ask.missed);
    keep(turn);
    say(turn);
  };
  const context = () => ({ talk: talkOf(), lang, ai: useAI.getState().on });

  const ask = async (heard: string, clip?: Clip) => {
    if (!heard.trim()) return;
    const mine = start(heard);
    setDraft('');
    if (live && !useAI.getState().asked) {
      held.current = heard;
      return setAsksFirst(true);
    }
    useDid.getState().say('ask');
    const spoken = (t: Turn): Turn => (clip?.ms ? { ...t, how: { did: [], ...t.how, heard: { ms: clip.ms } } } : t);
    await follow(mine, async (on, signal) => {
      const turn = await agentFor(context())(heard, { ...on, show: (t) => on.show(spoken(t)) }, signal, clip && { uri: clip.file.uri, levels: clip.levels });
      return turn && spoken(turn);
    });
  };
  /** She begins, with the notification they tapped or something the phone noticed. False when there is nothing worth saying. */
  const begin = (tapped?: { about: string; title: string; body: string }) => {
    const ctx = context();
    const noticed = tapped ? openerFor(tapped.about, tapped.title, tapped.body, ctx) : noticedNow(ctx);
    if (!noticed) return false;
    void follow(start(''), (on, signal) => openWith(noticed, ctx, on, signal));
    return true;
  };
  /** Turns a recording into words, and those into an answer. */
  const listenTo = async (clip: Clip) => {
    const mine = run.current;
    setListening(false);
    setThinking(true);
    const began = Date.now();
    const heard = await hear(clip.file, lang).catch((e: { code?: number }) => (e.code === 422 ? '' : undefined));
    if (mine !== run.current) return;
    if (heard === undefined) { setThinking(false); return setNote(talkCopy[lang].noLine); }
    if (heard.trim()) return ask(heard.trim(), { ...clip, ms: Date.now() - began });
    setThinking(false);
    setNote(copy.ask.missed);
  };
  /** Prices for something another app handed us, which only ever goes to the shops. */
  const compare = (what?: string) => {
    const mine = start(what || shareCopy[lang].ask);
    useDid.getState().say('ask');
    if (what) setShop(mine);
  };
  const listen = () => {
    if (live && listening) return ear.finish();
    const mine = start('');
    if (live && !useAI.getState().on) return setAsksFirst(true);
    setListening(true);
    if (live) return void ear.start();
    const idea = ideas.find((x) => x !== asked) ?? ideas[0];
    setAsked(idea);
    setTimeout(() => mine === run.current && void ask(idea), 1500);
  };
  const type = () => { stop(); setAsksFirst(false); setTyping(true); };
  /** Goes on with what they were doing when they were asked. */
  const goOn = (instead: () => void) => { const heard = held.current; held.current = undefined; setAsksFirst(false); if (heard) void ask(heard); else instead(); };
  const turnOn = () => { ai.turnOn(); goOn(listen); };
  const notNow = () => { ai.notNow(); goOn(() => {}); };
  const fresh = () => { start(''); setChat(newId()); };

  const at = on ? turns.findIndex((t) => t.id === on) : -1;
  return {
    chat, past: at < 0 ? turns : turns.slice(0, at), turn: at < 0 ? undefined : turns[at],
    asked, note, live, listening, thinking, working, typing, draft, setDraft, asksFirst, shop, reply: replyLang(asked, lang),
    // A phone can take a moment to open the microphone, and words said before that would be lost.
    hearing: listening && (!live || ear.on),
    levels: live ? ear.levels : undefined,
    ask: (text: string) => void ask(text), begin, compare, listen, type, stopTyping: () => setTyping(false), stop, turnOn, notNow, fresh,
  };
}
export type Talk = ReturnType<typeof useChat>;
