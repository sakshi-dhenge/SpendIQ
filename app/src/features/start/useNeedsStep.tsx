import { useState } from 'react';
import { View } from 'react-native';
import { guard } from '../../guard';
import type { GuardPermission } from '../../guard/types.ts';
import { startCopy } from '../../i18n/start.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import { Card, OnPage, Pair, Panel, Whisper } from '../../ui/kit.tsx';
import { NightButton } from '../../ui/night.tsx';
import { Row } from '../../ui/Row.tsx';
import { c } from '../../ui/tokens.ts';
import { AutomationSteps, TryIt } from '../AutomationSteps.tsx';
import { Big, Small } from '../Coach.tsx';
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
      : <Pair><NightButton label={t.later} onPress={done} /><NightButton kind="light" label={t.allow} onPress={() => { if (next) void allow(next); }} /></Pair>,
    page: (
      <View style={{ gap: 12 }}>
        <Panel>
          {needs.map((id, i) => {
            const on = state[id] === 'granted';
            const { title, note } = say[id];
            return (
              <Row
                key={id} first={!i} icon={ICONS[id]} title={title} note={note} label={`${on ? say.allowedLabel(title) : say.allowLabel(title)}. ${note}`}
                onPress={on ? undefined : () => void allow(id)} right={on ? <Icon name="check" size={20} color={c.saved} weight={2} /> : undefined} />
            );
          })}
        </Panel>
        {ios ? <><Card><AutomationSteps /></Card><OnPage><TryIt /></OnPage></> : null}
        {/* Android blocks usage access for an app that wasn't installed from a store, until the person lifts that. */}
        {!ios && tried && state.usage === 'denied' ? <Whisper>{say.restricted}</Whisper> : null}
        {native && onePlus && all ? <Whisper>{say.onePlus}</Whisper> : null}
      </View>
    ),
  };
}
