import { createHash } from 'node:crypto';
import type { Quote } from '../../../app/src/core/shopping.ts';
import { CreditLimit } from '../../../app/src/core/shopRun.ts';

export type Charge = (cost: number) => boolean | Promise<boolean>;

/** QuickCommerceAPI searches usually take 3.5 to 5 seconds. The app waits 20 in all, including hearing the person. */
export const SEARCH_MS = 9000;
const KEEP_MS = 120_000;

/** Only a page on the shop's own site, since the person may open it. */
export function shopLink(raw: string | null | undefined, domain: string) {
  if (!raw || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  return url.hostname === domain || url.hostname.endsWith('.' + domain) ? url.href : null;
}

/** One read at a time from a price service: each attempt is charged first, one retry at most, and the same question is asked once in two minutes. */
export function lookups(charge: Charge, request: typeof fetch = fetch, ms = SEARCH_MS) {
  const cache = new Map<string, { expires: number; value: Promise<Quote[]> }>();

  async function ask(url: URL, headers: Record<string, string>, read: (answer: unknown) => Quote[], body?: string) {
    const signal = AbortSignal.timeout(ms);
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!await charge(1)) throw new CreditLimit();
      try {
        const response = await request(url, { method: body ? 'POST' : 'GET', headers, body, redirect: 'manual', signal });
        if (response.ok) return read(await response.json());
        await response.body?.cancel();
        if (response.status < 500) break;
      } catch (error) {
        if (attempt || signal.aborted || !(error instanceof TypeError)) throw error;
      }
    }
    throw new Error('Search unavailable');
  }

  return async (url: URL, headers: Record<string, string>, read: (answer: unknown) => Quote[], body?: string) => {
    const now = Date.now();
    const id = createHash('sha256').update(`${url.href} ${body ?? ''}`).digest('hex');
    const hit = cache.get(id);
    if (hit && hit.expires > now) return hit.value;
    for (const [id, entry] of cache) if (entry.expires <= now) cache.delete(id);
    if (cache.size >= 128) cache.delete(cache.keys().next().value!);
    const value = ask(url, headers, read, body);
    cache.set(id, { value, expires: now + KEEP_MS });
    try {
      return await value;
    } catch (error) {
      if (cache.get(id)?.value === value) cache.delete(id);
      throw error;
    }
  };
}
