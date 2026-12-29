import { upgradeWebSocket } from '@hono/node-server';
import { WebSocket, WebSocketServer } from 'ws';
import type { AppOptions } from './app.ts';
import { endpoint, MAX_FRAME, relay, speechUrl } from './listenRelay.ts';

export const realtime = (base?: string) => endpoint(base).replace(/^http/, 'ws');
export const sockets = () => ({ server: new WebSocketServer({ noServer: true, maxPayload: MAX_FRAME, perMessageDeflate: false }) });

export function listen(key: string, address = realtime()): NonNullable<AppOptions['listen']> {
  return (c, language, terms) => {
    const url = speechUrl(address, language, terms);
    let session: ReturnType<typeof relay> | undefined;
    const stop = () => session?.closed();
    return upgradeWebSocket(c, {
      onOpen(_, phone) {
        const ws = new WebSocket(url, { headers: key ? { 'api-subscription-key': key } : {},
          handshakeTimeout: 5_000, maxPayload: 64_000, perMessageDeflate: false });
        const active = session = relay(phone.raw as WebSocket, code => {
          if (code === 1000 && ws.readyState === WebSocket.OPEN) ws.close(1000);
          else ws.terminate();
        });
        ws.on('error', active.failed);
        ws.on('close', active.failed);
        ws.on('open', () => active.open(frame => ws.send(frame)));
        ws.on('message', data => active.transcript(data.toString()));
      },
      onMessage: ({ data }) => session?.audio(data),
      onClose: stop,
      onError: stop,
    }, { onError: stop });
  };
}
