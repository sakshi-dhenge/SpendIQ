import { upgradeWebSocket } from '@hono/node-server';
import { WebSocket, WebSocketServer } from 'ws';
import type { AppOptions } from './app.ts';

export const realtime = (base = 'https://api.sarvam.ai') => base.replace(/^http/, 'ws') + '/speech-to-text-realtime/ws';
const MAX_FRAME = 16_000; // 500 ms at 16 kHz, signed 16-bit mono.
const MAX_AUDIO = 30 * 16_000 * 2;
const END = '{"event":"end"}';

export const sockets = () => ({ server: new WebSocketServer({ noServer: true, maxPayload: MAX_FRAME, perMessageDeflate: false }) });

/** Node only. The phone sends binary PCM followed by end. Keep reading through the last final until session.end. */
export function listen(key: string, endpoint = realtime()): NonNullable<AppOptions['listen']> {
  return (c, language, terms) => {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({ language_code: language, model: 'saaras:v4', mode: 'codemix', ...(terms && { keyterms: JSON.stringify(terms) }),
      stream_type: 'fast', encoding: 'linear16', sample_rate: '16000' }).toString();
    let upstream: WebSocket | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let finished = false;
    let ending = false;
    let bytes = 0;
    const waiting: (ArrayBuffer | string)[] = [];
    function stop() {
      finished = true;
      clearTimeout(timer);
      waiting.length = 0;
      upstream?.terminate();
    }
    return upgradeWebSocket(c, {
      onOpen(_, phone) {
        const close = (code: number) => {
          if (finished) return;
          stop();
          phone.close(code);
        };
        timer = setTimeout(() => close(1008), 30_000);
        const ws = upstream = new WebSocket(url, { headers: key ? { 'api-subscription-key': key } : {},
          handshakeTimeout: 5_000, maxPayload: 64_000, perMessageDeflate: false });
        ws.on('error', () => close(1011));
        ws.on('close', () => close(1011));
        ws.on('open', () => {
          for (const frame of waiting) ws.send(frame);
          waiting.length = 0;
        });
        ws.on('message', data => {
          if (finished) return;
          let message;
          try { message = JSON.parse(data.toString()); } catch { return close(1011); }
          const event = message?.event;
          if (event === 'session.end') {
            ws.close(1000);
            upstream = undefined;
            return close(1000);
          }
          if (event === 'error') return close(1011);
          if (event !== 'transcript.partial' && event !== 'transcript.final') return;
          if (typeof message.text !== 'string' || message.text.length > 500) return close(1011);
          if (phone.raw instanceof WebSocket && phone.raw.bufferedAmount > 64_000) return close(1008);
          phone.send(JSON.stringify({ event, text: message.text }));
        });
      },
      onMessage({ data }, phone) {
        if (finished) return;
        const reject = () => { stop(); phone.close(1008); };
        if (ending) return reject();
        if (typeof data === 'string' && /^\s*\{\s*"event"\s*:\s*"end"\s*\}\s*$/.test(data)) ending = true;
        else if (data instanceof ArrayBuffer && data.byteLength && data.byteLength % 2 === 0 && data.byteLength <= MAX_FRAME) {
          bytes += data.byteLength;
          if (bytes > MAX_AUDIO) return reject();
        } else return reject();
        const frame = typeof data === 'string' ? END : data;
        if (upstream?.readyState === WebSocket.OPEN) upstream.send(frame);
        else if (waiting.length < 250) waiting.push(frame);
        else reject();
      },
      onClose: stop,
      onError: stop,
    }, { onError: stop });
  };
}
