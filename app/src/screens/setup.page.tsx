import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirmedRent, tell } from '../core/about.ts';
import { APP_BUDGETS, appOn, appsToShow, budgetOn, switchApp, switchBudget } from '../core/apps.ts';
import { firstBudgets } from '../core/budgets.ts';
import { dueDate, rupees } from '../core/format.ts';
import { goalState } from '../core/goal.ts';
import { monthlyPlan, hasGoal } from '../core/money.ts';
import { AutomationSteps, TryIt } from '../features/AutomationSteps.tsx';
import { FirstRun } from '../features/start/FirstRun.tsx';
import { useAlerts } from '../features/start/useAlerts.ts';
import { usePermissions } from '../features/start/usePermissions.ts';
import { guard } from '../guard';
import type { GuardPermission } from '../guard/types.ts';
import { goalCopy } from '../i18n/goal.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { useAbout } from '../state/about.ts';
import { world } from '../state/did.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { now, useStore } from '../state/store.ts';
import { useVisits } from '../state/visits.ts';
import { digits, grouped } from '../ui/digits.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Button, Card, Chip, feedback, OnPage, Panel, Section, T, Tap, typed, Whisper } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Segments } from '../ui/Segments.tsx';
import { Fade } from '../ui/Fade.tsx';
import { c, EDGE, PAD, radius, RING, tall } from '../ui/tokens.ts';


/** A quiet filled box to type in. Its ring fades in over it, so nothing inside moves when it is chosen. */
function Box({ label, focus, children }: { label: string; focus: boolean; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <OnPage><T size="small" w="m" color={c.onSky}>{label}</T></OnPage>
      <View style={{ height: tall.button, borderRadius: radius.inner, backgroundColor: c.panel, flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: PAD }}>
        {children}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius.inner, borderWidth: RING, borderColor: c.ink, opacity: focus ? 1 : 0, transitionProperty: 'opacity', transitionDuration: 120 }]} />
      </View>
    </View>
  );
}
const field = { flex: 1, minWidth: 0, height: tall.button } as const;

function Field({ label, value, onChange, unit, hint, rupee = true }: { label: string; value: number; onChange: (n: number) => void; unit?: string; hint?: string; rupee?: boolean }) {
  const [focus, setFocus] = useState(false);
  return (
    <Box label={label} focus={focus}>
      {rupee ? <T w="s" size="big" color={value ? c.ink : c.sub}>₹</T> : null}
      <TextInput
        accessibilityLabel={label}
        value={grouped(value)}
        onChangeText={(s) => onChange(digits(s))}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        keyboardType="number-pad"
        placeholder={hint}
        placeholderTextColor={c.sub}
        style={[typed('en-IN', 'big', 's'), field]}
      />
      {unit ? <T size="small" color={c.sub}>{unit}</T> : null}
    </Box>
  );
}

/** Reading messages is offered on the Add screen, not here. */
type Need = Exclude<GuardPermission, 'messages'>;
const NEEDS: { id: Need; icon: IconName }[] = [
  { id: 'usage', icon: 'phone' },
  { id: 'live', icon: 'over' },
  { id: 'overlay', icon: 'over' },
  { id: 'microphone', icon: 'mic' },
  { id: 'notifications', icon: 'bell' },
];

function Permissions() {
  const { state, ask, simulated, native, shown, onePlus } = usePermissions();
  const t = useCopy().copy.setup.needs;
  const ios = guard.platform === 'ios';
  return (
    <>
      {/* Said before the first button, not after the last. */}
      {simulated && !ios ? <Whisper>{t.preview}</Whisper> : null}
      {ios ? <Card><AutomationSteps /></Card> : null}
      <Panel>
        {NEEDS.filter((n) => n.id !== (native ? 'overlay' : 'live') && !(ios && n.id === 'usage')).map((n, i) => {
          const on = state[n.id] === 'granted';
          const { title, note } = t[n.id];
          return (
            <Row
              key={n.id} first={!i} icon={n.icon} title={title} note={note}
              act={on ? (
                <Tap accessibilityLabel={t.allowedLabel(title)} disabled={!simulated} onPress={() => void ask(n.id)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="check" size={16} /><T size="small" w="m">{t.allowed}</T>
                </Tap>
              ) : <Chip label={t.allow} said={t.allowLabel(title)} onPress={() => void ask(n.id)} />} />
          );
        })}
        {!simulated && shown ? <Row title={t.show} onPress={() => void guard.preview('food')} /> : null}
      </Panel>
      {native && onePlus ? <OnPage><T size="small" color={c.onSky}>{t.onePlus}</T></OnPage> : null}
      {ios ? <OnPage><TryIt /></OnPage> : simulated ? null : <Whisper>{t.restricted}</Whisper>}
    </>
  );
}

/** The first run. After it, the few settings nothing else offers, each on its own small page that saves and goes back. */
export default function Setup({ startAt }: { startAt?: 'goal' } = {}) {
  const [first] = useState(() => !useStore.getState().ready);
  const { step, demo } = useLocalSearchParams<{ step?: string; /** The live demo's first run, whose answers make an invented month. */ demo?: string }>();
  if (first || (demo && Platform.OS === 'web')) return <FirstRun demo={!first} initialScene={startAt} />;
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
      pinned={save ? <View style={{ paddingHorizontal: EDGE, paddingTop: 12, paddingBottom: Math.max(inset.bottom, 12), backgroundColor: c.page }}><Fade /><Button label={t.save} disabled={save.blocked} onPress={() => { save.keep(); leave(); }} /></View> : undefined}>
      <OnPage><T color={c.onSky}>{note}</T></OnPage>
      {children}
    </Screen>
  );
}

function Pay() {
  const s = useStore();
  const t = useCopy().copy.setup.pay;
  const rent = confirmedRent(useAbout((a) => a.book), s.profile.rent, now());
  // Half-typed numbers stay here until Save, so leaving midway can't save a zero.
  const [d, setD] = useState({ pay: s.profile.monthlyPay, rent: rent?.amount ?? 0 });
  const keep = () => {
    // Someone who skipped this at the start has only the default budgets. Their first salary is what makes a plan.
    const first = !s.profile.monthlyPay && !s.spends.length;
    // A sample rent known only from their answers must not reserve another bill in the bank.
    const separate = s.demo && s.profile.rent === undefined && rent !== undefined;
    s.setProfile({ monthlyPay: d.pay, ...(!separate && { rent: d.rent || undefined }) });
    if (d.rent !== (rent?.amount ?? 0)) {
      useAbout.setState(({ book }) => ({ book: tell(book, [{ key: 'bill', subject: 'rent', value: { ...rent, amount: d.rent } }], 'chose', now()) }));
    }
    if (first) for (const k of firstBudgets(s.categories, [], { pay: d.pay, bills: d.rent, goal: Math.min(s.goal.target, monthlyPlan(s.goal)) }, now())) s.saveCategory(k);
  };
  return (
    <Page title={t.title} note={t.note} save={{ blocked: !d.pay, keep }}>
      <Field label={t.pay} value={d.pay} onChange={(pay) => setD((x) => ({ ...x, pay }))} hint={t.payHint} />
      <Field label={t.rent} value={d.rent} onChange={(rent) => setD((x) => ({ ...x, rent }))} hint={t.rentHint} />
    </Page>
  );
}

function GoalPage() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const t = copy.setup.goal;
  const { page: say, did } = goalCopy[lang];
  const today = now();
  const [d, setD] = useState(s.goal);
  const set = (g: Partial<typeof d>) => setD((x) => ({ ...x, ...g }));
  // What it asks of a month from here on, with what is there already.
  const g = goalState({ ...world(), goal: d }, today);
  const here = hasGoal(s.goal);
  const [naming, setNaming] = useState(false);
  const away = (line: string, change: () => void) => { feedback('confirm'); const undo = andBack(useStore, change); leave(); justDid(line, undo); };
  const free = goalState(world(), today).wallet;
  return (
    <Page title={t.title} note={t.note} save={{ blocked: !d.name.trim() || !hasGoal(d), keep: () => s.setGoal({ ...d, name: d.name.trim() }) }}>
      <Box label={t.name} focus={naming}>
        <TextInput accessibilityLabel={t.nameLabel} value={d.name} onChangeText={(name) => set({ name: name.slice(0, 28) })} onFocus={() => setNaming(true)} onBlur={() => setNaming(false)} placeholder={t.nameHint} placeholderTextColor={c.sub} style={[typed(lang, 'big', 's'), field]} />
      </Box>
      <Field label={t.amount} value={d.target} onChange={(target) => set({ target })} />
      <View style={{ gap: 8 }}>
        <OnPage><T size="small" w="m" color={c.onSky}>{t.when}</T></OnPage>
        {/* Four lengths of the same thing, so they sit in one line and the choice slides between them. */}
        <Segments options={[60, 90, 180, 365].map((n): [number, string] => [n, n === 365 ? t.year : t.months(Math.round(n / 30))])} value={d.planDays} onPick={(planDays) => set({ planDays })} />
      </View>
      {hasGoal(d) && g.left ? (
        <Card style={{ gap: 4 }}>
          <T size="big" w="s">{g.fits ? say.pace(g.monthly, dueDate(g.by, today, lang)) : +g.by <= +today ? say.passed(dueDate(g.by, today, lang)) : say.tooMuch(dueDate(g.by, today, lang), g.monthly)}</T>
          {g.leaves === undefined ? null : <T color={c.sub}>{g.leaves > 0 ? say.leaves(Math.floor(g.leaves / 100) * 100) : say.leavesNone}</T>}
        </Card>
      ) : null}
      {here ? (
        <Section>
          <Row first title={s.goal.paused ? say.again : say.pause} note={s.goal.paused ? undefined : say.pausedNote} onPress={() => (s.goal.paused ? away(say.again, () => s.setGoal({ paused: undefined })) : away(did.paused(s.goal.name, free), () => s.setGoal({ paused: true })))} />
          <Row title={say.remove} onPress={() => { feedback('confirm'); const undo = s.finishGoal(); leave(); justDid(did.removed(s.goal.name, free), undo); }} />
        </Section>
      ) : null}
    </Page>
  );
}

/** Each tap is saved at once, so there is nothing to confirm. */
function Apps() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const t = copy.setup;
  const alerts = useAlerts();
  const here = useVisits((v) => v.apps);
  const listed = appsToShow(here, s.demo);
  const { apps: choices } = s.profile;
  return (
    <Page title={t.apps.title} note={t.apps.note}>
      {alerts.on === undefined ? null : <Panel><Row first icon="bell" title={t.apps.alerts} note={alerts.on ? undefined : t.apps.off} on={alerts.on} onPress={alerts.toggle} /></Panel>}
      {APP_BUDGETS.map((id) => {
        const k = s.categories.find((x) => x.id === id);
        if (!k) return null;
        const apps = listed(id);
        const on = budgetOn(choices, id);
        const left = apps.filter((a) => appOn(choices, a)).length;
        return (
          <Panel key={id}>
            <Row
              first icon={k.icon} title={categoryWords(lang, k).name} note={!apps.length ? t.apps.none : on && left < apps.length ? t.apps.some(left, apps.length) : undefined}
              on={on} open={on && apps.length > 0} onPress={() => s.setProfile({ apps: switchBudget(choices, id, !on, here) })}>
              {/* The last row has its own room below, and the card has some too. */}
              <View style={{ marginBottom: -12 }}>
                {apps.map((a) => {
                  const its = choices?.[a.pkg] !== false;
                  return <Row key={a.pkg} title={a.name} on={its} onPress={() => s.setProfile({ apps: switchApp(choices, a.pkg, !its) })} />;
                })}
              </View>
            </Row>
          </Panel>
        );
      })}
      <Section>
        <Row first title={t.needs.title} note={t.needs.note} onPress={() => router.push('/setup?step=6')} />
      </Section>
    </Page>
  );
}

function Needs() {
  const t = useCopy().copy.setup.needs;
  return <Page title={t.title} note={t.note}><Permissions /></Page>;
}

/** The numbers are the links other screens already use. */
const PAGES: Record<string, () => ReactNode> = { 2: Pay, 4: GoalPage, 5: Apps, apps: Apps, 6: Needs };
