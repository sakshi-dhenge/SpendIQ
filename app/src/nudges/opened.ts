import { router, type Href } from 'expo-router';
import type { Nudge } from './plan.ts';

/** What a notification carries, so that its tap can be answered even after the app was closed. */
export type Opened = Pick<Nudge, 'about' | 'title' | 'body' | 'route'>;

let last: Opened | undefined;
/** Opens what a notification is about. One that Chanakya should explain opens the chat, which reads its words from here. */
export function openNudge(n: Opened) {
  last = n;
  router.navigate(n.route as Href);
}
/** The words of the notification that was just tapped, once. */
export function takeOpened(about: string): Opened | undefined {
  const n = last?.about === about ? last : undefined;
  last = undefined;
  return n;
}
