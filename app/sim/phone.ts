import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Message } from '../src/core/bankMessages.ts';
import type { Kind } from '../src/core/merchants.ts';
import { shops, squash, type Part } from './shops.ts';

/**
 * A phone for the real app to run on: a clock, an inbox, a disk that outlives the app, and a permission switch. Each start
 * loads every app module afresh, as a new process does, so nothing survives in memory that wouldn't on a phone.
 */
const RealDate = Date;
let clock = 0;
export const setClock = (at: number) => { clock = at; };
class SimDate extends RealDate {
  constructor(...a: unknown[]) { if (a.length > 1) super(...(a as [number, number])); else super(a.length ? (a[0] as number) : clock); }
  static override now() { return clock; }
}
globalThis.Date = SimDate as DateConstructor;

type Running = { disk: Map<string, string>; /** Writes that still reach the disk before the app is killed. */ writes: number; wake: ((state: string) => void)[]; guard: unknown; places(names: string[]): Promise<unknown> };
const running: Record<number, Running> = {};
Object.assign(globalThis, { sim: running });

const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: (_, f) => { sim[N].wake.push(f); return { remove() {} }; } };',
  '@react-native-async-storage/async-storage': 'const p = sim[N]; export default { getItem: async (k) => p.disk.get(k) ?? null, setItem: async (k, v) => { if (p.writes-- > 0) p.disk.set(k, v); }, removeItem: async (k) => { if (p.writes-- > 0) p.disk.delete(k); } };',
  'coach.ts': 'export const coach = { mode: "live", places: (names) => sim[N].places(names) };',
  'guard': 'export const guard = sim[N].guard;',
};
const SRC = new URL('../src/', import.meta.url).href;
const code = new Map<string, string>();
registerHooks({
  resolve(name, context, next) {
    const n = /\?boot=(\d+)/.exec(context.parentURL ?? '')?.[1];
    if (!n) return next(name, context);
    const stub = STUB[name] ?? (name.endsWith('/services/coach.ts') ? STUB['coach.ts'] : name === './index' && context.parentURL!.includes('/guard/messages.ts') ? STUB.guard : undefined);
    if (stub) return { url: `data:text/javascript,${encodeURIComponent(stub.replaceAll('sim[N]', `sim[${n}]`))}`, shortCircuit: true };
    const found = next(name, context);
    return found.url.startsWith(SRC) ? { ...found, url: `${found.url.split('?')[0]}?boot=${n}` } : found;
  },
  load(url, context, next) {
    if (!url.startsWith(SRC) || !url.includes('?boot=')) return next(url, context);
    const file = url.split('?')[0];
    if (!code.has(file)) code.set(file, stripTypeScriptTypes(readFileSync(fileURLToPath(file), 'utf8')));
    return { format: 'module', source: code.get(file), shortCircuit: true };
  },
});

const load = async (n: number) => {
  const get = <T>(path: string) => import(`../src/${path}?boot=${n}`) as Promise<T>;
  // The trailing import types keep each module's own types, though the address is made up at run time.
  const [store, ai, places, did, messages, first, look, route, ask, now, about, insights, accounts] = await Promise.all([
    get<typeof import('../src/state/store.ts')>('state/store.ts'), get<typeof import('../src/state/ai.ts')>('state/ai.ts'), get<typeof import('../src/state/places.ts')>('state/places.ts'), get<typeof import('../src/state/did.ts')>('state/did.ts'),
    get<typeof import('../src/guard/messages.ts')>('guard/messages.ts'), get<typeof import('../src/features/start/save.ts')>('features/start/save.ts'), get<typeof import('../src/core/messageImport.ts')>('core/messageImport.ts'),
    get<typeof import('../src/services/route.ts')>('services/route.ts'), get<typeof import('../src/core/ask.ts')>('core/ask.ts'), get<typeof import('../src/brain/now.ts')>('brain/now.ts'), get<typeof import('../src/state/about.ts')>('state/about.ts'),
    get<typeof import('../src/brain/insights/index.ts')>('brain/insights/index.ts'), get<typeof import('../src/core/accounts.ts')>('core/accounts.ts'),
  ]);
  return { ...store, ...ai, ...places, ...did, ...messages, ...first, ...look, ...route, ...ask, ...now, ...about, insightsOf: insights.insightsOf, accountsNow: accounts.accountsNow };
};
export type App = Awaited<ReturnType<typeof load>>;

const KIND: Record<Part, Kind> = { food: 'eating_out', groceries: 'grocery', shopping: 'store', travel: 'travel', health: 'health', fun: 'fun', bills: 'bills', people: 'person', cash: 'cash', local: 'local', fees: 'bills' };
/** The shop a name on a message stands for. */
export const shopSpelled = (said: string) => {
  const x = squash(said);
  return x.length < 3 ? undefined : [...shops.values()].find((s) => [s.name, ...s.card, ...s.upi, s.vpa.split('@')[0]].map(squash).some((y) => y === x || (Math.min(x.length, y.length) > 4 && (y.includes(x) || x.includes(y)))));
};
/** Stands in for the AI: right about what it knows, and silent about one shop in eight. */
const sortPlaces = (names: string[]) => names.flatMap((said) => {
  const s = shopSpelled(said);
  return s && squash(s.name).length % 8 !== 1 ? [{ said, name: s.name, kind: KIND[s.part] }] : [];
});

const tick = () => new Promise<void>((r) => setImmediate(r));
let boots = 0;

export class Phone {
  app!: App;
  allowed = false;
  /** Every name the app sent away to be sorted. */
  readonly sent: string[] = [];
  /** Where the app is killed: before the inbox answers, before the AI answers, or after this many writes. */
  private hang?: 'inbox' | 'places';
  readonly disk = new Map<string, string>();
  private now!: Running;
  private changed?: () => void;

  private readonly inbox: Message[];
  constructor(inbox: Message[]) { this.inbox = inbox; }

  private messagesSince = async (since: number) => {
    if (this.hang === 'inbox') return new Promise<Message[]>(() => {});
    // As in Inbox.kt: only senders with a name, and only what has arrived.
    return this.inbox.filter((m) => m.at > since && m.at <= clock && /[a-z]/i.test(m.from)).map((m) => ({ ...m }));
  };
  read = (since: number) => this.messagesSince(since);

  /** Starts the app as a new process. Whatever the last one had only in memory is gone. */
  async start() {
    if (this.now) this.now.writes = 0;
    this.hang = undefined;
    this.changed = undefined;
    const n = ++boots;
    this.now = running[n] = {
      disk: this.disk, writes: Infinity, wake: [],
      guard: { platform: 'android', permissions: async () => ({ messages: this.allowed ? 'granted' : 'denied' }), messagesSince: this.messagesSince, onInboxChanged: (f: () => void) => { this.changed = f; return () => { this.changed = undefined; }; } },
      places: async (names) => { this.sent.push(...names); return this.hang === 'places' ? new Promise(() => {}) : sortPlaces(names); },
    };
    this.app = await load(n);
    const { useStore, usePlaces, useAbout, useDid, useAI } = this.app;
    while (![useStore, usePlaces, useAbout, useDid, useAI].every((s) => s.persist.hasHydrated())) await tick();
    // Shops are sorted only for someone who agreed to AI.
    useAI.getState().turnOn();
    this.app.startMessages();
    await this.idle();
  }
  async idle() {
    let quiet = 0;
    for (let i = 0; quiet < 4 && i < 400; i++) {
      await tick();
      quiet = this.app.useMessageStatus.getState().reading || this.app.usePlaces.getState().busy ? 0 : quiet + 1;
    }
  }
  /** They open the app, which reads what is new. */
  async open() { this.now.wake.forEach((f) => f('active')); await this.idle(); }
  /** A message arrives while the app is running. */
  async ring(times = 1) { for (let i = 0; i < times; i++) this.changed?.(); await this.idle(); }

  /** Opens the app and kills it at one moment of the read, then starts it again. */
  async killed(when: 'inbox' | 'writing' | 'places') {
    if (when === 'writing') this.now.writes = 0; else this.hang = when;
    this.now.wake.forEach((f) => f('active'));
    for (let i = 0; i < 12; i++) await tick();
    await this.start();
  }
  /** A new version of the app, whose reader is better than the one that wrote the ledger. */
  async update() {
    const kept = JSON.parse(this.disk.get('spendiq')!);
    kept.state.readBy = this.app.READER - 1;
    this.now.writes = 0;
    this.disk.set('spendiq', JSON.stringify(kept));
    await this.start();
  }
}
