import { createApp } from './app.ts';
import { memoryLimit } from './limit.ts';
import { readSettings } from './settings.ts';

type RateLimit = { limit(options: { key: string; delta?: number }): Promise<{ success: boolean }> };
type Env = { RATE_LIMIT?: RateLimit } & Record<string, unknown>;

let app: ReturnType<typeof createApp> | undefined;

function start(env: Env) {
  const settings = readSettings(env as Record<string, string | undefined>);
  const limiter = env.RATE_LIMIT;
  return createApp({
    settings,
    // Cloudflare runs many copies of a Worker, so counting in memory alone would let most calls through.
    allow: limiter ? async (key, delta) => (await limiter.limit({ key, delta })).success : memoryLimit(settings.ratePerMinute),
    // Cloudflare sets this header itself, so a caller can't fake it.
    clientIp: (c) => c.req.header('cf-connecting-ip') ?? 'unknown',
  });
}

export default {
  fetch: (request: Request, env: Env) => (app ??= start(env)).fetch(request, env),
};
