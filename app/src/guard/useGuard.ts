import { useEffect } from 'react';
import { categoryForApp } from '../core/apps.ts';
import { categoryState } from '../core/money.ts';
import { pillFor } from '../moment/pillData.ts';
import { now, useStore } from '../state/store.ts';
import { guard } from './index';

/** Hands the native pill a fresh copy of what to show, because it draws while JavaScript is asleep. */
function sync() {
  const { categories, spends, profile, ready } = useStore.getState();
  if (!ready) return;
  const t = now();
  void guard
    .configure({
      watched: profile.watchedApps.map((pkg) => ({ pkg, categoryId: categoryForApp(pkg) })),
      pills: Object.fromEntries(categories.map((k) => [k.id, pillFor(k, categoryState(k, spends, t), profile.lang)])),
      collapseAfter: 4000,
    })
    .then(async () => {
      const p = await guard.permissions();
      if (p.usage === 'granted' && p.overlay === 'granted' && !(await guard.isRunning())) await guard.start();
    })
    .catch((e: unknown) => console.warn('Budget bubble could not start', e));
}

export function useGuard() {
  useEffect(() => {
    if (guard.platform !== 'android') return;
    const stopHydration = useStore.persist.onFinishHydration(sync);
    if (useStore.persist.hasHydrated()) sync();
    const stop = useStore.subscribe((a, b) => {
      if (a.spends !== b.spends || a.categories !== b.categories || a.profile !== b.profile || a.ready !== b.ready) sync();
    });
    return () => { stop(); stopHydration(); };
  }, []);
}
