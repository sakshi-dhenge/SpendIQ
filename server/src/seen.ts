import type { Context } from 'hono';

/** What is counted: a phone or browser's first opening, a later day it was opened, and a tap on the Android download. */
const KINDS = ['first', 'day', 'apk'] as const;
const APPS = ['web', 'android'] as const;
/** Where a visitor came from. Any other address is only "other", so no link of theirs is kept. */
const FROM = ['direct', 'sarvam', 'github', 'google', 'linkedin', 'x', 'youtube', 'other'] as const;
export type Seen = { kind: (typeof KINDS)[number]; app: (typeof APPS)[number]; from?: (typeof FROM)[number] };

/** Two letters that Cloudflare adds itself. */
export const countryOf = (c: Context) => /^[A-Z]{2}$/.exec(c.req.header('cf-ipcountry') ?? '')?.[0] ?? '??';

const oneOf = <T extends string>(list: readonly T[], x: unknown): x is T => list.includes(x as T);

/** The words of one row, or nothing when anything else was sent. There is no room in it for an id, an address or a sentence. */
export function seenRow(body: unknown, country: string): string | undefined {
  const x = body as Partial<Seen> | undefined;
  if (!x || !oneOf(KINDS, x.kind) || !oneOf(APPS, x.app) || (x.from !== undefined && !oneOf(FROM, x.from))) return undefined;
  return [x.app, x.kind, country, x.from].filter(Boolean).join(' ');
}

type Day = Record<string, number>;
type Storage = { get(key: string): Day | undefined; put(key: string, value: Day): void; list(options: { prefix: string }): Iterable<[string, unknown]> };

/** How often each row happened, by day in India. */
export function seenCounter(storage: Storage, now: () => number = Date.now) {
  const today = () => 'seen ' + new Date(now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
  return {
    add(row: string) {
      const day = storage.get(today()) ?? {};
      storage.put(today(), { ...day, [row]: (day[row] ?? 0) + 1 });
    },
    read: () => Object.fromEntries([...storage.list({ prefix: 'seen ' })].map(([k, v]) => [k.slice(5), v as Day])),
  };
}
