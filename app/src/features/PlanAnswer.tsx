import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { stepLine, type AskAnswer } from '../core/ask.ts';
import type { Plan } from '../core/plan.ts';
import type { Category, Lang } from '../core/types.ts';
import { planCopy } from '../i18n/plan.ts';
import { categoryWords } from '../i18n/words.ts';
import { Strip } from '../moment/Strip.tsx';
import { stripHeight } from '../moment/strip.ts';
import { useDid } from '../state/did.ts';
import { useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { T } from '../ui/kit.tsx';
import { NightButton, Rise } from '../ui/night.tsx';
import { useTone } from '../ui/tone.ts';

const TICKS = { m: 'left', left: 0, take: 0, slim: false } as const;
const ease = Easing.out(Easing.cubic);

/** The budget of that month as ticks: what is spent, what this takes, and what stays. Money lent to it counts as part of it. */
function Budget({ plan, own, still, lang }: { plan: Plan; own: Category; still: boolean; lang: Lang }) {
  const tone = useTone();
  const [width, setWidth] = useState(0);
  const { want, left, steps } = plan;
  const say = planCopy[lang].bar;
  const lent = steps.reduce((n, s) => n + (s.do === 'move' ? s.amount : 0), 0);
  const total = Math.max(own.limit + lent, want.amount + left);
  const spent = total - want.amount - left;
  const what = want.item ? planCopy[lang].forItem(want.item) : categoryWords(lang, own).for;
  const parts = [
    ...(spent ? [{ color: tone.spent, text: say.spent(spent) }] : []),
    { color: tone.low, text: say.takes(want.amount, what) },
    ...(left ? [{ color: tone.left, text: say.stays(left) }] : []),
  ];
  return (
    <View accessible accessibilityLabel={parts.map((x) => x.text).join(', ')} style={{ gap: 12 }}>
      <View style={{ height: stripHeight(TICKS) }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width ? <Strip mode={{ ...TICKS, left: (want.amount + left) / total, take: want.amount / total }} width={width} still={still} /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 }}>
        {parts.map((x) => <Key key={x.text} {...x} />)}
      </View>
    </View>
  );
}

function Tick({ on, still }: { on: boolean; still: boolean }) {
  const tone = useTone();
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => { p.value = still ? Number(on) : withTiming(Number(on), { duration: 180, easing: ease }); }, [on, still, p]);
  const full = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.7 + 0.3 * p.value }] }));
  return (
    <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
      {/* A dot, not a ring: these are what will change, not boxes to tick. */}
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: tone.sub }} />
      <Animated.View style={[{ position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: tone.saved, alignItems: 'center', justifyContent: 'center' }, full]}><Icon name="check" size={15} color={tone.savedInk} /></Animated.View>
    </View>
  );
}

/** Something they want to do, what has to change for it, and one tap that changes it all. */
export function PlanAnswer({ a, plan, still, lang, children }: { lang: Lang; a: AskAnswer; plan: Plan; still: boolean; children?: ReactNode }) {
  const tone = useTone();
  // The plan is read against the budgets as they were when it was made, so doing it doesn't rewrite its own words.
  const [cats] = useState(() => useStore.getState().categories);
  const { doIt, undo } = useDid.getState();
  const say = planCopy[lang];
  // On a short phone the last line would hide behind the button.
  const short = useWindowDimensions().height < 780;
  const [did, setDid] = useState<string>();
  const [back, setBack] = useState(false);
  // Setting the money aside is the point of it, not one of the changes.
  const others = plan.steps.filter((s) => s.do !== 'set_aside');
  const changes = others.length ? others : plan.steps;
  const own = cats.find((c) => c.id === plan.want.categoryId)!;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ marginTop: -8 }} contentContainerStyle={{ gap: short ? 16 : 22, paddingTop: 8, paddingBottom: 16 }}>
        <Rise still={still}>
          <T w="s" accessibilityRole="header" accessibilityLiveRegion="polite" color={tone.ink} style={{ fontSize: 32, lineHeight: 39, letterSpacing: -1 }}>{a.headline}</T>
        </Rise>
        {plan.steps.length ? <Budget lang={lang} plan={plan} own={own} still={still} /> : null}
        {plan.steps.length ? (
          <View style={{ gap: 14 }}>
            {changes.map((s, i) => {
              const line = stepLine(s, cats, lang);
              return (
                <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                  <Tick on={!!did && !back} still={still} />
                  <View style={{ flex: 1 }}>
                    <T w="m" color={tone.ink} style={{ fontSize: 17, lineHeight: 24 }}>{line.title}</T>
                    <T color={tone.sub} style={{ fontSize: 14, lineHeight: 20 }}>{line.note}</T>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
        <T color={plan.steps.length ? tone.sub : tone.ink} accessibilityLiveRegion="polite" style={{ fontSize: 16, lineHeight: 24 }}>{back ? say.undone : did ? say.done : a.text}</T>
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
  <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}><View style={{ width: 3, height: 12, borderRadius: 1.5, backgroundColor: color }} /><T size="small" color={useTone().sub}>{text}</T></View>
);
