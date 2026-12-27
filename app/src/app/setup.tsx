import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WATCHABLE } from '../core/apps.ts';
import { firstBudgets } from '../core/budgets.ts';
import { oneDecimal, rupees } from '../core/format.ts';
import { dailyPlan, dayKey, goalState, hasGoal, hoursOfWork } from '../core/money.ts';
import { AutomationSteps, TryIt } from '../features/AutomationSteps.tsx';
import { FirstRun } from '../features/start/FirstRun.tsx';
import { usePermissions } from '../features/start/usePermissions.ts';
import { guard } from '../guard';
import type { GuardPermission } from '../guard/types.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords, otherWords } from '../i18n/words.ts';
import { now, useStore } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Amount, Badge, Button, Card, noOutline, T, Tap } from '../ui/kit.tsx';
import { Screen } from '../ui/Screen.tsx';
import { c, deva, font, night, radius } from '../ui/tokens.ts';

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
  const { state, ask, simulated, native, shown, onePlus } = usePermissions();
  const t = useCopy().copy.setup.needs;
  const ios = guard.platform === 'ios';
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

/** The first run. After it, the few settings nothing else offers, each on its own small page that saves and goes back. */
export default function Setup() {
  const [first] = useState(() => !useStore.getState().ready);
  const { step } = useLocalSearchParams<{ step?: string }>();
  if (first) return <FirstRun />;
  const Page = step ? PAGES[step] : undefined;
  return Page ? <Page /> : <Redirect href="/more" />;
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

function Page({ title, note, children, save }: { title: string; note: string; children: ReactNode; save?: { blocked: boolean; keep(): void } }) {
  const t = useCopy().copy.setup;
  const inset = useSafeAreaInsets();
  return (
    <Screen
      title={title}
      back
      nav={false}
      pinned={save ? <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(inset.bottom, 20) }}><Button label={t.save} disabled={save.blocked} onPress={() => { save.keep(); leave(); }} /></View> : undefined}>
      <T color={c.sub} style={{ fontSize: 16, lineHeight: 23, paddingHorizontal: 4, marginTop: -6, marginBottom: 4 }}>{note}</T>
      {children}
    </Screen>
  );
}

function Pay() {
  const s = useStore();
  const t = useCopy().copy.setup.pay;
  // Half-typed numbers stay here until Save, so leaving midway can't save a zero.
  const [d, setD] = useState({ pay: s.profile.monthlyPay, hours: s.profile.monthlyHours, rent: s.profile.rent ?? 0 });
  const hour = d.hours ? Math.round(d.pay / d.hours) : 0;
  const keep = () => {
    // Someone who skipped this at the start has only the default budgets. Their first salary is what makes a plan.
    const first = !s.profile.monthlyPay && !s.spends.length;
    s.setProfile({ monthlyPay: d.pay, monthlyHours: d.hours, rent: d.rent || undefined });
    if (first) for (const k of firstBudgets(s.categories, [], { pay: d.pay, bills: d.rent, goal: Math.min(s.goal.target, Math.round(dailyPlan(s.goal) * 30)) }, now())) s.saveCategory(k);
  };
  return (
    <Page title={t.title} note={t.note} save={{ blocked: !d.pay || !d.hours, keep }}>
      <Field label={t.pay} value={d.pay} onChange={(pay) => setD((x) => ({ ...x, pay }))} hint={t.payHint} />
      <Field label={t.hours} value={d.hours} onChange={(n) => setD((x) => ({ ...x, hours: Math.min(n, 744) }))} unit={t.hoursUnit} rupee={false} />
      <Field label={t.rent} value={d.rent} onChange={(rent) => setD((x) => ({ ...x, rent }))} hint={t.rentHint} />
      {hour ? (
        <View style={{ backgroundColor: night.bg, borderRadius: 28, padding: 20, gap: 10, marginTop: 4 }}>
          <T color={night.sub} style={{ fontSize: 14 }}>{t.hourIs(hour)}</T>
          <T w="s" color={night.ink} style={{ fontSize: 24, lineHeight: 31, letterSpacing: -0.6 }}>{t.costs(oneDecimal(hoursOfWork(500, { monthlyPay: d.pay, monthlyHours: d.hours })))}</T>
          <T color={night.sub}>{t.promise}</T>
        </View>
      ) : null}
    </Page>
  );
}

function GoalPage() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const t = copy.setup.goal;
  const [was] = useState(() => ({ goal: s.goal, reached: goalState(s.goal, s.skips, now()).left === 0 }));
  const [d, setD] = useState(s.goal);
  const set = (g: Partial<typeof d>) => setD((x) => ({ ...x, ...g }));
  const plan = dailyPlan(d);
  const keep = () => {
    // A new goal after a finished one starts from zero.
    const fresh = was.reached && (was.goal.name !== d.name || was.goal.target !== d.target);
    s.setGoal({ ...d, name: d.name.trim(), ...(fresh ? { startedOn: dayKey(now()) } : null) });
  };
  return (
    <Page title={t.title} note={t.note} save={{ blocked: !d.name.trim() || !hasGoal(d), keep }}>
      <View style={{ gap: 6 }}>
        <T color={c.sub} style={{ fontSize: 14 }}>{t.name}</T>
        <TextInput accessibilityLabel={t.nameLabel} value={d.name} onChangeText={(name) => set({ name: name.slice(0, 28) })} placeholder={t.nameHint} placeholderTextColor={c.sub} style={[{ height: 54, borderRadius: radius.button, borderWidth: 1, borderColor: c.step, backgroundColor: c.card, paddingHorizontal: 16, fontFamily: lang === 'en-IN' ? font.s : deva.s, fontSize: 18, color: c.ink }, noOutline]} />
      </View>
      <Field label={t.amount} value={d.target} onChange={(target) => set({ target })} />
      <View style={{ gap: 6 }}>
        <T color={c.sub} style={{ fontSize: 14 }}>{t.when}</T>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6 }}>
          {[60, 90, 180, 365].map((n) => {
            const on = d.planDays === n;
            return <Tap key={n} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => set({ planDays: n })} style={{ flex: 1, minHeight: 48, borderRadius: radius.button, backgroundColor: on ? c.ink : c.card, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={on ? '#fff' : c.ink} style={{ fontSize: 14 }}>{n === 365 ? t.year : t.months(Math.round(n / 30))}</T></Tap>;
          })}
        </View>
      </View>
      {plan ? <Card style={{ paddingHorizontal: 18, paddingVertical: 16, gap: 2 }}>
        <T color={c.sub} style={{ fontSize: 14 }}>{t.worksOut}</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><Amount value={Math.round(plan)} size="title" w="s" /><T color={c.sub}>{t.aDay}</T></View>
      </Card> : null}
    </Page>
  );
}

/** Each tap is saved at once, so there is nothing to confirm. */
function Apps() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const t = copy.setup;
  return (
    <Page title={t.apps.title} note={t.apps.note}>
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
      <Tap onPress={() => router.push('/setup?step=6')}>
        <Card style={{ paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Badge icon="phone" />
          <View style={{ flex: 1 }}><T w="m">{t.needs.title}</T><T size="small" color={c.sub}>{t.needs.note}</T></View>
          <Icon name="next" size={18} color={c.sub} />
        </Card>
      </Tap>
    </Page>
  );
}

function Needs() {
  const t = useCopy().copy.setup.needs;
  return <Page title={t.title} note={t.note}><Permissions /></Page>;
}

/** The numbers are the links other screens already use. */
const PAGES: Record<string, () => ReactNode> = { 2: Pay, 4: GoalPage, 5: Apps, 6: Needs };
