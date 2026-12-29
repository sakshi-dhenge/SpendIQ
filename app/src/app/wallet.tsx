import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { stepLine } from '../core/ask.ts';
import type { Step } from '../core/plan.ts';
import { act } from '../features/act.ts';
import { useGoal } from '../features/useGoal.ts';
import { rupees } from '../core/format.ts';
import { cushionHas, payOffer } from '../core/goal.ts';
import { goalCopy } from '../i18n/goal.ts';
import { cushionSaid, goalPageCopy } from '../i18n/goalPage.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { world } from '../state/did.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { useNow, useStore } from '../state/store.ts';
import { digits, grouped } from '../ui/digits.ts';
import { Button, Chip, feedback, T, typed } from '../ui/kit.tsx';
import { Sheet } from '../ui/Sheet.tsx';
import { c, PAD, radius, tall } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/goal'));
const CUSHIONS = [2000, 5000, 10_000, 20_000];

/** One amount: into the goal's virtual wallet, out of it, or what should always stay in the bank. `id` is the payday it is the answer to. */
export default function WalletSheet() {
  const { do: what, id, amount, plan } = useLocalSearchParams<{ do?: string; id?: string; amount?: string; plan?: string }>();
  return <Sheet onClose={leave}>{what === 'cushion' ? <Cushion /> : what === 'out' ? <Move out /> : <Move payday={id} ask={Number(amount) || undefined} plan={Number(plan) || undefined} />}</Sheet>;
}

function Type({ label, amount, onChange, onDone }: { label: string; amount: number; onChange: (n: number) => void; onDone: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: tall.button, paddingHorizontal: PAD, borderRadius: radius.inner, backgroundColor: c.soft }}>
      <T w="s" size="big">₹</T>
      <TextInput autoFocus selectTextOnFocus value={grouped(amount)} onChangeText={(x) => onChange(digits(x))} onSubmitEditing={onDone} keyboardType="number-pad" accessibilityLabel={label} style={[typed('en-IN', 'big', 's'), { flex: 1, minWidth: 0, height: tall.button }]} />
    </View>
  );
}
const Head = ({ title, note }: { title: string; note: string }) => <View><T size="big" w="s" accessibilityRole="header">{title}</T><T color={c.sub}>{note}</T></View>;

function Move({ out, payday, ask, plan }: { out?: boolean; payday?: string; /** What a tip named, and the days of the plan it brings. */ ask?: number; plan?: number }) {
  const { goal, categories, setGoal } = useStore();
  const { lang } = useCopy();
  const { sheet: say, ...all } = goalCopy[lang];
  const t = useNow();
  const { l, g, can, money } = useGoal(t);
  const page = goalPageCopy[lang];
  const free = Math.max(0, money.free?.free ?? 0);
  // While the bank doesn't have all of it, taking some out frees nothing, so no amount is offered.
  const most = out ? (g.short ? 0 : g.wallet) : Math.min(can, g.left + g.short);
  // What the goal's page asks for is there already, so putting it aside is one more tap.
  const [amount, setAmount] = useState(() => (out ? 0 : Math.min(most, ask ?? payOffer(l, t, g)?.amount ?? g.each)));
  const over = amount > most;
  const go = (n: number) => {
    if (!n || n > most) return;
    feedback('confirm');
    const step: Step = out ? { do: 'take_out', id: `out-${Date.now().toString(36)}`, amount: n, goal: goal.name } : { do: 'add', id: payday ?? `free-${Date.now().toString(36)}`, by: payday ? 'pay' : 'free', amount: n, goal: goal.name };
    const put = act({ kind: 'do', about: 'goal', steps: [step] });
    const day = plan && ask && n >= ask ? andBack(useStore, () => setGoal({ planDays: plan })) : undefined;
    const undo = () => { day?.(); put?.(); };
    justDid(out && g.checked !== 'now' ? page.tookOut(n) : stepLine(step, categories, lang, true).title, undo);
    leave();
  };
  const title = out ? say.out : say.add(goal.name);
  if (!most) return <View style={{ gap: 16 }}><Head title={title} note={out ? (g.short ? page.cantOut : all.page.empty) : say.none} /></View>;
  return (
    <View style={{ gap: 16 }}>
      <Head title={title} note={out ? (over ? say.outMore : say.has)(most) : over && most < can ? say.enough(goal.name, most) : (over ? say.more : say.free)(free)} />
      <Type label={title} amount={amount} onChange={setAmount} onDone={() => go(amount)} />
      <View style={{ flexDirection: 'row' }}><Chip label={(!out && most < can ? say.rest : say.all)(most)} onPress={() => go(most)} /></View>
      <Button label={out ? page.out : page.aside} disabled={!amount || over} onPress={() => go(amount)} />
      {out ? null : <T size="small" color={c.sub}>{page.wallet}</T>}
    </View>
  );
}

function Cushion() {
  const { profile, setProfile } = useStore();
  const { lang } = useCopy();
  const { cushion: say } = goalCopy[lang];
  const t = useNow();
  const [typing, setTyping] = useState(false);
  const [amount, setAmount] = useState(0);
  const now = profile.cushion ?? 0;
  const keep = (n: number) => {
    feedback('confirm');
    const undo = andBack(useStore, () => setProfile({ cushion: n || undefined }));
    justDid(n ? cushionSaid(n, cushionHas(world(), t), lang) : say.gone, undo);
    leave();
  };
  return (
    <View style={{ gap: 16 }}>
      <Head title={say.ask} note={say.note} />
      {typing ? <Type label={say.ask} amount={amount} onChange={setAmount} onDone={() => amount && keep(amount)} /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[...new Set([...CUSHIONS, ...(now ? [now] : [])])].sort((a, b) => a - b).map((n) => <Chip key={n} pick label={rupees(n)} on={n === now} onPress={() => keep(n)} />)}
          <Chip label={say.other} onPress={() => setTyping(true)} />
        </View>
      )}
      {typing ? <Button label={amount ? say.set(amount) : say.other} disabled={!amount} onPress={() => keep(amount)} /> : now ? <Button kind="soft" label={say.remove} onPress={() => keep(0)} /> : null}
    </View>
  );
}
