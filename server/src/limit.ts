import { ApiError } from './errors.ts';

/** Returns false when this address has used up its minute. */
export type Allow = (ip: string, cost: number) => boolean | Promise<boolean>;

const WINDOW_MS = 60_000;

/** A sliding one-minute window in memory. Each running copy of the server counts on its own. */
export function memoryLimit(perMinute: number, now: () => number = Date.now): Allow {
  const calls = new Map<string, { at: number; cost: number }[]>();
  let swept = now();
  return (ip, cost) => {
    const t = now();
    const recent = (list: { at: number; cost: number }[]) => list.filter((c) => t - c.at < WINDOW_MS);
    if (t - swept > WINDOW_MS) {
      for (const [key, list] of calls) if (recent(list).length === 0) calls.delete(key);
      swept = t;
    }
    const mine = recent(calls.get(ip) ?? []);
    const ok = mine.reduce((n, c) => n + c.cost, 0) + cost <= perMinute;
    if (ok) mine.push({ at: t, cost });
    calls.set(ip, mine);
    return ok;
  };
}

/**
 * The address the nearest trusted proxy saw. Counting from the right matters: a caller can write anything
 * at the left of X-Forwarded-For to dodge the limit.
 */
export function forwardedIp(header: string | undefined, trustedProxies: number): string | undefined {
  if (!trustedProxies || !header) return undefined;
  return header.split(',').map((s) => s.trim()).at(-trustedProxies) || undefined;
}

/** Takes an amount in whole paise off today's money. False when there isn't enough left, and then nothing is taken. */
export type Charge = (paise: number) => boolean | Promise<boolean>;

export function overLimit() {
  console.warn('daily limit reached');
  return new ApiError(429, 'Today’s limit is used up. It starts again at 5:30 AM IST.', { retryable: false });
}

type Usage = { day: string; spent: number };
type Storage = { get(key: string): Usage | undefined; put(key: string, value: Usage): void };

/** Synchronous so two clients can't both take the last of it. The Sarvam limit counts paise, the shop limits count searches. */
export function dailyLimit(max: number, storage?: Storage) {
  let memory: Usage | undefined;
  return (cost: number) => {
    const day = new Date().toISOString().slice(0, 10);
    const last = storage ? storage.get('usage') : memory;
    const spent = (last?.day === day ? last.spent : 0) + cost;
    // Written this way round so that a cost that isn't a number is refused too.
    if (!(spent <= max)) return false;
    if (storage) storage.put('usage', { day, spent });
    else memory = { day, spent };
    return true;
  };
}
