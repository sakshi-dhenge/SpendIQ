import { AppState } from 'react-native';
import { dueItems, mayCheck, priceFrom } from '../core/jobs.ts';
import { dayKey } from '../core/money.ts';
import type { ShopJob } from '../core/shopping.ts';
import { coach } from '../services/coach.ts';
import { useJobs } from '../state/jobs.ts';
import { now, useStore } from '../state/store.ts';
import { shopFacts } from './shopFacts.ts';

/** Looks up one price. Nothing comes back when no shop had it, or when the only price is invented and the person is real. */
async function look(job: ShopJob) {
  const { demo, profile } = useStore.getState();
  const found = priceFrom(await coach.shop({ kind: 'job', job }, profile.lang, shopFacts(job.kind)), now());
  // They may have left the sample month while the shops were answering.
  return demo === useStore.getState().demo && (demo || !found?.sample) ? found : undefined;
}

async function checkAll() {
  const { demo, ready } = useStore.getState();
  if (!ready || (!demo && coach.mode === 'mock')) return;
  const jobs = useJobs.getState();
  const due = dueItems(jobs.bought, now(), jobs.stopped).map((d) => d.item);
  // The sample month comes with its own prices.
  if (!demo && due.length && jobs.notYet !== dayKey(now()) && mayCheck(jobs.checked.basket, Date.now())) {
    const found = await look({ kind: 'compare_basket', items: due });
    jobs.tried('basket');
    if (found) jobs.basketSeen({ ...found, items: due.map((i) => i.query.trim().toLowerCase()) });
  }
  for (const { id, item, limit } of jobs.watches) {
    if (id.startsWith('sample-') || !mayCheck(jobs.checked[id], Date.now())) continue;
    const found = await look({ kind: 'watch_price', items: [item], limit });
    jobs.tried(id);
    if (found) jobs.priceSeen(id, found);
  }
}

let running = false;
async function check() {
  if (running || !useStore.persist.hasHydrated() || !useJobs.persist.hasHydrated()) return;
  running = true;
  // A failed lookup ends this round, so being offline costs one try. The next opening starts again.
  await checkAll().catch((e: unknown) => console.warn('Prices could not be checked', e));
  running = false;
}

/** Looks up prices when the app opens or comes back, and when something new is on the list. It only reads. */
export function startJobs() {
  useStore.persist.onFinishHydration(() => void check());
  useJobs.persist.onFinishHydration(() => void check());
  AppState.addEventListener('change', (state) => state === 'active' && void check());
  useJobs.subscribe((a, b) => a.watches.length > b.watches.length && void check());
  void check();
}
