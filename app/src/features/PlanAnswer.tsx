import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { stepLine, type AskAnswer } from '../core/ask.ts';
import { DAYS_SHORT, rupees } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import type { Plan } from '../core/plan.ts';
import type { Lang } from '../core/types.ts';
import { planCopy } from '../i18n/plan.ts';
import { categoryWords } from '../i18n/words.ts';
import { useDid } from '../state/did.ts';
import { useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { T } from '../ui/kit.tsx';
import { NightButton, Rise } from '../ui/night.tsx';
import { night } from '../ui/tokens.ts';

const LOW = 7;
const ease = Easing.out(Easing.cubic);

function Part({ height, color, delay, still }: { height: number; color: string; delay: number; still: boolean }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { p.value = still ? 1 : withDelay(delay, withTiming(1, { duration: 280, easing: ease })); }, [still, delay, p]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 3), transform: [{ translateY: -18 * (1 - p.value) }] }));
  return <Animated.View style={[{ height, borderRadius: 4, backgroundColor: color }, style]} />;
}

/**
 * The days ahead, each as tall as the money it has. The planned day stands out, and the part of it that comes from
 * another budget drops in on top, so it is plain where the money came from and that the other days didn't shrink.
 */
function Days({ plan, now, still, high, lang }: { lang: Lang; plan: Plan; now: Date; still: boolean; high: number }) {
  const { want, perDay, later, steps } = plan;
  const first = later ? new Date(want.on.getFullYear(), want.on.getMonth(), 1) : now;
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: last - first.getDate() + 1 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  const lent = steps.reduce((n, s) => n + (s.do === 'move' ? s.amount : 0), 0);
  const tall = (n: number) => Math.max(LOW, Math.round((n / Math.max(want.amount, perDay)) * high));
  const wide = days.length <= 10;
  return (
    <View accessible accessibilityLabel={`${rupees(want.amount)}, ${days.length}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ height: high + 26, flexDirection: 'row', alignItems: 'flex-end', gap: wide ? 6 : 3 }}>
        {days.map((d) => {
          const it = dayKey(d) === dayKey(want.on);
          return (
            <View key={dayKey(d)} style={{ flex: it && !wide ? 2.4 : 1, gap: 2 }}>
              {it ? <T size="small" w="m" color={night.ink} numberOfLines={1} style={{ width: 64, maxWidth: 64, alignSelf: wide || d.getDate() > 4 ? 'center' : 'flex-start', textAlign: wide || d.getDate() > 4 ? 'center' : 'left', marginBottom: 3 }}>{rupees(want.amount)}</T> : null}
              {it && lent ? <Part height={tall(lent)} color={night.sub} delay={260} still={still} /> : null}
              <Part height={it ? tall(want.amount - lent) : tall(perDay)} color={it ? night.ink : night.idle} delay={0} still={still} />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: wide ? 6 : 3, marginTop: 7 }}>
        {days.map((d) => {
          const it = dayKey(d) === dayKey(want.on);
          return <View key={dayKey(d)} style={{ flex: it && !wide ? 2.4 : 1, alignItems: 'center', overflow: 'visible' }}>{wide || it ? <T size="small" w={it ? 'm' : undefined} color={it ? night.ink : night.sub} numberOfLines={1} style={{ width: 44, maxWidth: 44, textAlign: 'center' }}>{wide ? DAYS_SHORT[lang][d.getDay()] : d.getDate()}</T> : null}</View>;
        })}
      </View>
    </View>
  );
}

function Tick({ on, still }: { on: boolean; still: boolean }) {
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => { p.value = still ? Number(on) : withTiming(Number(on), { duration: 180, easing: ease }); }, [on, still, p]);
  const full = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.7 + 0.3 * p.value }] }));
  return (
    <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
      {/* A dot, not a ring: these are what will change, not boxes to tick. */}
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: night.sub }} />
      <Animated.View style={[{ position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: night.saved, alignItems: 'center', justifyContent: 'center' }, full]}><Icon name="check" size={15} color={night.savedInk} /></Animated.View>
    </View>
  );
}

/** Something they want to do, what has to change for it, and one tap that changes it all. */
export function PlanAnswer({ a, plan, now, still, lang, children }: { lang: Lang; a: AskAnswer; plan: Plan; now: Date; still: boolean; children?: ReactNode }) {
  // The plan is read against the budgets as they were when it was made, so doing it doesn't rewrite its own words.
  const [cats] = useState(() => useStore.getState().categories);
  const { doIt, undo } = useDid.getState();
  const say = planCopy[lang];
  // On a short phone the last line would hide behind the button.
  const short = useWindowDimensions().height < 780;
  const [did, setDid] = useState<string>();
  const [back, setBack] = useState(false);
  const own = cats.find((c) => c.id === plan.want.categoryId)!;
  const lent = plan.steps.find((s) => s.do === 'move');
  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: short ? 16 : 22, paddingBottom: 16 }}>
        <Rise still={still}>
          <T w="s" accessibilityRole="header" accessibilityLiveRegion="polite" color={night.ink} style={{ fontSize: 32, lineHeight: 39, letterSpacing: -1 }}>{a.headline}</T>
        </Rise>
        {plan.steps.length ? <Days lang={lang} plan={plan} now={now} still={still} high={short ? 64 : 104} /> : null}
        {lent?.do === 'move' ? (
          <View style={{ flexDirection: 'row', gap: 16, marginTop: -8 }}>
            <Key color={night.sub} text={categoryWords(lang, cats.find((c) => c.id === lent.from)!).name} />
            <Key color={night.ink} text={categoryWords(lang, own).name} />
          </View>
        ) : null}
        {plan.steps.length ? (
          <View style={{ gap: 14 }}>
            {plan.steps.map((s, i) => {
              const line = stepLine(s, cats, lang);
              return (
                <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                  <Tick on={!!did && !back} still={still} />
                  <View style={{ flex: 1 }}>
                    <T w="m" color={night.ink} style={{ fontSize: 17, lineHeight: 24 }}>{line.title}</T>
                    <T color={night.sub} style={{ fontSize: 14, lineHeight: 20 }}>{line.note}</T>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
        <T color={plan.steps.length ? night.sub : night.ink} accessibilityLiveRegion="polite" style={{ fontSize: 16, lineHeight: 24 }}>{back ? say.undone : did ? say.done : a.text}</T>
        {children}
      </ScrollView>
      {plan.steps.length ? (
        <View style={{ paddingTop: 10 }}>
          {did && !back
            ? <NightButton label={say.undo} onPress={() => { undo(did); setBack(true); }} />
            : <NightButton kind="light" label={plan.steps.length > 1 ? say.doIt : say.keepIt} onPress={() => { setDid(doIt(own.id, plan.steps)); setBack(false); }} />}
        </View>
      ) : null}
    </View>
  );
}

const Key = ({ color, text }: { color: string; text: string }) => (
  <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}><View style={{ width: 9, height: 9, borderRadius: 2.5, backgroundColor: color }} /><T size="small" color={night.sub}>{text}</T></View>
);
