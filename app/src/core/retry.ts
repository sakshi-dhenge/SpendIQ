/** Retries a dynamic chunk load a few times: right after a publish, an edge node can return 404 for a few seconds. */
export async function retryChunk<T>(load: () => Promise<T>, tries = 4, delayMs = 400): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try { return await load(); }
    catch (e) {
      last = e;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) break;
      if (i + 1 < tries) await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
    }
  }
  throw last;
}
