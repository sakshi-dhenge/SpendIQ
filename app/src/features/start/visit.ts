import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { useAbout } from '../../state/about.ts';
import { useChats } from '../../state/chats.ts';
import { useDid } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { useNotes } from '../../state/notes.ts';
import { usePlaces } from '../../state/places.ts';
import { useQuestion } from '../../state/question.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useTells } from '../../state/tells.ts';
import { useStore } from '../../state/store.ts';

/** Where a person's own month waits while they look at the sample one. */
const MINE = 'spendiq-mine';
/** The main store first: the others clear themselves when it changes, so they are put back after it. */
const STORES = [useStore, useAbout, useJobs, useRepeatChoices, useQuestion, useDid, useNotes, useTells, useChats, usePlaces];
type Saved = [key: string, bytes: string | null][];

const write = (saved: Saved) => Promise.all(saved.map(([key, bytes]) => (bytes === null ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, bytes))));

/**
 * Opens the sample month from a real profile. Everything saved is copied aside first, byte for byte, and the sample
 * starts only once that copy is on the phone.
 */
export async function visitSample() {
  // In the sample there is nothing of theirs to copy, and an older copy must not be written over with sample data.
  if (useStore.getState().demo) return;
  const saved: Saved = await Promise.all(STORES.map(async (s) => [s.persist.getOptions().name!, await AsyncStorage.getItem(s.persist.getOptions().name!)] as [string, string | null]));
  await AsyncStorage.setItem(MINE, JSON.stringify(saved));
  useStore.getState().resetDemo();
}

/** Puts their own month back as it was, and only then lets go of the copy. False when there is nothing to come back to. */
export async function comeBack(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(MINE);
  if (!raw) return false;
  const saved: Saved = JSON.parse(raw);
  // What they taught the sample must be gone before their own payments load, or it would be used on them.
  usePlaces.setState({ learned: {}, asked: [] });
  await write(saved);
  await useStore.persist.rehydrate();
  // Leaving the sample made the other stores empty themselves and save that, so their bytes go back a second time.
  await write(saved.slice(1));
  for (const s of STORES.slice(1)) await s.persist.rehydrate();
  await AsyncStorage.removeItem(MINE);
  return true;
}

/** True while their own month is put aside. */
export function useVisiting(): boolean {
  const demo = useStore((s) => s.demo);
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    let gone = false;
    void AsyncStorage.getItem(MINE).then((raw) => { if (!gone) setWaiting(!!raw); });
    return () => { gone = true; };
  }, [demo]);
  return demo && waiting;
}
