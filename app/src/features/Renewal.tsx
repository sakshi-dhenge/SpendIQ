import { useState } from 'react';
import { Linking, View } from 'react-native';
import type { Upcoming } from '../core/repeats.ts';
import { UPI_APPS } from '../core/subscriptions.ts';
import { lastUsed, openApp } from '../guard/usage';
import { coachCopy } from '../i18n/coach.ts';
import { didCopy } from '../i18n/did.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useStore } from '../state/store.ts';
import { Button, Chip } from '../ui/kit.tsx';

type UpiApp = (typeof UPI_APPS)[number];
export type Choice = { label: string; onPress: () => void };

/** The UPI app this person opened last, when the phone can tell. */
async function usualUpiApp(): Promise<UpiApp | undefined> {
  const used = await Promise.all(UPI_APPS.map(async (app) => ({ app, at: await lastUsed(app.pkg) }))).catch(() => []);
  return used.filter((x) => x.at).sort((a, b) => b.at!.getTime() - a.at!.getTime())[0]?.app;
}

/**
 * Keep a plan, or go to where it can be cancelled. A known service opens on its own page. Anything else gets the steps,
 * and their UPI app if we know it. Only the person can say how it went, so they are asked once when they return.
 */
export function useRenewal(due: Upcoming, asking: boolean): { steps?: { title: string; body: string }; choices: [Choice, Choice] } {
  const lang = useStore((s) => s.profile.lang);
  const t = coachCopy[lang].cards.debit;
  const say = didCopy[lang];
  const { keep, leave, answer } = useRepeatChoices.getState();
  const [how, setHow] = useState<{ app?: UpiApp }>();
  const gone = () => justDid(say.cancelled(due.merchant), andBack(useRepeatChoices, () => answer(due, true)));

  const goTo = async (open: () => Promise<boolean>) => {
    leave(due);
    if (await open().catch(() => false)) return setHow(undefined);
    answer(due, false);
    setHow({});
  };
  const cancel = async () => {
    const page = due.service?.cancel;
    if (page) await goTo(() => Linking.openURL(page).then(() => true));
    else setHow({ app: await usualUpiApp() });
  };

  if (asking) return { choices: [{ label: t.notYet, onPress: () => answer(due, false) }, { label: t.done, onPress: () => gone() }] };
  if (!how) return { choices: [{ label: t.keep, onPress: () => justDid(say.keeping(due.merchant), andBack(useRepeatChoices, () => keep(due))) }, { label: due.service?.cancel ? t.cancel : t.stop, onPress: () => void cancel() }] };
  const { app } = how;
  return {
    steps: { title: t.how, body: t.howBody(due.merchant) },
    choices: [
      { label: t.back, onPress: () => setHow(undefined) },
      app ? { label: t.openApp(app.name), onPress: () => void goTo(() => openApp(app.pkg)) } : { label: t.cancelled, onPress: () => gone() },
    ],
  };
}

/** In `lead` the last choice is the likely one and stands out. In a list they are small buttons, each as wide as its words. */
export function ChoicePair({ choices, lead }: { choices: Choice[]; lead?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {choices.map((x, i) => (lead ? <Button key={x.label} {...x} kind={i === choices.length - 1 ? 'ink' : 'soft'} style={{ flexGrow: 1 }} /> : <Chip key={x.label} {...x} />))}
    </View>
  );
}
