import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { AppState, Platform, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInRight, FadeInLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WATCHABLE } from '../core/apps.ts';
import { oneDecimal, rupees } from '../core/format.ts';
import { dailyPlan, dayKey, goalState, hoursOfWork } from '../core/money.ts';
import type { Lang } from '../core/types.ts';
import { AutomationSteps, TryIt } from '../features/AutomationSteps.tsx';
import { guard } from '../guard';
import type { GuardPermission, PermissionState } from '../guard/types.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords, otherWords } from '../i18n/words.ts';
import { now, useStore } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Amount, Badge, Button, Card, CategoryBadge, noOutline, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, deva, font, night, radius } from '../ui/tokens.ts';

const STEPS = 6;
const LANGS: [Lang, string][] = [['hi-IN', 'हिन्दी'], ['en-IN', 'English'], ['mr-IN', 'मराठी']];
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
  const t = useCopy().copy.setup;
  const side = (sign: 1 | -1) => (
    <Tap accessibilityLabel={sign > 0 ? t.more(label) : t.less(label)} disabled={sign < 0 && value <= min} onPress={() => onChange(Math.max(min, value + sign * by))} style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center', opacity: sign < 0 && value <= min ? 0.35 : 1 }}>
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

/** Reading messages is offered on the Add screen, not here. */
type Need = Exclude<GuardPermission, 'messages'>;
const NEEDS: { id: Need; icon: IconName }[] = [
  { id: 'usage', icon: 'phone' },
  { id: 'live', icon: 'layers' },
  { id: 'overlay', icon: 'layers' },
  { id: 'microphone', icon: 'mic' },
  { id: 'notifications', icon: 'message' },
];

function Permissions() {
  const [state, setState] = useState<Partial<Record<GuardPermission, PermissionState>>>({});
  const t = useCopy().copy.setup.needs;
  const simulated = guard.platform === 'web';
  const ios = guard.platform === 'ios';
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
      {ios ? <AutomationSteps /> : null}
      <Card style={{ paddingHorizontal: 16 }}>
        {NEEDS.filter((n) => n.id !== (native ? 'overlay' : 'live') && !(ios && n.id === 'usage')).map((n, i) => {
          const on = state[n.id] === 'granted';
          const { title, note } = t[n.id];
          return (
            <View key={n.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
              <Badge icon={n.icon} />
              <View style={{ flex: 1 }}><T w="m">{title}</T><T size="small" color={c.sub}>{note}</T></View>
              <Tap accessibilityLabel={on ? t.allowedLabel(title) : t.allowLabel(title)} disabled={on && !simulated} onPress={() => void ask(n.id)} style={{ width: 82, minHeight: 44, borderRadius: 12, backgroundColor: on ? c.savedSoft : c.ink, alignItems: 'center', justifyContent: 'center' }}>
                <T w="s" color={on ? c.saved : '#fff'} style={{ fontSize: 14 }}>{on ? t.allowed : t.allow}</T>
              </Tap>
            </View>
          );
        })}
      </Card>
      {!simulated && shown ? (
        <Tap onPress={() => void guard.preview('food')} style={{ minHeight: 48, borderRadius: radius.button, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><T w="s">{t.show}</T></Tap>
      ) : null}
      {native && onePlus ? (
        <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>{t.onePlus}</T>
      ) : null}
      {ios ? <TryIt /> : (
        <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>
          {simulated ? t.preview : t.restricted}
        </T>
      )}
    </>
  );
}

export default function Setup() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const t = copy.setup;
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
      title: t.welcome.title,
      note: t.welcome.note,
      body: (
        <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
          {LANGS.map(([id, name]) => {
            const on = s.profile.lang === id;
            return (
              <Tap key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => s.setProfile({ lang: id })} style={{ minHeight: 72, borderRadius: radius.card, backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.ink : c.step, paddingHorizontal: on ? 17 : 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View><T w="s" size="big">{name}</T><T color={c.sub} style={{ fontSize: 14 }}>{t.welcome.langs[id]}</T></View>
                {on ? <Icon name="check" weight={2.25} /> : null}
              </Tap>
            );
          })}
        </View>
      ),
    },
    {
      title: t.pay.title,
      note: t.pay.note,
      blocked: !d.pay || !d.hours,
      body: (
        <>
          <Field label={t.pay.pay} value={d.pay} onChange={(pay) => setD((x) => ({ ...x, pay }))} hint={t.pay.payHint} />
          <Field label={t.pay.hours} value={d.hours} onChange={(n) => setD((x) => ({ ...x, hours: Math.min(n, 744) }))} unit={t.pay.hoursUnit} rupee={false} />
          <Field label={t.pay.rent} value={d.rent} onChange={(rent) => setD((x) => ({ ...x, rent }))} hint={t.pay.rentHint} />
          {hour ? (
            <View style={{ backgroundColor: night.bg, borderRadius: 28, padding: 20, gap: 10, marginTop: 4 }}>
              <T color={night.sub} style={{ fontSize: 14 }}>{t.pay.hourIs(hour)}</T>
              <T w="s" color={night.ink} style={{ fontSize: 24, lineHeight: 31, letterSpacing: -0.6 }}>{t.pay.costs(oneDecimal(hoursOfWork(500, typed)))}</T>
              <T color={night.sub}>{t.pay.promise}</T>
            </View>
          ) : null}
        </>
      ),
    },
    {
      title: t.limits.title,
      note: t.limits.note,
      body: (
        <>
          <Card style={{ paddingHorizontal: 16 }}>
            {s.categories.map((k, i) => (
              <View key={k.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
                <CategoryBadge icon={k.icon} />
                <T w="m" style={{ flex: 1 }}>{categoryWords(lang, k).name}</T>
                <Stepper label={categoryWords(lang, k).name} value={k.limit} by={500} min={500} onChange={(limit) => s.saveCategory({ ...k, limit })} />
              </View>
            ))}
          </Card>
          <Card style={{ paddingHorizontal: 18, paddingVertical: 16, gap: 2 }}>
            <T color={c.sub} style={{ fontSize: 14 }}>{free >= 0 ? t.limits.free : t.limits.tooMuch}</T>
            <Amount value={Math.abs(free)} size="title" w="s" color={free < 0 ? c.low : c.ink} />
          </Card>
        </>
      ),
    },
    {
      title: t.goal.title,
      note: t.goal.note,
      blocked: !d.goal.name.trim() || !d.goal.target,
      body: (
        <>
          <View style={{ gap: 6 }}>
            <T color={c.sub} style={{ fontSize: 14 }}>{t.goal.name}</T>
            <TextInput accessibilityLabel={t.goal.nameLabel} value={d.goal.name} onChangeText={(name) => setGoal({ name: name.slice(0, 28) })} placeholder={t.goal.nameHint} placeholderTextColor={c.sub} style={[{ height: 54, borderRadius: radius.button, borderWidth: 1, borderColor: c.step, backgroundColor: c.card, paddingHorizontal: 16, fontFamily: lang === 'en-IN' ? font.s : deva.s, fontSize: 18, color: c.ink }, noOutline]} />
          </View>
          <Field label={t.goal.amount} value={d.goal.target} onChange={(target) => setGoal({ target })} />
          <View style={{ gap: 6 }}>
            <T color={c.sub} style={{ fontSize: 14 }}>{t.goal.when}</T>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[60, 90, 180, 365].map((n) => {
                const on = d.goal.planDays === n;
                return <Tap key={n} accessibilityState={{ selected: on }} onPress={() => setGoal({ planDays: n })} style={{ flex: 1, minHeight: 48, borderRadius: radius.button, backgroundColor: on ? c.ink : c.card, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={on ? '#fff' : c.ink} style={{ fontSize: 14 }}>{n === 365 ? t.goal.year : t.goal.months(Math.round(n / 30))}</T></Tap>;
              })}
            </View>
          </View>
          <Card style={{ paddingHorizontal: 18, paddingVertical: 16, gap: 2 }}>
            <T color={c.sub} style={{ fontSize: 14 }}>{t.goal.worksOut}</T>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><Amount value={Math.round(plan)} size="title" w="s" /><T color={c.sub}>{t.goal.aDay}</T></View>
          </Card>
        </>
      ),
    },
    {
      title: t.apps.title,
      note: t.apps.note,
      body: (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, justifyContent: 'space-between' }}>
          {WATCHABLE.map((a) => {
            const on = s.profile.watchedApps.includes(a.pkg);
            const k = s.categories.find((x) => x.id === a.categoryId);
            return (
              <Tap key={a.pkg} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => s.setProfile({ watchedApps: on ? s.profile.watchedApps.filter((p) => p !== a.pkg) : [...s.profile.watchedApps, a.pkg] })} style={{ width: '48.8%', minHeight: 64, borderRadius: radius.card, backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.ink : c.step, paddingHorizontal: on ? 13 : 14, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}><T w="s">{a.name}</T><T size="small" color={c.sub}>{(k ? categoryWords(lang, k) : otherWords(lang)).name}</T></View>
                {on ? <Icon name="check" size={18} weight={2.25} /> : null}
              </Tap>
            );
          })}
        </View>
      ),
    },
    { title: t.needs.title, note: t.needs.note, body: <Permissions /> },
  ];
  const page = pages[step - 1];

  return (
    <View style={{ flex: 1, backgroundColor: c.page, paddingTop: Math.max(inset.top, 12), paddingBottom: Math.max(inset.bottom, 20) }}>
      <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20 }}>
        {step > 1 || again ? (
          <Tap accessibilityLabel={copy.back} onPress={() => (step > (again ? from : 1) ? go(step - 1) : router.canGoBack() ? router.back() : router.replace('/more'))} style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" /></Tap>
        ) : null}
        <View accessible accessibilityLabel={t.step(step, STEPS)} style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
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
        <Button label={step < last ? t.next : again ? t.save : t.finish} disabled={page.blocked} onPress={() => (step === last ? finish(true) : go(step + 1))} />
        {step === 1 && !again ? <Tap onPress={() => finish(true)} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={c.sub}>{t.sample}</T></Tap> : null}
        {step === STEPS && !again ? <Tap onPress={() => finish(false)} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={c.sub}>{t.empty}</T></Tap> : null}
      </View>
    </View>
  );
}
