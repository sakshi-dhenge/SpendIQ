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
