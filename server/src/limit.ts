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
export type Charge = ((paise: number) => boolean | Promise<boolean>) & {
  /** True when one call may overlap its remote budget check without risking a stream past the daily limit. */
  parallel?(paise: number): boolean;
};

export function overLimit() {
  console.warn('daily limit reached');
  return new ApiError(429, 'Today’s limit is used up. It starts again at 5:30 AM IST.', { retryable: false });
}

type Usage = { day: string; spent: number };
type Storage = { get(key: string): Usage | undefined; put(key: string, value: Usage): void };
export type BudgetGrant = { ok: boolean; granted: number; left: number };

/** About two spoken questions. A copy of the Worker that goes away takes what it didn't use with it, so this stays small. */
const LEASE_PAISE = 100;
const LEASE_RESERVE = 500;
const MAX_SPECULATIVE = 150;

/** Synchronous daily budget that can also grant a small lease when comfortably below the ceiling. */
export function dailyBudget(max: number, storage?: Storage, today: () => string = () => new Date().toISOString().slice(0, 10)) {
  let memory: Usage | undefined;
  return (cost: number, want = cost): BudgetGrant => {
    const day = today();
    const last = storage ? storage.get('usage') : memory;
    const spent = last?.day === day ? last.spent : 0;
    const left = Math.max(0, max - spent);
    // Written this way round so that a cost that isn't a number is refused too.
    if (!(cost >= 0) || !(want >= cost) || !(spent + cost <= max)) return { ok: false, granted: 0, left };
    const granted = left > LEASE_RESERVE ? Math.max(cost, Math.min(want, left - LEASE_RESERVE)) : cost;
    const next = spent + granted;
    if (storage) storage.put('usage', { day, spent: next });
    else memory = { day, spent: next };
    return { ok: true, granted, left: max - next };
  };
}

/** Synchronous so two clients can't both take the last of it. The Sarvam limit counts paise, the shop limits count searches. */
export function dailyLimit(max: number, storage?: Storage) {
  const spend = dailyBudget(max, storage);
  return (cost: number) => spend(cost, cost).ok;
}

/**
 * Per-isolate lease over a shared remote budget (e.g. a Durable Object).
 * Warm calls draw from local credit with zero network hops; at most one call may overlap the remote check at a time,
 * and inside the final ₹5 every call waits strictly before leaving. Keeps only plain numbers in memory (never a Promise
 * or I/O handle, which Cloudflare Workers forbid sharing across requests).
 */
export function leasedCharge(
  max: number,
  remote: (cost: number, want: number) => Promise<BudgetGrant>,
  today: () => string = () => new Date().toISOString().slice(0, 10),
): Charge {
  let day = '';
  let credit = 0;
  let exhausted = false;
  let strict = max <= LEASE_RESERVE;
  let inFlight = 0;

  const syncDay = () => {
    const now = today();
    if (now === day) return;
    day = now;
    credit = 0;
    exhausted = max <= 0;
    strict = max <= LEASE_RESERVE;
    inFlight = 0;
  };

  const charge: Charge = (cost: number) => {
    syncDay();
    if (!(cost >= 0) || exhausted) return false;
    if (cost === 0) return true;
    if (credit >= cost) {
      credit -= cost;
      return true;
    }
    const callDay = day;
    const want = strict || inFlight > 0 ? cost : Math.max(cost, LEASE_PAISE);
    inFlight++;
    return remote(cost, want).then(
      (g) => {
        if (callDay === day) {
          inFlight = Math.max(0, inFlight - 1);
          if (g.left <= LEASE_RESERVE) strict = true;
          if (g.ok) credit += g.granted - cost;
          else if (cost <= 25 || g.left === 0) exhausted = true;
        }
        return g.ok;
      },
      () => {
        if (callDay === day) inFlight = Math.max(0, inFlight - 1);
        return false;
      },
    );
  };

  charge.parallel = (cost: number) => {
    syncDay();
    return !exhausted && !strict && inFlight === 0 && cost > 0 && cost <= MAX_SPECULATIVE && credit < cost;
  };

  return charge;
}
