import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { nudgeCopy } from '../i18n/nudges.ts';
import { allowNudges, nudgesAllowed, previewNudge } from '../nudges';
import { PREVIEW_SECONDS } from '../nudges/banner.ts';
import { nudgeForNow } from '../nudges/plan.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Badge, Card, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const row = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10 } as const;

/** The on/off switch and, with the sample month, a way to see one without waiting a day. */
export function NudgeSettings() {
  const s = useStore();
  const now = useNow();
  const t = nudgeCopy(s.profile.lang).settings;
  const [allowed, setAllowed] = useState(true);
  const [coming, setComing] = useState(false);
  useEffect(() => {
    const refresh = () => void nudgesAllowed().then(setAllowed);
    refresh();
    // The phone's settings can change this while we are away.
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!coming) return;
    const id = setTimeout(() => setComing(false), PREVIEW_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [coming]);
  const on = s.nudges && allowed;
  const toggle = async () => {
    s.setNudges(!on);
    if (!on) setAllowed(await allowNudges());
  };
  const nudge = s.demo ? nudgeForNow(s, now) : undefined;
  const show = async () => {
    if (!nudge) return;
    setComing(true);
    await previewNudge(nudge);
    setAllowed(await nudgesAllowed());
  };
  return (
    <Card style={{ paddingHorizontal: 16 }}>
      <Tap accessibilityRole="switch" accessibilityLabel={t.title} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => void toggle()} style={row}>
        <Badge icon="message" />
        <View style={{ flex: 1 }}><T w="m">{t.title}</T><T size="small" color={c.sub}>{on ? t.on : s.nudges ? t.blocked : t.off}</T></View>
        <View style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: on ? c.ink : c.step, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.card }} /></View>
      </Tap>
      {s.demo ? (
        <Tap disabled={!nudge || coming} onPress={() => void show()} style={{ ...row, borderTopWidth: 1, borderColor: c.line }}>
          <Badge icon="clock" />
          <View style={{ flex: 1 }}><T w="m">{t.show}</T><T size="small" color={c.sub}>{!nudge ? t.nothing : coming ? t.coming : t.showNote}</T></View>
          {nudge ? <Icon name="next" size={18} color={c.sub} /> : null}
        </Tap>
      ) : null}
    </Card>
  );
}
