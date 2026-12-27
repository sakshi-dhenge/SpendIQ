import { useState } from 'react';
import { Linking, View } from 'react-native';
import type { Upcoming } from '../core/repeats.ts';
import { UPI_APPS } from '../core/subscriptions.ts';
import { lastUsed, openApp } from '../guard/usage';
import { coachCopy } from '../i18n/coach.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { useStore } from '../state/store.ts';
import { Chip, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';
import { useSky } from './sky.ts';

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
  const t = coachCopy[useStore((s) => s.profile.lang)].cards.debit;
  const { keep, leave, answer } = useRepeatChoices.getState();
  const [how, setHow] = useState<{ app?: UpiApp }>();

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

  if (asking) return { choices: [{ label: t.notYet, onPress: () => answer(due, false) }, { label: t.done, onPress: () => answer(due, true) }] };
  if (!how) return { choices: [{ label: t.keep, onPress: () => keep(due) }, { label: t.cancel, onPress: () => void cancel() }] };
  const { app } = how;
  return {
    steps: { title: t.how, body: t.howBody(due.merchant) },
    choices: [
      { label: t.back, onPress: () => setHow(undefined) },
      app ? { label: t.openApp(app.name), onPress: () => void goTo(() => openApp(app.pkg)) } : { label: t.cancelled, onPress: () => answer(due, true) },
    ],
  };
}

/** In `lead`, a card that suggests something, the last choice takes the colour of the sky. In a list they are quiet chips, each as wide as its words. */
export function ChoicePair({ choices, lead }: { choices: Choice[]; lead?: boolean }) {
  const { tint } = useSky();
  if (!lead) return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{choices.map(({ label, onPress }) => <Chip key={label} label={label} onPress={onPress} />)}</View>;
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {choices.map(({ label, onPress }, i) => {
        const main = i === choices.length - 1;
        return (
          <Tap key={label} onPress={onPress} style={{ flex: i ? 1.35 : 1, minHeight: 52, borderRadius: 18, paddingHorizontal: 8, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: main ? tint : c.page }}>
            <T w="s" style={{ textAlign: 'center' }}>{label}</T>
          </Tap>
        );
      })}
    </View>
  );
}
