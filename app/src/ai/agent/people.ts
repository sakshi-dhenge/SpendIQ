import { readFileSync } from 'node:fs';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { World } from './context.ts';

/** For the tests: the sample month, and the three invented people the website lets a visitor try. */
export const sample = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
export const SAMPLE_NOW = new Date(DEMO_NOW);
const file = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
export const people: { who: string; l: World; now: Date }[] = [{ who: 'sample', l: sample, now: SAMPLE_NOW }, ...['student', 'emis', 'family'].map((who) => {
  const { state } = JSON.parse(file(`../../../public/people/${who}.json`).spendiq);
  return { who, l: { ...state, watches: [] } as World, now: new Date(state.demoClock) };
})];
