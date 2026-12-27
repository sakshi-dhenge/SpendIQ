import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { nudgeCopy } from '../i18n/nudges.ts';
import { allowNudges, nudgesAllowed, previewNudge } from '../nudges';
import { PREVIEW_SECONDS } from '../nudges/banner.ts';
import { nudgeForNow } from '../nudges/plan.ts';
import { world } from '../state/did.ts';
import { useNow, useStore } from '../state/store.ts';

/** The on/off switch and, with the sample month, a way to see one without waiting a day. More shows them in two places. */
export function useNudgeSettings() {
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
  const nudge = s.demo ? nudgeForNow(world(), now) : undefined;
  const show = async () => {
    if (!nudge) return;
    setComing(true);
    await previewNudge(nudge);
    setAllowed(await nudgesAllowed());
  };
  return {
    on,
    title: t.title,
    note: on ? t.on : s.nudges ? t.blocked : t.off,
    toggle: () => void toggle(),
    /** Only the sample month has one ready to show. */
    preview: s.demo ? { title: t.show, note: !nudge ? t.nothing : coming ? t.coming : t.showNote, ready: !!nudge && !coming, show: () => void show() } : undefined,
  };
}
