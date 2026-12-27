import { useState } from 'react';
import { View } from 'react-native';
import { guard } from '../../guard';
import type { GuardPermission } from '../../guard/types.ts';
import { startCopy } from '../../i18n/start.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import { Badge, T, Tap } from '../../ui/kit.tsx';
import { NightButton } from '../../ui/night.tsx';
import { air, c } from '../../ui/tokens.ts';
import { AutomationSteps, TryIt } from '../AutomationSteps.tsx';
import { Big, Small } from '../Coach.tsx';
import { Pair } from './useAnswer.tsx';
import { usePermissions } from './usePermissions.ts';
import type { StepView } from './view.ts';

type Need = Exclude<GuardPermission, 'messages' | 'microphone'>;
const ICONS: Record<Need, IconName> = { usage: 'phone', live: 'layers', overlay: 'layers', notifications: 'message' };

/** The last step: what the phone has to allow before today's money can show over a shopping app. */
export function useNeedsStep({ done }: { done: () => void }): StepView {
  const { lang, copy } = useCopy();
  const t = startCopy[lang];
  const say = copy.setup.needs;
  const { state, ask, native, onePlus } = usePermissions();
  const [tried, setTried] = useState(false);
  const ios = guard.platform === 'ios';
  // Where the phone draws the amount itself, that usually comes on with notifications. The line appears only if it didn't.
  const shows: Need[] = !native ? ['overlay'] : ios || (state.live === 'denied' && state.notifications === 'granted') ? ['live'] : [];
  const needs = (ios ? [...shows, 'notifications'] as Need[] : ['usage', 'notifications', ...shows] as Need[]).filter((id) => state[id] !== undefined && state[id] !== 'unavailable');
  const next = needs.find((id) => state[id] !== 'granted');
  const allow = async (id: Need) => {
    await ask(id);
    setTried(true);
  };
  const all = needs.length > 0 && !next;
  return {
    card: all
      ? { at: 'all', title: <Big>{t.enough}</Big>, below: <Small>{t.enoughNote}</Small> }
      : { at: 'needs', line: [t.last], title: <Big>{t.show}</Big>, below: <Small>{t.showNote[ios ? 'ios' : 'android']}</Small> },
    actions: all
      ? <NightButton kind="light" label={t.begin} onPress={done} />
      : <Pair><NightButton flex={1} label={t.later} onPress={done} /><NightButton flex={1} kind="light" label={t.allow} onPress={() => { if (next) void allow(next); }} /></Pair>,
    page: (
      <View style={{ gap: 12 }}>
        <View style={{ borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.78)', paddingHorizontal: 18 }}>
          {needs.map((id, i) => {
            const on = state[id] === 'granted';
            const { title, note } = say[id];
            return (
              <Tap key={id} accessibilityLabel={`${on ? say.allowedLabel(title) : say.allowLabel(title)}. ${note}`} disabled={on} onPress={() => void allow(id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
                <Badge icon={ICONS[id]} />
                <View style={{ flex: 1 }}><T w="s">{title}</T><T size="small" color={c.sub}>{note}</T></View>
                <Icon name={on ? 'check' : 'next'} size={18} color={on ? c.saved : c.sub} weight={on ? 2.25 : undefined} />
              </Tap>
            );
          })}
        </View>
        {ios ? <><AutomationSteps /><TryIt /></> : null}
        {/* Android blocks usage access for an app that wasn't installed from a store, until the person lifts that. */}
        {!ios && tried && state.usage === 'denied' ? <T size="small" color={air.sub} style={{ paddingHorizontal: 2 }}>{say.restricted}</T> : null}
        {native && onePlus && all ? <T size="small" color={air.sub} style={{ paddingHorizontal: 2 }}>{say.onePlus}</T> : null}
      </View>
    ),
  };
}
