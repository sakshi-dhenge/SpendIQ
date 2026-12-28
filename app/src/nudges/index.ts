import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState, Linking } from 'react-native';
import { nudgeCopy } from '../i18n/nudges.ts';
import { useDid, world } from '../state/did.ts';
import { useAI } from '../state/ai.ts';
import { useFound } from '../state/found.ts';
import { useJobs } from '../state/jobs.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useStore } from '../state/store.ts';
import { useTells } from '../state/tells.ts';
import { PREVIEW_SECONDS, showBannerSoon } from './banner.ts';
import { openNudge, type Opened } from './opened.ts';
import { planNudges, type Nudge } from './plan.ts';

const CHANNEL = 'nudges';
const PREVIEW = 'preview';
const SETTLE_MS = 800;
const REMEMBER_MS = 60 * 86_400_000;

/** Android 13 shows its permission prompt only once a channel exists. */
const openChannel = () =>
  Notifications.setNotificationChannelAsync(CHANNEL, { name: nudgeCopy(useStore.getState().profile.lang).channel, importance: Notifications.AndroidImportance.DEFAULT });

const contentOf = ({ title, body, about, route }: Nudge) => ({ title, body, data: { title, body, about, route } });

export const nudgesAllowed = async () => (await Notifications.getPermissionsAsync()).granted;

const sameLog = (a: { id: string; about: string; at: string }[], b: { id: string; about: string; at: string }[]) =>
  a.length === b.length && a.every((x, i) => x.id === b[i].id && x.about === b[i].about && x.at === b[i].at);

const planSignature = (plan: Nudge[]) => JSON.stringify(plan.map((n) => [n.id, +n.when, n.title, n.body, n.route]));
let lastScheduled: string | undefined;

/** Clears what was planned and plans again from the ledger as it is now. */
async function replan() {
  const s = useStore.getState();
  const now = new Date();
  const on = s.ready && !s.demo && s.nudges && (await nudgesAllowed());
  // Android may run a little late. One whose time has come is left to arrive, or something they asked for could get lost.
  const due = new Set(on ? s.nudgeLog.filter((n) => new Date(n.at) <= now).map((n) => n.id) : []);
  const pending = (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier).filter((id) => id !== PREVIEW && !due.has(id));
  const pendingSet = new Set(pending);
  const sent = s.nudgeLog.filter((n) => {
    const age = now.getTime() - new Date(n.at).getTime();
    return age >= 0 && age < REMEMBER_MS && !pendingSet.has(n.id);
  });
  const plan = on ? planNudges(world(), now, sent) : [];
  const nextLog = [...sent, ...plan.map((n) => ({ id: n.id, about: n.about, at: n.when.toISOString() }))];
  const sig = planSignature(plan);
  const alreadyMatches = sig === lastScheduled && pending.length === plan.length && plan.every((n) => pendingSet.has(n.id));
  if (!sameLog(s.nudgeLog, nextLog)) useStore.setState({ nudgeLog: nextLog });
  if (alreadyMatches) return;
  await Promise.all(pending.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  lastScheduled = sig;
  if (!plan.length) return;
  await openChannel();
  for (const n of plan) {
    await Notifications.scheduleNotificationAsync({ identifier: n.id, content: contentOf(n), trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.when, channelId: CHANNEL } });
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
let queue = Promise.resolve();

/** One plan at a time, so two changes in a row can't leave both plans on the phone. */
function replanNow() {
  clearTimeout(timer);
  timer = undefined;
  queue = queue.then(replan).catch((e: unknown) => console.warn('Nudges could not be planned', e));
}

function replanSoon() {
  if (!useStore.persist.hasHydrated()) return;
  clearTimeout(timer);
  timer = setTimeout(replanNow, SETTLE_MS);
}

export function startNudges() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
  useStore.persist.onFinishHydration(replanSoon);
  replanSoon();
  useStore.subscribe((a, b) => {
    const keys = ['spends', 'told', 'skips', 'wishes', 'categories', 'goal', 'profile', 'forgotten', 'nudges', 'ready', 'demo'] as const;
    if (keys.some((k) => a[k] !== b[k])) replanSoon();
  });
  useRepeatChoices.subscribe((a, b) => { if (a.choices !== b.choices) replanSoon(); });
  useJobs.subscribe((a, b) => { if (a.watches !== b.watches) replanSoon(); });
  useTells.subscribe((a, b) => { if (a.tells !== b.tells) replanSoon(); });
  useFound.subscribe((a, b) => { if (a.mine.choice !== b.mine.choice) replanSoon(); });
  useAI.subscribe((a, b) => { if (a.on !== b.on) replanSoon(); });
  useDid.subscribe((a, b) => {
    if (a.quiet !== b.quiet || a.log !== b.log) return replanSoon();
    if (a.said !== b.said) {
      const keys = new Set([...Object.keys(a.said), ...Object.keys(b.said)]);
      for (const k of keys) if (k.startsWith('sweep-') && a.said[k] !== b.said[k]) return replanSoon();
    }
  });
  // Coming back may mean a new day or a changed permission. Leaving pauses timers, so finish first.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') replanSoon();
    else if (timer) replanNow();
  });
}

/** Asks once if the phone still lets us ask. */
async function ask() {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted || !p.canAskAgain) return { granted: p.granted, asked: false };
  await openChannel();
  return { granted: (await Notifications.requestPermissionsAsync()).granted, asked: true };
}

/** For the switch in More. After a firm no, only the phone's settings can turn nudges back on. */
export async function allowNudges() {
  const { granted, asked } = await ask();
  if (granted) replanSoon();
  else if (!asked) await Linking.openSettings();
  return granted;
}

export async function previewNudge(n: Nudge) {
  if (!(await ask()).granted) return showBannerSoon(n);
  await openChannel();
  await Notifications.scheduleNotificationAsync({ identifier: PREVIEW, content: contentOf(n), trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: PREVIEW_SECONDS, channelId: CHANNEL } });
}

/** Opens the right screen when a nudge is tapped, including the tap that started the app. */
export function useNudgeTaps(mounted: boolean) {
  useEffect(() => {
    if (!mounted) return;
    const open = () => {
      const said = Notifications.getLastNotificationResponse()?.notification.request.content.data as Partial<Opened> | undefined;
      if (typeof said?.route !== 'string' || !useStore.persist.hasHydrated()) return;
      Notifications.clearLastNotificationResponse();
      if (useStore.getState().ready) openNudge({ about: '', title: '', body: '', ...said, route: said.route });
    };
    // Home sends people to setup until the saved ledger has loaded, so wait for it.
    const stop = useStore.persist.onFinishHydration(open);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    open();
    return () => { stop(); sub.remove(); };
  }, [mounted]);
}
