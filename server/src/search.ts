import { z } from 'zod';
import type { Found, SearchRequest } from '../../app/src/ai/agent/types.ts';
import { dailyLimit } from './limit.ts';
import { localAddress, type Settings } from './settings.ts';
import type { Charge } from './shopping/lookup.ts';

const official = [
  'rbi.org.in', 'sebi.gov.in', 'amfiindia.com', 'npci.org.in', 'incometax.gov.in', 'indiapost.gov.in',
  'dicgc.org.in', 'nism.ac.in', 'ncfe.org.in', 'sbi.co.in', 'bank.sbi', 'hdfcbank.com', 'icicibank.com', 'axisbank.com', 'kotak.com', 'bank.in',
];
const priority = (site: string) => Number(official.some(d => site === d || site.endsWith('.' + d)));
const page = z.object({ title: z.string(), link: z.string().max(2048), snippet: z.string(), date: z.string().nullish() });
const results = z.object({ organic_results: z.array(z.unknown()).max(100) });

function plain(s: string, max: number) {
  return s.slice(0, 4000).replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|amp|quot|#39);/g, x =>
    ({ '&amp;': '&', '&quot;': '"', '&#39;': "'" })[x] ?? ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function pages(raw: unknown): Found[] {
  const seen = new Set<string>();
  const found: Found[] = [];
  for (const row of results.safeParse(raw).data?.organic_results ?? []) {
    const data = page.safeParse(row).data;
    if (!data || !URL.canParse(data.link)) continue;
    const url = new URL(data.link);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || seen.has(url.href)) continue;
    const site = url.hostname.replace(/^www\./, '');
    // A bare image or file host says nothing about who wrote it.
    if (/^(?:images?|img|static|cdn|assets?|media)\d*\./.test(site)) continue;
    const title = plain(data.title, 160);
    const text = plain(data.snippet, 400);
    const date = data.date && plain(data.date, 60);
    if (!title || !text) continue;
    seen.add(url.href);
    found.push({ title, url: url.href, site, text, ...(date && { date }) });
  }
  return found.sort((a, b) => priority(b.site) - priority(a.site)).slice(0, 4);
}

export function searcher(settings: Settings, charge: Charge, request: typeof fetch = fetch) {
  const allow = dailyLimit(settings.searchDailyLimit);
  const base = localAddress(settings.sarvamUrl);
  return async ({ query, lang }: SearchRequest): Promise<Found[]> => {
    if (settings.mode !== 'live' || (!base && !settings.serpApiKey) || !allow(1) || !await charge(1)) return [];
    const url = new URL(base ? base + '/search' : 'https://serpapi.com/search.json');
    const options: RequestInit = { redirect: 'manual', signal: AbortSignal.timeout(base ? 18_000 : 8000) };
    if (base) {
      options.method = 'POST';
      options.headers = { 'content-type': 'application/json' };
      options.body = JSON.stringify({ query, lang });
    } else {
      url.search = new URLSearchParams({ engine: 'google', gl: 'in', hl: 'en', q: query, api_key: settings.serpApiKey }).toString();
    }
    try {
      const response = await request(url, options);
      if (response.ok) return pages(await response.json());
      await response.body?.cancel();
    } catch {
      // A failed lookup cannot support a claim. Fetch errors may contain the URL, including the key.
    }
    return [];
  };
}
