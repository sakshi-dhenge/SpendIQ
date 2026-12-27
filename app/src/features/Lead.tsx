import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import type { Choice, NowCard } from '../brain/now.ts';
import type { JobCard } from '../core/jobs.ts';
import { homeCopy } from '../i18n/home.ts';
import { planCopy } from '../i18n/plan.ts';
import { readAmount } from '../services/parse.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Disc, Icon } from '../ui/Icon.tsx';
import { noOutline, T, Tap } from '../ui/kit.tsx';
import { c, font, radius } from '../ui/tokens.ts';
import { act } from './act.ts';
import { JobLead } from './JobLead.tsx';
import { ChoicePair, useRenewal } from './Renewal.tsx';
import { SkyButton, Suggestion } from './Suggestion.tsx';

/** The one thing that matters now. Its surface and its button take their colour from the sky. */
export function Lead({ card, onDone }: { card: NowCard; /** Called with the undo, when there is something to undo. */ onDone: (undo?: () => void) => void }) {
  return (
    <Suggestion key={card.id}>
      {'job' in card ? <JobLead card={card as JobCard} /> : card.charge ? <Renewing card={card} charge={card.charge} /> : (
        <>
          {/* What is left for food is right above it. */}
          <Words why={card.why} title={card.title} body={card.kind === 'risk_hour' ? '' : card.body} />
          {card.choices ? <Answers choices={card.choices} onDone={onDone} /> : card.action && card.action.do.kind !== 'how_much' ? (
            <SkyButton label={card.action.label} icon={card.action.do.kind === 'talk' ? 'mic' : undefined} onPress={() => { const { do: it } = card.action!; if (it.kind !== 'how_much') onDone(act(it)); }} />
          ) : null}
        </>
      )}
    </Suggestion>
  );
}

/** For the hours when nothing needs them. */
export function AddByVoice() {
  const say = homeCopy[useStore((s) => s.profile.lang)].add;
  return <Suggestion><Words title={say.title} /><SkyButton label={say.action} icon="mic" onPress={() => router.push('/ask')} /></Suggestion>;
}

const Words = ({ why, title, body }: { why?: string; title: string; body?: string }) => (
  <View style={{ gap: 5, paddingHorizontal: 10 }}>
    {why ? <T size="small" color={c.sub}>{why}</T> : null}
    <T w="s" style={{ fontSize: body ? 19 : 17, lineHeight: body ? 25 : 22, letterSpacing: -0.3 }}>{title}</T>
    {body ? <T color={c.sub}>{body}</T> : null}
  </View>
);

function Renewing({ card, charge }: { card: NowCard; charge: NonNullable<NowCard['charge']> }) {
  const { steps, choices } = useRenewal(charge.due, charge.asking);
  return (
    <>
      <Words why={card.why} title={steps?.title ?? card.title} body={steps?.body ?? card.body} />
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
      {asking ? <TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={send} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={c.sub} accessibilityLabel={say.after.less} style={[{ minHeight: 50, borderRadius: radius.button, backgroundColor: c.page, color: c.ink, paddingHorizontal: 16, fontSize: 17, fontFamily: font.m }, noOutline]} /> : null}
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
    <View>
      {cards.map((k) => (
        <Tap key={k.id} disabled={!opens(k)} onPress={() => { const it = k.action?.do; if (!it || !goes(k)) onPick(k); else if (it.kind !== 'how_much') act(it); }} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 68, paddingVertical: 12 }}>
          <Disc icon={ICON[k.kind]} saved={k.tone === 'saved'} />
          <View style={{ flex: 1, gap: 1 }}>
            <T w="s" style={{ letterSpacing: -0.15 }}>{k.title.replace(/[.।]$/, '')}</T>
            <T size="small" color={c.sub} numberOfLines={2}>{k.kind === 'debit' ? k.why : brief(k.body)}</T>
          </View>
          {opens(k) ? <Icon name="next" size={16} color={c.sub} /> : null}
        </Tap>
      ))}
    </View>
  );
}
