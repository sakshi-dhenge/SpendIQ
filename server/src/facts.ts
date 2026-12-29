import type { Found } from '../../app/src/ai/agent/types.ts';

/**
 * Two public figures that a web page often has wrong or old: a currency in rupees, and the price of a mutual fund. Both sources
 * are free and need no key. They see a currency's code or a fund's name, and nothing else of the question.
 */
const MS = 6000;
const DAY = 86_400_000;
const FRESH = 12 * DAY;

const currencies: [RegExp, string, string][] = [
  [/\b(?:singapore dollars?|sgd)\b/, 'SGD', 'Singapore dollar'], [/\b(?:australian dollars?|aud)\b/, 'AUD', 'Australian dollar'],
  [/\b(?:canadian dollars?|cad)\b/, 'CAD', 'Canadian dollar'], [/\b(?:hong kong dollars?|hkd)\b/, 'HKD', 'Hong Kong dollar'],
  [/\b(?:dollars?|usd)\b/, 'USD', 'US dollar'], [/\b(?:euros?|eur)\b/, 'EUR', 'euro'], [/\b(?:british pounds?|pounds?|gbp|sterling)\b/, 'GBP', 'British pound'],
  [/\b(?:yen|jpy)\b/, 'JPY', 'Japanese yen'], [/\b(?:baht|thb)\b/, 'THB', 'Thai baht'], [/\b(?:ringgit|myr)\b/, 'MYR', 'Malaysian ringgit'],
];
const filler = new Set(('a an and are current direct doing fund growth how in india is latest mutual nav now of on or performance plan price rate regular return returns '
  + 'scheme sip the today value what yesterday year years').split(' '));

const spoken = (at: number) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const rupees = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const iso = (at: number) => new Date(at).toISOString().slice(0, 10);

type Json = (url: string) => Promise<unknown>;

async function currency(words: string, json: Json): Promise<Found | undefined> {
  if (!/\b(?:rupees?|inr|exchange|rate|convert|forex|price|value)\b/.test(words)) return;
  const [, code, name] = currencies.find(([re]) => re.test(words)) ?? [];
  if (!code) return;
  const { date, rates } = await json(`https://api.frankfurter.dev/v1/latest?base=${code}&symbols=INR`) as { date: string; rates: { INR: number } };
  if (!(rates.INR > 0) || !(Date.now() - Date.parse(date) < FRESH)) return;
  // One yen is less than a rupee.
  const units = code === 'JPY' ? 100 : 1;
  return {
    title: `${units} ${name} in rupees`, site: 'ecb.europa.eu', date,
    url: `https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-${code === 'EUR' ? 'inr' : code.toLowerCase()}.en.html`,
    text: `${units} ${name} = ${rupees(rates.INR * units)}, from the European Central Bank's rates for ${spoken(Date.parse(date))}. A bank or a card usually charges more than this.`,
  };
}

async function fund(words: string, json: Json): Promise<Found | undefined> {
  if (!/\b(?:nav|mutual|fund|sip)\b/.test(words)) return;
  const name = words.split(' ').filter((w) => !filler.has(w) && !/^(?:19|20)\d\d$/.test(w));
  if (name.length < 2) return;
  const all = await json(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(name.join(' '))}`) as { schemeCode: number; schemeName: string }[];
  const direct = all.filter((s) => /direct/i.test(s.schemeName) && /growth/i.test(s.schemeName) && !/idcw|dividend|bonus/i.test(s.schemeName));
  // Several funds fit the words, so the question doesn't say which one it means.
  if (direct.length !== 1) return;
  const { meta, data } = await json(`https://api.mfapi.in/mf/${direct[0].schemeCode}`) as { meta: { scheme_name: string }; data: { date: string; nav: string }[] };
  const prices = data.map((d) => ({ at: Date.parse(d.date.split('-').reverse().join('-')), nav: Number(d.nav) }));
  const last = prices[0];
  if (!last || !(last.nav > 0) || Date.now() - last.at > FRESH) return;
  const grew = (years: number) => {
    const then = new Date(last.at);
    then.setUTCFullYear(then.getUTCFullYear() - years);
    const was = prices.find((p) => p.at <= then.getTime());
    return was && was.nav > 0 && then.getTime() - was.at < FRESH ? `${((((last.nav / was.nav) ** (1 / years)) - 1) * 100).toFixed(1)}%` : undefined;
  };
  const [one, three, five] = [1, 3, 5].map(grew);
  return {
    title: meta.scheme_name, site: 'amfiindia.com', url: 'https://www.amfiindia.com/net-asset-value', date: iso(last.at),
    text: `Price of one unit (NAV): ${rupees(last.nav)} on ${spoken(last.at)}, direct plan, growth.${one ? ` Change in the last year: ${one}.` : ''}`
      + `${three ? ` Over 3 years: ${three} a year.` : ''}${five ? ` Over 5 years: ${five} a year.` : ''} What a fund did before doesn't say what it will do next.`,
  };
}

/** Nothing when the question isn't about one of the two, isn't clear, or the source doesn't answer in time. */
export async function publicFact(query: string, request: typeof fetch): Promise<Found | undefined> {
  const words = query.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const json: Json = async (url) => {
    const response = await request(url, { redirect: 'manual', signal: AbortSignal.timeout(MS) });
    if (!response.ok) throw new Error('No answer');
    return response.json();
  };
  return await fund(words, json).catch(() => undefined) ?? await currency(words, json).catch(() => undefined);
}
