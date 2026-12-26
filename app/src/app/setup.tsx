import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInRight, FadeInLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WATCHABLE } from '../core/apps.ts';
import { oneDecimal, rupees } from '../core/format.ts';
import { dailyPlan, dayKey, goalState, hoursOfWork } from '../core/money.ts';
import type { Lang } from '../core/types.ts';
import { guard } from '../guard';
import type { GuardPermission, PermissionState } from '../guard/types.ts';
import { now, useStore } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Amount, Badge, Button, Card, CategoryBadge, noOutline, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, font, night, radius } from '../ui/tokens.ts';

const STEPS = 6;
const LANGS: [Lang, string, string][] = [['hi-IN', 'हिन्दी', 'Hindi'], ['en-IN', 'English', 'You can mix in Hindi'], ['mr-IN', 'मराठी', 'Marathi']];
const digits = (s: string) => Number(s.replace(/\D/g, '').slice(0, 8));
const grouped = (n: number) => (n ? rupees(n).slice(1) : '');

function Field({ label, value, onChange, unit, hint, rupee = true }: { label: string; value: number; onChange: (n: number) => void; unit?: string; hint?: string; rupee?: boolean }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T color={c.sub} style={{ fontSize: 14 }}>{label}</T>
      <View style={{ height: 54, borderRadius: radius.button, borderWidth: focus ? 2 : 1, borderColor: focus ? c.ink : c.step, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: focus ? 15 : 16 }}>
        {rupee ? <T w="s" size="big">₹</T> : null}
        <TextInput
          accessibilityLabel={label}
          value={grouped(value)}
          onChangeText={(s) => onChange(digits(s))}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          keyboardType="number-pad"
          placeholder={hint}
          placeholderTextColor={c.sub}
          style={[{ flex: 1, minWidth: 0, padding: 0, fontFamily: font.s, fontSize: 18, color: c.ink }, noOutline]}
        />
        {unit ? <T w="m" color={c.sub} style={{ fontSize: 14 }}>{unit}</T> : null}
      </View>
    </View>
  );
}

function Stepper({ value, by, min, onChange, label }: { value: number; by: number; min: number; onChange: (n: number) => void; label: string }) {
  const side = (sign: 1 | -1) => (
    <Tap accessibilityLabel={`${label}, ${sign > 0 ? 'more' : 'less'}`} disabled={sign < 0 && value <= min} onPress={() => onChange(Math.max(min, value + sign * by))} style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center', opacity: sign < 0 && value <= min ? 0.35 : 1 }}>
      <T w="s" size="big">{sign > 0 ? '+' : '−'}</T>
    </Tap>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {side(-1)}
      <T w="s" style={{ width: 68, textAlign: 'center' }}>{rupees(value)}</T>
      {side(1)}
    </View>
  );
}

const NEEDS: { id: GuardPermission; icon: IconName; title: string; why: string }[] = [
  { id: 'usage', icon: 'phone', title: 'Which app is open', why: 'So your budget appears only in the apps you picked.' },
  { id: 'live', icon: 'layers', title: 'Beside the camera', why: 'Your phone shows the amount at the top, like a timer or a delivery.' },
  { id: 'overlay', icon: 'layers', title: 'Show over other apps', why: 'Lets the amount sit at the top of the screen.' },
  { id: 'microphone', icon: 'mic', title: 'Microphone', why: 'So you can say what you’re buying.' },
  { id: 'notifications', icon: 'message', title: 'Notifications', why: 'A nudge before a payment leaves, at most one a day.' },
];

function Permissions() {
  const [state, setState] = useState<Partial<Record<GuardPermission, PermissionState>>>({});
  const simulated = guard.platform !== 'android';
  useEffect(() => {
    if (simulated) return;
    const refresh = () => void guard.permissions().then(setState);
    refresh();
    // The user grants these on system pages, so check again each time they come back.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, [simulated]);
  const ask = async (id: GuardPermission) => {
    if (simulated) return setState((s) => ({ ...s, [id]: s[id] === 'granted' ? 'denied' : 'granted' }));
    const r = await guard.request(id);
    setState((s) => ({ ...s, [id]: r }));
  };
  // Phones that can draw the amount themselves don't need our own bubble.
  const native = !simulated && state.live !== 'unavailable';
  const shown = state[native ? 'live' : 'overlay'] === 'granted';
  const onePlus = Platform.OS === 'android' && Platform.constants.Brand.toLowerCase() === 'oneplus';
  return (
    <>
      <Card style={{ paddingHorizontal: 16 }}>
        {NEEDS.filter((n) => n.id !== (native ? 'overlay' : 'live')).map((n, i) => {
          const on = state[n.id] === 'granted';
          return (
            <View key={n.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
              <Badge icon={n.icon} />
              <View style={{ flex: 1 }}><T w="m">{n.title}</T><T size="small" color={c.sub}>{n.why}</T></View>
              <Tap accessibilityLabel={`${n.title}, ${on ? 'allowed' : 'allow'}`} disabled={on && !simulated} onPress={() => void ask(n.id)} style={{ width: 82, minHeight: 44, borderRadius: 12, backgroundColor: on ? c.savedSoft : c.ink, alignItems: 'center', justifyContent: 'center' }}>
                <T w="s" color={on ? c.saved : '#fff'} style={{ fontSize: 14 }}>{on ? 'Allowed' : 'Allow'}</T>
              </Tap>
            </View>
          );
        })}
      </Card>
      {!simulated && shown ? (
        <Tap onPress={() => void guard.preview('food')} style={{ minHeight: 48, borderRadius: radius.button, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><T w="s">Show me how it looks</T></Tap>
      ) : null}
      {native && onePlus ? (
        <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>OnePlus also has its own switch: Settings, Notifications & Quick Settings, Live Alerts, then turn on SpendIQ.</T>
      ) : null}
      <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>
        {simulated ? 'This is a preview, so nothing is really switched on.' : 'If Android says a setting is restricted: open Settings, Apps, SpendIQ, tap the three dots, then “Allow restricted settings”.'}
      </T>
    </>
  );
}

export default function Setup() {
  const s = useStore();
  const from = Number(useLocalSearchParams<{ step?: string }>().step ?? 1);
  const [step, setStep] = useState(Math.min(STEPS, Math.max(1, from || 1)));
  const [back, setBack] = useState(false);
  const reduced = useReducedMotion();
  const inset = useSafeAreaInsets();
  const again = s.ready;
  // Coming back from More edits one part, then returns.
  const last = again && step <= 4 ? 4 : STEPS;
  const [before] = useState(() => ({ goal: s.goal, reached: goalState(s.goal, s.skips, now()).left === 0 }));
  // Half-typed numbers stay here until Continue, so leaving midway can't save a zero.
  const [d, setD] = useState({ pay: s.profile.monthlyPay, hours: s.profile.monthlyHours, rent: s.profile.rent ?? 0, goal: s.goal });
  const setGoal = (g: Partial<typeof d.goal>) => setD((x) => ({ ...x, goal: { ...x.goal, ...g } }));
  const keep = () => {
    if (d.pay > 0 && d.hours > 0) s.setProfile({ monthlyPay: d.pay, monthlyHours: d.hours, rent: d.rent || undefined });
    if (d.goal.name.trim() && d.goal.target > 0) {
      // A new goal after a finished one starts from zero.
      const fresh = before.reached && (before.goal.name !== d.goal.name || before.goal.target !== d.goal.target);
      s.setGoal({ ...d.goal, name: d.goal.name.trim(), ...(fresh ? { startedOn: dayKey(now()) } : null) });
    }
  };
  const go = (n: number) => { if (n > step) keep(); setBack(n < step); setStep(n); };
  const finish = (sample: boolean) => {
    keep();
    if (!again) {
      s.finishSetup(sample);
      return router.replace('/');
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  const typed = { monthlyPay: d.pay, monthlyHours: d.hours };
  const hour = d.hours ? Math.round(d.pay / d.hours) : 0;
  const total = s.categories.reduce((n, k) => n + k.limit, 0);
  const free = s.profile.monthlyPay - (s.profile.rent ?? 0) - total;
  const plan = dailyPlan(d.goal);

  const pages: { title: string; note: string; body: ReactNode; blocked?: boolean }[] = [
    {
      title: 'Know what’s left before you spend',
      note: 'Choose the language you want to use.',
      body: (
        <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
          {LANGS.map(([id, name, sub]) => {
            const on = s.profile.lang === id;
            return (
              <Tap key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => s.setProfile({ lang: id })} style={{ minHeight: 72, borderRadius: radius.card, backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.ink : c.step, paddingHorizontal: on ? 17 : 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View><T w="s" size="big">{name}</T><T color={c.sub} style={{ fontSize: 14 }}>{sub}</T></View>
                {on ? <Icon name="check" weight={2.25} /> : null}
              </Tap>
            );
          })}
        </View>
      ),
    },
    {
      title: 'Your pay and hours',
      note: 'I turn prices into hours of your work.',
      blocked: !d.pay || !d.hours,
      body: (
        <>
          <Field label="Monthly pay" value={d.pay} onChange={(pay) => setD((x) => ({ ...x, pay }))} hint="Take-home pay" />
          <Field label="Working hours a month" value={d.hours} onChange={(n) => setD((x) => ({ ...x, hours: Math.min(n, 744) }))} unit="hours" rupee={false} />
          <Field label="Monthly rent, optional" value={d.rent} onChange={(rent) => setD((x) => ({ ...x, rent }))} hint="Add rent" />
          {hour ? (
            <View style={{ backgroundColor: night.bg, borderRadius: 28, padding: 20, gap: 10, marginTop: 4 }}>
              <T color={night.sub} style={{ fontSize: 14 }}>{`An hour of your work is ${rupees(hour)}, so`}</T>
              <T w="s" color={night.ink} style={{ fontSize: 24, lineHeight: 31, letterSpacing: -0.6 }}>{`a ₹500 biryani costs you ${oneDecimal(hoursOfWork(500, typed))} hours.`}</T>
              <T color={night.sub}>I’ll tell you this before you pay.</T>
            </View>
          ) : null}
        </>
      ),
    },
    {
      title: 'A limit for what you’d like to watch',
      note: 'Start loose. I’ll suggest changes once I’ve seen a real month.',
      body: (
        <>
          <Card style={{ paddingHorizontal: 16 }}>
            {s.categories.map((k, i) => (
              <View key={k.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
                <CategoryBadge icon={k.icon} />
                <T w="m" style={{ flex: 1 }}>{k.name}</T>
                <Stepper label={k.name} value={k.limit} by={500} min={500} onChange={(limit) => s.saveCategory({ ...k, limit })} />
              </View>
            ))}
          </Card>
          <Card style={{ paddingHorizontal: 18, paddingVertical: 16, gap: 2 }}>
            <T color={c.sub} style={{ fontSize: 14 }}>{free >= 0 ? 'Left for savings, bills and the rest' : 'More than you earn, by'}</T>
            <Amount value={Math.abs(free)} size="title" w="s" color={free < 0 ? c.low : c.ink} />
          </Card>
        </>
      ),
    },
    {
      title: 'What are you saving for?',
      note: 'Every purchase you skip moves this closer.',
      blocked: !d.goal.name.trim() || !d.goal.target,
      body: (
        <>
          <View style={{ gap: 6 }}>
            <T color={c.sub} style={{ fontSize: 14 }}>Name it</T>
            <TextInput accessibilityLabel="Goal name" value={d.goal.name} onChangeText={(name) => setGoal({ name: name.slice(0, 28) })} placeholder="A trip, a phone, a cushion" placeholderTextColor={c.sub} style={[{ height: 54, borderRadius: radius.button, borderWidth: 1, borderColor: c.step, backgroundColor: c.card, paddingHorizontal: 16, fontFamily: font.s, fontSize: 18, color: c.ink }, noOutline]} />
          </View>
          <Field label="How much" value={d.goal.target} onChange={(target) => setGoal({ target })} />
          <View style={{ gap: 6 }}>
            <T color={c.sub} style={{ fontSize: 14 }}>By when</T>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[60, 90, 180, 365].map((n) => {
                const on = d.goal.planDays === n;
                return <Tap key={n} accessibilityState={{ selected: on }} onPress={() => setGoal({ planDays: n })} style={{ flex: 1, minHeight: 48, borderRadius: radius.button, backgroundColor: on ? c.ink : c.card, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={on ? '#fff' : c.ink} style={{ fontSize: 14 }}>{n === 365 ? '1 year' : `${Math.round(n / 30)} months`}</T></Tap>;
              })}
            </View>
          </View>
          <Card style={{ paddingHorizontal: 18, paddingVertical: 16, gap: 2 }}>
            <T color={c.sub} style={{ fontSize: 14 }}>That works out to</T>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><Amount value={Math.round(plan)} size="title" w="s" /><T color={c.sub}>a day</T></View>
          </Card>
        </>
      ),
    },
    {
      title: 'Where should I speak up?',
      note: 'I’ll show your budget when one of these opens.',
      body: (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, justifyContent: 'space-between' }}>
          {WATCHABLE.map((a) => {
            const on = s.profile.watchedApps.includes(a.pkg);
            const k = s.categories.find((x) => x.id === a.categoryId);
            return (
              <Tap key={a.pkg} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => s.setProfile({ watchedApps: on ? s.profile.watchedApps.filter((p) => p !== a.pkg) : [...s.profile.watchedApps, a.pkg] })} style={{ width: '48.8%', minHeight: 64, borderRadius: radius.card, backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.ink : c.step, paddingHorizontal: on ? 13 : 14, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}><T w="s">{a.name}</T><T size="small" color={c.sub}>{k?.name ?? 'Other'}</T></View>
                {on ? <Icon name="check" size={18} weight={2.25} /> : null}
              </Tap>
            );
          })}
        </View>
      ),
    },
    { title: 'Four things I need', note: 'You can turn any of these off later.', body: <Permissions /> },
  ];
  const page = pages[step - 1];

  return (
    <View style={{ flex: 1, backgroundColor: c.page, paddingTop: Math.max(inset.top, 12), paddingBottom: Math.max(inset.bottom, 20) }}>
      <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 }}>
        {step > 1 || again ? (
          <Tap accessibilityLabel="Back" onPress={() => (step > (again ? from : 1) ? go(step - 1) : router.canGoBack() ? router.back() : router.replace('/more'))} style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" /></Tap>
        ) : null}
        <View accessible accessibilityLabel={`Step ${step} of ${STEPS}`} style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
          {pages.map((p, i) => <View key={p.title} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? c.ink : c.step }} />)}
        </View>
      </View>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 }}>
        <Animated.View entering={reduced ? undefined : (back ? FadeInLeft : FadeInRight).duration(260)} style={{ gap: 14 }}>
          <View style={{ gap: 8, paddingBottom: 6 }}>
            <T size="title" w="s" accessibilityRole="header">{page.title}</T>
            <T color={c.sub} style={{ fontSize: 16, lineHeight: 23 }}>{page.note}</T>
          </View>
          {page.body}
        </Animated.View>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 4 }}>
        <Button label={step < last ? 'Continue' : again ? 'Save' : 'Finish'} disabled={page.blocked} onPress={() => (step === last ? finish(true) : go(step + 1))} />
        {step === 1 && !again ? <Tap onPress={() => finish(true)} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={c.sub}>Look around with a sample month</T></Tap> : null}
        {step === STEPS && !again ? <Tap onPress={() => finish(false)} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={c.sub}>Start empty instead</T></Tap> : null}
      </View>
    </View>
  );
}
