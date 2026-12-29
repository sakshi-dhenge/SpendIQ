import { createApp } from '../src/app.ts';
import type { Charge } from '../src/limit.ts';
import { LiveProvider } from '../src/live.ts';
import { Sarvam } from '../src/sarvam.ts';
import { readSettings } from '../src/settings.ts';

export const CATEGORIES = [
  { id: 'food', name: 'Food' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'cat-7f3a', name: 'Gifts' },
];
export const KEY = 'test-key-not-real';

export type Reply = Response | ((request: Request) => Response | Promise<Response>);
export type Sent = { path: string; headers: Headers; form: () => Promise<FormData>; json: () => Promise<any> };

export const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

/** The app in live mode, talking to a scripted Sarvam. Each path answers its replies in order, then repeats the last. */
export function liveApp(script: Record<string, Reply | Reply[]>, charge: Charge = () => true) {
  const sent: Sent[] = [];
  const waits: number[] = [];
  const used = new Map<string, number>();
  const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const path = new URL(request.url).pathname;
    const copy = request.clone();
    sent.push({ path, headers: request.headers, form: () => copy.formData(), json: () => copy.json() });
    const replies = [script[path] ?? reply({ error: { code: 'not_found_error' } }, 404)].flat();
    const n = used.get(path) ?? 0;
    used.set(path, n + 1);
    const next = replies[Math.min(n, replies.length - 1)];
    return typeof next === 'function' ? next(request) : next.clone();
  };
  const provider = new LiveProvider(new Sarvam(KEY, { charge, fetch: fakeFetch as typeof fetch, wait: async (ms) => { waits.push(ms); } }));
  return { app: makeApp({ provider }), sent, waits, to: (path: string) => sent.filter((s) => s.path === path) };
}

export function makeApp(options: Partial<Parameters<typeof createApp>[0]> = {}) {
  // Even a fake live provider would otherwise warm the public grocery price cache over the network.
  const settings = { ...(options.settings ?? readSettings({})), fairPrices: false };
  return createApp({ allow: () => true, clientIp: () => '203.0.113.9', ...options, settings });
}

type App = ReturnType<typeof makeApp>;

export function post(app: App, path: string, fields: Record<string, string | File>) {
  const body = new FormData();
  for (const [key, value] of Object.entries({ lang: 'en-IN', ...(path !== '/v1/hear' && { categories: JSON.stringify(CATEGORIES) }), ...fields })) body.set(key, value);
  return app.request(path, { method: 'POST', body });
}

export const clip = (type = 'audio/webm;codecs=opus') => new File([new Uint8Array(2000)], 'clip.webm', { type });

export const speak = (app: App, body: unknown) =>
  app.request('/v1/speak', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });

/** A minimal PDF. `packed` puts the page objects in a compressed stream, as most modern PDF writers do. */
export async function pdf(pages: number, { packed = false, extra = '' } = {}): Promise<File> {
  const objects = Array.from({ length: pages }, (_, i) => `<</Type/Page/Parent 1 0 R/Name(${i})>>`).join('\n');
  const parts: BlobPart[] = ['%PDF-1.7\n1 0 obj<</Type/Pages/Count 1>>endobj\n'];
  if (packed) {
    const deflated = await new Response(new Blob([objects]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer();
    parts.push('2 0 obj<</Type /ObjStm/Filter/FlateDecode>>stream\r\n', deflated, '\r\nendstream endobj\n');
  } else parts.push(objects);
  parts.push(`\ntrailer<</Root 9 0 R${extra}>>\n%%EOF`);
  return new File(parts, 'statement.pdf', { type: 'application/pdf' });
}

export const PNG = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])], 'shot.png', { type: 'image/png' });
