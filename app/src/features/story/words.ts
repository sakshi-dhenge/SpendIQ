import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { newNames, unmask } from '../../ai/names.ts';
import { storyOut } from '../../ai/outbound.ts';
import { lineHolds, type Story } from '../../brain/story.ts';
import { bookOf } from '../../core/book.ts';
import { dayKey } from '../../core/money.ts';
import type { Lang, Spend } from '../../core/types.ts';
import { coach } from '../../services/coach.ts';
import { useAI } from '../../state/ai.ts';
import { now, useStore } from '../../state/store.ts';

/**
 * Chanakya's own wording of a month's story. It is asked for at most once a day for each month, when its row is really on the
 * screen or the story is opened, and kept for that day by the sentences it was made from: when a payment changes one of them,
 * the old wording no longer fits and the phone's own stands.
 */
type Kept = { day: string; /** By `monthOf`: whether that month was asked for today, and how it went. */ asked: Record<string, 'got' | 'failed'>; /** By `keyOf`. A line is empty where the phone's own sentence stays. */ lines: Record<string, string[]> };
export const useStoryWords = create<Kept>()(persist((): Kept => ({ day: '', asked: {}, lines: {} }), { name: 'spendiq-story', version: 2, storage: createJSONStorage(() => AsyncStorage) }));

const keyOf = (story: Story, lang: Lang) => `${lang}\n${story.parts.map((p) => p.line).join('\n')}`;
const monthOf = (story: Story, lang: Lang) => `${useStore.getState().demo ? 'sample' : 'mine'} ${lang} ${dayKey(story.at).slice(0, 7)}`;
const asking = new Set<string>();
// What was kept has to be read first, or every start of the app would ask again.
const loaded = () => (useStoryWords.persist.hasHydrated() ? Promise.resolve() : new Promise<void>((done) => { const stop = useStoryWords.persist.onFinishHydration(() => { stop(); done(); }); }));

/** Everything with a name that a sentence could wrongly bring in: the shops and people they paid, their budgets and the goal. */
const namesOf = (spends: Spend[], more: string[]) => [...new Set([...bookOf(spends).rows.map((e) => e.name), ...more])].filter((n) => n && !/^\p{Nd}+$/u.test(n));

/**
 * Asks for the words, and never makes anybody wait: the phone's sentences are there from the start. After a call that failed,
 * only opening the story itself tries again that day, so Home never asks twice.
 */
export async function askStoryWords(story: Story | undefined, lang: Lang, opened = false): Promise<void> {
  if (!story || !coach.story || !useAI.getState().on) return;
  await loaded();
  const day = dayKey(now());
  if (useStoryWords.getState().day !== day) useStoryWords.setState({ day, asked: {}, lines: {} });
  const month = monthOf(story, lang);
  const was = useStoryWords.getState().asked[month];
  if (asking.has(month) || was === 'got' || (was === 'failed' && !opened) || !useAI.getState().on) return;
  const { spends, categories, goal } = useStore.getState();
  const hidden = newNames();
  const own = story.parts.map((p) => p.line);
  const request = storyOut(own, lang, spends, hidden);
  if (!request) return;
  // The day is taken before the call, so nothing that happens meanwhile can ask a second time.
  const put = (how: 'got' | 'failed', lines?: string[]) => { if (useStoryWords.getState().day === day) useStoryWords.setState((s) => ({ asked: { ...s.asked, [month]: how }, ...(lines && { lines: { ...s.lines, [keyOf(story, lang)]: lines } }) })); };
  asking.add(month);
  put('failed');
  try {
    const reply = await coach.story(request, new AbortController().signal) as { lines?: unknown };
    const got = Array.isArray(reply?.lines) && reply.lines.length === own.length ? reply.lines.map((x) => (typeof x === 'string' ? unmask(x, hidden).trim() : '')) : [];
    if (!got.length) return;
    const known = namesOf(spends, [...categories.map((c) => c.name), goal.name]);
    put('got', got.map((line, i) => (lineHolds(own[i], line, lang, known) ? line : '')));
  } catch {
    // The phone's own sentences are the story then.
  } finally {
    asking.delete(month);
  }
}

/** The sentence to show and say for each part: hers where one was checked, and otherwise the phone's. */
export function useStoryLines(story: Story | undefined, lang: Lang): string[] {
  const kept = useStoryWords((s) => (story ? s.lines[keyOf(story, lang)] : undefined));
  const on = useAI((s) => s.on);
  return (story?.parts ?? []).map((p, i) => (on && kept?.[i]) || p.line);
}
