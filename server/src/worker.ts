import type { DurableObjectNamespace, DurableObjectState, ExecutionContext, Request as WorkerRequest } from '@cloudflare/workers-types';
import { createApp } from './app.ts';
import { type BudgetGrant, dailyBudget, leasedCharge, memoryLimit } from './limit.ts';
import { listen } from './listenWorker.ts';
import { seenCounter } from './seen.ts';
import { readSettings } from './settings.ts';

type RateLimit = { limit(options: { key: string; delta?: number }): Promise<{ success: boolean }> };
type Env = { RATE_LIMIT?: RateLimit; BUDGET: DurableObjectNamespace; SESSIONS: DurableObjectNamespace } & Record<string, unknown>;

// One SQLite-backed Durable Object for all locations. Only a day and the paise spent are stored, and under another name how often the app was opened.
export class Budget {
  readonly #budget: (cost: number, want?: number) => BudgetGrant;
  readonly #seen: ReturnType<typeof seenCounter>;

  constructor(ctx: DurableObjectState, env: Record<string, string>) {
    this.#budget = dailyBudget(readSettings(env).dailyLimit, ctx.storage.kv);
    this.#seen = seenCounter(ctx.storage.kv);
  }

  fetch(request: Request) {
    const { host, searchParams } = new URL(request.url);
    if (host === 'seen') {
      const row = searchParams.get('row');
      if (row) this.#seen.add(row);
      return Response.json(row ? {} : this.#seen.read());
    }
    const [rawCost, rawWant] = new URL(request.url).pathname.slice(1).split('/');
    const cost = Number(rawCost);
    const want = rawWant === undefined ? cost : Number(rawWant);
    const grant = this.#budget(cost, want);
    return Response.json(grant, { status: grant.ok ? 200 : 429 });
  }
}

// Keep Durable Objects in Asia-Pacific near Indian callers and Sarvam.
const placement = { locationHint: 'apac' } as const;
const DOC_SLOTS = 8;
let app: ReturnType<typeof createApp> | undefined;

function start(env: Env, session = false) {
  const settings = readSettings(env as Record<string, string | undefined>);
  const limiter = env.RATE_LIMIT;
  // Fresh DO stub per call: Cloudflare Workers forbid reusing an I/O handle across requests.
  const charge = leasedCharge(settings.dailyLimit, async (cost, want) => {
    const r = await env.BUDGET.getByName('global', placement).fetch(`https://budget/${cost}/${want}`);
    return (await r.json()) as BudgetGrant;
  });
  // The same counter under another name. Each search takes its share of the day, so the day ends after the set number.
  const share = settings.searchDailyLimit ? Math.ceil(settings.dailyLimit / settings.searchDailyLimit) : settings.dailyLimit + 1;
  const searches = async () => (await env.BUDGET.getByName('searches', placement).fetch(`https://budget/${share}`)).ok;
  const seen = async (row?: string) => (await env.BUDGET.getByName('seen', placement).fetch(`https://seen/${row ? '?row=' + encodeURIComponent(row) : ''}`)).json();
  return createApp({
    seen,
    settings: session ? { ...settings, fairPrices: false } : settings,
    listen: session ? undefined : listen(settings.apiKey, settings.sarvamUrl),
    charge,
    searches,
    // Cloudflare runs many copies of a Worker, so counting in memory alone would let most calls through.
    allow: limiter ? async (key, delta) => (await limiter.limit({ key, delta })).success : memoryLimit(settings.ratePerMinute),
    // Cloudflare sets this header itself, so a caller can't fake it.
    clientIp: (c) => c.req.header('cf-connecting-ip') ?? 'unknown',
  });
}

// Reused pool of objects for PDF/photo uploads, which can outlast a plain Worker's 10 ms CPU budget.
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
  fetch(request: Request & WorkerRequest, env: Env, ctx: ExecutionContext) {
    const path = new URL(request.url).pathname;
    if (path === '/v1/documents' && request.method === 'POST') {
      const slot = `doc-${Math.floor(Math.random() * DOC_SLOTS)}`;
      return env.SESSIONS.getByName(slot, placement).fetch(request);
    }
    return (app ??= start(env)).fetch(request, env, ctx);
  },
};
