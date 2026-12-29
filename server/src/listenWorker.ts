import type { WebSocket as WorkerSocket, WebSocketPair as Pair } from '@cloudflare/workers-types';
import type { AppOptions } from './app.ts';
import { endpoint, relay, speechUrl } from './listenRelay.ts';

declare const WebSocketPair: typeof Pair;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function listen(key: string, base?: string): NonNullable<AppOptions['listen']> {
  return async (c, language, terms, paid) => {
    const [client, phone] = Object.values(new WebSocketPair());
    phone.binaryType = 'arraybuffer';
    phone.accept();
    const abort = new AbortController();
    let upstream: WorkerSocket | undefined;
    const session = relay(phone, code => {
      if (!upstream) abort.abort();
      else if (upstream.readyState === WebSocket.OPEN) upstream.close(code);
    });
    paid?.then((ok) => { if (!ok) session.failed(); }, () => session.failed());
    phone.addEventListener('message', e => session.audio(e.data));
    phone.addEventListener('close', session.closed);
    phone.addEventListener('error', session.closed);

    async function connect() {
      const timer = setTimeout(() => abort.abort(), 5000);
      try {
        const response = await fetch(speechUrl(endpoint(base), language, terms), {
          headers: { Upgrade: 'websocket', ...(key && { 'api-subscription-key': key }) },
          redirect: 'manual', signal: abort.signal,
        });
        const ws = (response as Response & { webSocket?: WorkerSocket }).webSocket;
        if (!ws) {
          await response.body?.cancel();
          return session.failed();
        }
        upstream = ws;
        ws.binaryType = 'arraybuffer';
        ws.accept();
        if (abort.signal.aborted) return ws.close(1000);
        ws.addEventListener('close', session.failed);
        ws.addEventListener('error', session.failed);
        ws.addEventListener('message', ({ data }) => {
          if (typeof data === 'string') {
            if (data.length > 64_000 || encoder.encode(data).length > 64_000) return session.failed();
            session.transcript(data);
          } else if (data instanceof ArrayBuffer && data.byteLength <= 64_000) session.transcript(decoder.decode(data));
          else session.failed();
        });
        session.open(frame => ws.send(frame));
      } catch {
        session.failed();
      } finally {
        clearTimeout(timer);
      }
    }
    const pending = connect();
    // Keep a plain Worker alive while the upstream handshake runs; the accepted socket keeps it alive after that.
    try { c.executionCtx.waitUntil(pending); } catch { /* No ExecutionContext outside Workers. */ }
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  };
}
