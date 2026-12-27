import { useEffect, useState } from 'react';

export type ReadStatus = 'loading' | 'ready' | 'failed';

type Saved = {
  hasHydrated(): boolean;
  onFinishHydration(done: () => void): () => void;
  rehydrate(): Promise<void>;
};

export function watchSaved(stores: Saved[], report: (status: ReadStatus) => void) {
  // Zustand doesn't notify finish listeners on failure. Keep listening if a slow read outlives the retry prompt.
  const timer = setTimeout(() => report('failed'), 3000);
  const check = () => {
    if (stores.every((s) => s.hasHydrated())) {
      clearTimeout(timer);
      report('ready');
    }
  };
  const stop = stores.map((s) => s.onFinishHydration(check));
  check();
  return () => { clearTimeout(timer); stop.forEach((off) => off()); };
}

export function useSaved(stores: Saved[]) {
  const [status, setStatus] = useState<ReadStatus>(() => stores.every((s) => s.hasHydrated()) ? 'ready' : 'loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => watchSaved(stores, setStatus), [stores, attempt]);
  const retry = () => {
    setStatus('loading');
    setAttempt((n) => n + 1);
    const missing = stores.filter((s) => !s.hasHydrated());
    for (const store of missing.length ? missing : stores) {
      void store.rehydrate().catch(() => setStatus('failed'));
    }
  };
  return { status, retry };
}
