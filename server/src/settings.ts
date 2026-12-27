export type Settings = {
  mode: 'mock' | 'live';
  apiKey: string;
  quickCommerceKey: string;
  quickCommerceDailyLimit: number;
  appToken: string;
  dailyLimit: number;
  corsOrigins: string[];
  ratePerMinute: number;
  trustedProxies: number;
};

const count = (value: string | undefined, fallback: number) => {
  const n = Number(value?.trim() || fallback);
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('Limits and TRUSTED_PROXIES must be whole numbers');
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
    quickCommerceKey: env.QUICKCOMMERCE_API_KEY?.trim() ?? '',
    quickCommerceDailyLimit: count(env.QUICKCOMMERCE_DAILY_LIMIT, 48),
    appToken: env.APP_TOKEN?.trim() ?? '',
    dailyLimit: count(env.DAILY_LIMIT, 100),
    corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:8081').split(',').map((o) => o.trim()).filter(Boolean),
    ratePerMinute: count(env.RATE_LIMIT_PER_MINUTE, 30),
    trustedProxies: count(env.TRUSTED_PROXIES, 0),
  };
}
