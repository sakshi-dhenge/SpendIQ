import type { DurableObjectNamespace, DurableObjectState } from '@cloudflare/workers-types';
import { createApp } from './app.ts';
import { dailyLimit, memoryLimit } from './limit.ts';
import { readSettings } from './settings.ts';

type RateLimit = { limit(options: { key: string; delta?: number }): Promise<{ success: boolean }> };
type Env = { RATE_LIMIT?: RateLimit; BUDGET: DurableObjectNamespace } & Record<string, unknown>;

// One SQLite-backed Durable Object for all locations. Only a day and a count are stored.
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

let app: ReturnType<typeof createApp> | undefined;

function start(env: Env) {
  const settings = readSettings(env as Record<string, string | undefined>);
  const limiter = env.RATE_LIMIT;
  return createApp({
    settings,
    charge: async (cost) => (await env.BUDGET.getByName('global').fetch(`https://budget/${cost}`)).ok,
    // Cloudflare runs many copies of a Worker, so counting in memory alone would let most calls through.
    allow: limiter ? async (key, delta) => (await limiter.limit({ key, delta })).success : memoryLimit(settings.ratePerMinute),
    // Cloudflare sets this header itself, so a caller can't fake it.
    clientIp: (c) => c.req.header('cf-connecting-ip') ?? 'unknown',
  });
}

export default {
  fetch: (request: Request, env: Env) => (app ??= start(env)).fetch(request, env),
};
