import { useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import type { Choice, NowCard } from '../brain/now.ts';
import type { JobCard } from '../core/jobs.ts';
import { planCopy } from '../i18n/plan.ts';
import { readAmount } from '../services/parse.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Badge, Bar, Card, noOutline, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';
import { act } from './act.ts';
import { JobLead } from './JobLead.tsx';
import { ChoicePair, useRenewal } from './Renewal.tsx';

/** The one thing that matters now. It leads by its size and its one black button. Black surfaces are kept for when we speak over another app. */
export function Lead({ card, onDone }: { card: NowCard; /** Called with the undo, when there is something to undo. */ onDone: (undo?: () => void) => void }) {
  const reduced = useReducedMotion();
  const accent = card.tone === 'low' ? c.low : card.tone === 'saved' ? c.saved : c.ink;
  return (
    <Animated.View key={card.id} entering={reduced ? undefined : FadeInDown.duration(320)} exiting={reduced ? undefined : FadeOut.duration(120)} style={{ backgroundColor: c.card, borderRadius: radius.card, padding: 18, gap: 12 }}>
      {'job' in card ? <JobLead card={card as JobCard} /> : card.charge ? <Renewing card={card} charge={card.charge} /> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
            <T size="small" color={c.sub}>{card.why}</T>
          </View>
          <Words title={card.title} body={card.body} />
          {card.fraction !== undefined ? <Bar fraction={card.fraction} height={6} color={accent} /> : null}
          {card.choices ? <Answers choices={card.choices} onDone={onDone} /> : card.action && card.action.do.kind !== 'how_much' ? (
            <Tap onPress={() => { const { do: it } = card.action!; if (it.kind !== 'how_much') onDone(act(it)); }} style={{ minHeight: 48, borderRadius: radius.button, backgroundColor: c.ink, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
              {card.action.do.kind === 'talk' ? <Icon name="mic" size={18} color="#fff" /> : null}
              <T w="s" color="#fff">{card.action.label}</T>
            </Tap>
          ) : null}
        </>
      )}
    </Animated.View>
  );
}

const Words = ({ title, body }: { title: string; body: string }) => (
  <View style={{ gap: 6 }}>
    <T w="s" style={{ fontSize: 23, lineHeight: 29, letterSpacing: -0.5 }}>{title}</T>
    <T color={c.sub}>{body}</T>
  </View>
);

function Renewing({ card, charge }: { card: NowCard; charge: NonNullable<NowCard['charge']> }) {
  const { steps, choices } = useRenewal(charge.due, charge.asking);
  return (
    <>
      <T size="small" color={c.sub}>{card.why}</T>
      <Words title={steps?.title ?? card.title} body={steps?.body ?? card.body} />
      <ChoicePair lead choices={choices} />
    </>
  );
}

/** One to three answers. "Something else" opens a line to type the amount in. */
function Answers({ choices, onDone }: { choices: Choice[]; onDone: (undo?: () => void) => void }) {
  const say = planCopy[useStore((s) => s.profile.lang)];
  const [asking, setAsking] = useState<string>();
  const [draft, setDraft] = useState('');
  const amount = readAmount(draft);
  const send = () => { if (asking && amount > 0) onDone(act({ kind: 'came_to', spendId: asking, amount })); };
  return (
    <>
      {asking ? <TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={send} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={c.sub} accessibilityLabel={say.after.less} style={[{ minHeight: 50, borderRadius: radius.button, backgroundColor: c.page, color: c.ink, paddingHorizontal: 16, fontSize: 17 }, noOutline]} /> : null}
      <ChoicePair lead choices={asking ? [{ label: say.after.back, onPress: () => setAsking(undefined) }, { label: say.after.save, onPress: send }] : choices.map(({ label, do: it }) => ({ label, onPress: () => (it.kind === 'how_much' ? setAsking(it.spendId) : onDone(act(it))) }))} />
    </>
  );
}

const ICON: Record<NowCard['kind'], IconName> = { after_plan: 'calendar', plan_day: 'calendar', went: 'clock', wish: 'clock', watch: 'clock', over: 'target', risk_hour: 'clock', groceries: 'groceries', debit: 'repeat', same: 'search', sweep: 'check', kept: 'check', learn: 'layers', reached: 'plane', review: 'search' };

/** A row leads somewhere, or it becomes the big card. Only the big card changes money, because only it can offer the undo. */
const goes = (k: NowCard) => !!k.action && k.action.do.kind !== 'do' && !k.choices && !k.charge && !('job' in k);
const opens = (k: NowCard) => !!(k.action || k.choices);

/** A row says one thing. The rest waits until it is the big card. */
const brief = (body: string) => body.split(/(?<=[.।]) /)[0];

export function Also({ cards, onPick }: { cards: NowCard[]; /** A card with answers of its own can't be settled by one tap on a row. */ onPick: (card: NowCard) => void }) {
  if (!cards.length) return null;
  return (
    <Card style={{ paddingHorizontal: 16 }}>
      {cards.map((k, i) => (
        <Tap key={k.id} disabled={!opens(k)} onPress={() => { const it = k.action?.do; if (!it || !goes(k)) onPick(k); else if (it.kind !== 'how_much') act(it); }} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
          <Badge icon={ICON[k.kind]} bg={k.tone === 'saved' ? c.savedSoft : c.page} fg={k.tone === 'saved' ? c.saved : c.ink} />
          <View style={{ flex: 1 }}>
            <T w="m">{k.title}</T>
            <T size="small" color={c.sub} numberOfLines={2}>{k.kind === 'debit' ? k.why : brief(k.body)}</T>
          </View>
          {opens(k) ? <Icon name="next" size={18} color={c.sub} /> : null}
        </Tap>
      ))}
    </Card>
  );
}
