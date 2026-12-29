export type Settings = {
  mode: 'mock' | 'live';
  apiKey: string;
  sarvamUrl?: string;
  agentModel: 'sarvam-105b' | 'sarvam-105b-conversations';
  quickCommerceKey: string;
  quickCommerceDailyLimit: number;
  serpApiKey: string;
  serpApiDailyLimit: number;
  /** Our agent at Sarvam that has their web search on. Without it nothing is searched. */
  searchAgent: string;
  searchDailyLimit: number;
  /** Free searches of brands' own shops, in live mode. Needs no key. */
  openShopsDailyLimit: number;
  /** The government's daily average prices, in live mode. Needs no key. */
  fairPrices: boolean;
  /** Used when the app sends no location, so a demo needs no location permission. */
  shopLocation?: { lat: number; lon: number };
  appToken: string;
  /** Opens the counts of `seen.ts`. Without one nobody can read them. */
  seenKey: string;
  /** The most that Sarvam may cost in one UTC day, in paise. */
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

function paise(rupees: string | undefined, fallback: number) {
  const n = Math.round(Number(rupees?.trim() || fallback) * 100);
  if (!Number.isSafeInteger(n) || n < 0) throw new Error('DAILY_RUPEES must be an amount in rupees, such as 50');
  return n;
}

function place(raw?: string): Settings['shopLocation'] {
  const [lat, lon] = (raw ?? '').split(',').map((n) => Number.parseFloat(n));
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : undefined;
}

export function localAddress(value?: string) {
  const address = value?.trim();
  if (!address) return;
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?\/?$/i.test(address)) {
    throw new Error('SARVAM_URL must be a local HTTP or HTTPS origin on localhost or 127.0.0.1');
  }
  const url = new URL(address);
  if (url.port === '0') throw new Error('SARVAM_URL needs a listening port');
  return url.origin;
}

export const modeName = (s: Settings) => s.mode === 'live' && s.sarvamUrl ? 'stand-in' : s.mode;

export function readSettings(env: Record<string, string | undefined>): Settings {
  const agentModel = env.SARVAM_AGENT_MODEL?.trim() || 'sarvam-105b-conversations';
  if (agentModel !== 'sarvam-105b' && agentModel !== 'sarvam-105b-conversations') throw new Error('Unsupported SARVAM_AGENT_MODEL');
  const mode = env.SARVAM_MODE?.trim().toLowerCase() || 'mock';
  const sarvamUrl = localAddress(env.SARVAM_URL);
  const apiKey = sarvamUrl ? '' : env.SARVAM_API_KEY?.trim() ?? '';
  if (mode !== 'mock' && mode !== 'live') throw new Error('SARVAM_MODE must be "mock" or "live"');
  if (mode === 'live' && !apiKey && !sarvamUrl) throw new Error('SARVAM_MODE=live needs SARVAM_API_KEY in the environment');
  return {
    mode,
    apiKey,
    sarvamUrl,
    agentModel,
    quickCommerceKey: env.QUICKCOMMERCE_API_KEY?.trim() ?? '',
    quickCommerceDailyLimit: count(env.QUICKCOMMERCE_DAILY_LIMIT, 48),
    serpApiKey: env.SERPAPI_API_KEY?.trim() ?? '',
    serpApiDailyLimit: count(env.SERPAPI_DAILY_LIMIT, 40),
    searchAgent: env.SARVAM_SEARCH_AGENT?.trim() ?? '',
    searchDailyLimit: count(env.SEARCH_DAILY_LIMIT, 200),
    openShopsDailyLimit: count(env.OPEN_SHOPS_DAILY_LIMIT, 200),
    fairPrices: env.FAIR_PRICES?.trim().toLowerCase() !== 'off',
    shopLocation: place(env.SHOP_LOCATION),
    appToken: env.APP_TOKEN?.trim() ?? '',
    seenKey: env.SEEN_KEY?.trim() ?? '',
    dailyLimit: paise(env.DAILY_RUPEES, 50),
    corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:8081').split(',').map((o) => o.trim()).filter(Boolean),
    ratePerMinute: count(env.RATE_LIMIT_PER_MINUTE, 120),
    trustedProxies: count(env.TRUSTED_PROXIES, 0),
  };
}
