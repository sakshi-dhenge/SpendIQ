import type { DurableObjectNamespace, DurableObjectState, Request as WorkerRequest } from '@cloudflare/workers-types';
import { createApp } from './app.ts';
import { dailyLimit, memoryLimit } from './limit.ts';
import { listen } from './listenWorker.ts';
import { readSettings } from './settings.ts';

type RateLimit = { limit(options: { key: string; delta?: number }): Promise<{ success: boolean }> };
type Env = { RATE_LIMIT?: RateLimit; BUDGET: DurableObjectNamespace; SESSIONS: DurableObjectNamespace } & Record<string, unknown>;

// One SQLite-backed Durable Object for all locations. Only a day and the paise spent are stored.
export class Budget {
  readonly #charge: (cost: number) => boolean;

  constructor(ctx: DurableObjectState, env: Record<string, string>) {
    this.#charge = dailyLimit(readSettings(env).dailyLimit, ctx.storage.kv);
  }

  fetch(request: Request) {
    const cost = Number(new URL(request.url).pathname.slice(1));
    return new Response(null, { status: this.#charge(cost) ? 204 : 429 });
  }
}

// Durable Objects take regional hints separately from the Worker's Mumbai placement.
const placement = { locationHint: 'apac' } as const;
let app: ReturnType<typeof createApp> | undefined;

function start(env: Env, session = false) {
  const settings = readSettings(env as Record<string, string | undefined>);
  const limiter = env.RATE_LIMIT;
  return createApp({
    settings: session ? { ...settings, fairPrices: false } : settings,
    listen: session ? listen(settings.apiKey, settings.sarvamUrl) : undefined,
    charge: async (cost) => (await env.BUDGET.getByName('global', placement).fetch(`https://budget/${cost}`)).ok,
    // Cloudflare runs many copies of a Worker, so counting in memory alone would let most calls through.
    allow: limiter ? async (key, delta) => (await limiter.limit({ key, delta })).success : memoryLimit(settings.ratePerMinute),
    // Cloudflare sets this header itself, so a caller can't fake it.
    clientIp: (c) => c.req.header('cf-connecting-ip') ?? 'unknown',
  });
}

// One short-lived object per stream or upload. These can outlast a plain Worker's 10 ms CPU budget.
// The same app checks the token, IP limit and shared budget. No session data is persisted.
export class Session {
  readonly #app: ReturnType<typeof createApp>;

  constructor(_ctx: DurableObjectState, env: Env) {
    this.#app = start(env, true);
  }

  fetch(request: Request) {
    return this.#app.fetch(request);
  }
}

export default {
  fetch(request: Request & WorkerRequest, env: Env) {
    const path = new URL(request.url).pathname;
    if ((path === '/v1/listen' && request.method === 'GET') || (path === '/v1/documents' && request.method === 'POST')) {
      const session = env.SESSIONS.get(env.SESSIONS.newUniqueId(), placement);
      return session.fetch(request);
    }
    return (app ??= start(env)).fetch(request, env);
  },
};
