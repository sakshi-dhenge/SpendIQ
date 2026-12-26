export type Settings = {
  mode: 'mock' | 'live';
  apiKey: string;
  corsOrigins: string[];
  ratePerMinute: number;
  trustedProxies: number;
};

const count = (value: string | undefined, fallback: number) => {
  const n = Number(value?.trim() || fallback);
  if (!Number.isInteger(n) || n < 0) throw new Error('RATE_LIMIT_PER_MINUTE and TRUSTED_PROXIES must be whole numbers');
  return n;
};

export function readSettings(env: Record<string, string | undefined>): Settings {
  const mode = env.SARVAM_MODE?.trim().toLowerCase() || 'mock';
  const apiKey = env.SARVAM_API_KEY?.trim() ?? '';
  if (mode !== 'mock' && mode !== 'live') throw new Error('SARVAM_MODE must be "mock" or "live"');
  if (mode === 'live' && !apiKey) throw new Error('SARVAM_MODE=live needs SARVAM_API_KEY in the environment');
  return {
    mode,
    apiKey,
    corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:8081').split(',').map((o) => o.trim()).filter(Boolean),
    ratePerMinute: count(env.RATE_LIMIT_PER_MINUTE, 30),
    trustedProxies: count(env.TRUSTED_PROXIES, 0),
  };
}
