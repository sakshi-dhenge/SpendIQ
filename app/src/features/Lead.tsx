import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import type { CardAction, NowCard } from '../brain/now.ts';
import type { JobCard } from '../core/jobs.ts';
import { useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Badge, Bar, Card, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, night, radius } from '../ui/tokens.ts';
import { JobLead } from './JobLead.tsx';
import { ChoicePair, useRenewal } from './Renewal.tsx';

export function act(a: CardAction) {
  if (a.kind === 'open') router.push(a.route);
  else if (a.kind === 'open_category') router.push({ pathname: '/category/[id]', params: { id: a.categoryId } });
  else if (a.kind === 'move') useStore.getState().moveLimit(a.from, a.to, a.amount);
  else if (a.kind === 'talk') router.push({ pathname: '/moment', params: { categoryId: a.categoryId } });
  else router.push({ pathname: '/ask', params: { q: a.question } });
}

/** The one thing that matters now. Black, because the coach is speaking. */
export function Lead({ card }: { card: NowCard }) {
  const reduced = useReducedMotion();
  const accent = card.tone === 'low' ? night.low : card.tone === 'saved' ? night.saved : night.ink;
  return (
    <Animated.View key={card.id} entering={reduced ? undefined : FadeInDown.duration(320)} exiting={reduced ? undefined : FadeOut.duration(120)} style={{ backgroundColor: night.bg, borderRadius: 28, padding: 20, gap: 12 }}>
      {'job' in card ? <JobLead card={card as JobCard} /> : card.charge ? <Renewing card={card} charge={card.charge} /> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} />
            <T size="small" color={night.sub}>{card.why}</T>
          </View>
          <Words title={card.title} body={card.body} />
          {card.fraction !== undefined ? <Bar fraction={card.fraction} height={6} color={accent} track={night.line} /> : null}
          {card.action ? (
            <Tap onPress={() => act(card.action!.do)} style={{ minHeight: 48, borderRadius: radius.button, backgroundColor: night.ink, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
              {card.action.do.kind === 'talk' ? <Icon name="mic" size={18} /> : null}
              <T w="s">{card.action.label}</T>
            </Tap>
          ) : null}
        </>
      )}
    </Animated.View>
  );
}

const Words = ({ title, body }: { title: string; body: string }) => (
  <View style={{ gap: 6 }}>
    <T w="s" color={night.ink} style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.6 }}>{title}</T>
    <T color={night.sub}>{body}</T>
  </View>
);

function Renewing({ card, charge }: { card: NowCard; charge: NonNullable<NowCard['charge']> }) {
  const { steps, choices } = useRenewal(charge.due, charge.asking);
  return (
    <>
      <T size="small" color={night.sub}>{card.why}</T>
      <Words title={steps?.title ?? card.title} body={steps?.body ?? card.body} />
      <ChoicePair dark choices={choices} />
    </>
  );
}

const ICON: Record<NowCard['kind'], IconName> = { today: 'calendar', tight: 'target', risk_hour: 'clock', debit: 'repeat', wish: 'clock', milestone: 'plane', review: 'search', learn: 'layers', quiet_win: 'check' };

export function Also({ cards }: { cards: NowCard[] }) {
  if (!cards.length) return null;
  return (
    <Card style={{ paddingHorizontal: 16 }}>
      {cards.map((k, i) => (
        <Tap key={k.id} disabled={!k.action} onPress={() => k.action && act(k.action.do)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
          <Badge icon={ICON[k.kind]} bg={k.tone === 'saved' ? c.savedSoft : c.page} fg={k.tone === 'saved' ? c.saved : c.ink} />
          <View style={{ flex: 1 }}>
            <T w="m">{k.title}</T>
            {k.kind === 'debit' ? <T size="small" color={c.sub}>{k.why}</T> : null}
            <T size="small" color={c.sub} numberOfLines={2}>{k.body}</T>
          </View>
          {k.action ? <Icon name="next" size={18} color={c.sub} /> : null}
        </Tap>
      ))}
    </Card>
  );
}
