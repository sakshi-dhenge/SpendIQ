import { z } from 'zod';
import type { Found, SearchRequest } from '../../app/src/ai/agent/types.ts';
import { publicFact } from './facts.ts';
import { type Charge, dailyLimit } from './limit.ts';
import { localAddress, type Settings } from './settings.ts';

const AGENTS = 'https://chat.sarvamclaw.sarvam.ai/v1/conversations';
const TURNS = 'https://chat.sarvamclaw.sarvam.ai/v1/responses';
const SEARCH_MS = 12_000;
/** In paise. Sarvam has no published price for a search, so this is a careful guess, and `SEARCH_DAILY_LIMIT` holds beside it. */
const COST = 100;

const official = [
  'rbi.org.in', 'sebi.gov.in', 'amfiindia.com', 'npci.org.in', 'incometax.gov.in', 'indiapost.gov.in',
  'dicgc.org.in', 'nism.ac.in', 'ncfe.org.in', 'sbi.co.in', 'bank.sbi', 'hdfcbank.com', 'icicibank.com', 'axisbank.com', 'kotak.com', 'bank.in',
];
const priority = (site: string) => Number(official.some(d => site === d || site.endsWith('.' + d)));
const page = z.object({ title: z.string(), url: z.string().max(2048), highlights: z.array(z.string()).max(20), published_date: z.string().nullish() });
const results = z.object({ results: z.array(z.unknown()).max(100) });

function plain(s: string, max: number) {
  return s.slice(0, 4000).replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|amp|quot|#39);/g, x =>
    ({ '&amp;': '&', '&quot;': '"', '&#39;': "'" })[x] ?? ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function pages(raw: unknown): Found[] {
  const seen = new Set<string>();
  const found: Found[] = [];
  for (const row of results.safeParse(raw).data?.results ?? []) {
    const data = page.safeParse(row).data;
    if (!data || !URL.canParse(data.url)) continue;
    const url = new URL(data.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || seen.has(url.href)) continue;
    const site = url.hostname.replace(/^www\./, '');
    // A bare image or file host says nothing about who wrote it.
    if (/^(?:images?|img|static|cdn|assets?|media)\d*\./.test(site)) continue;
    const title = plain(data.title, 160);
    const text = plain(data.highlights.join(' '), 900);
    const date = data.published_date && plain(data.published_date, 10);
    if (!title || !text) continue;
    seen.add(url.href);
    found.push({ title, url: url.href, site, text, ...(date && { date }) });
  }
  return found.sort((a, b) => priority(b.site) - priority(a.site)).slice(0, 4);
}

/** Reads Sarvam's events up to the pages its search found. What the model would write about them isn't waited for. */
async function firstPages(body: ReadableStream<Uint8Array>): Promise<unknown> {
  const decoder = new TextDecoder();
  let rest = '';
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    const lines = (rest + decoder.decode(chunk, { stream: true })).split('\n');
    rest = lines.pop()!;
    for (const line of lines) {
      if (!line.startsWith('data: {')) continue;
      const event = JSON.parse(line.slice(6)) as { type?: string; output?: unknown };
      if (event.type === 'tool-output-available') return event.output;
      if (event.type === 'error' || event.type === 'tool-output-error') return;
    }
  }
}

export function searcher(settings: Settings, charge: Charge, request: typeof fetch = fetch, allow: Charge = dailyLimit(settings.searchDailyLimit)) {
  const base = localAddress(settings.sarvamUrl);
  const post = (url: string, body: object, headers = {}) => request(url, {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(base ? 18_000 : SEARCH_MS),
    headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
  });

  async function bySarvam(query: string) {
    const headers = { authorization: `Bearer ${settings.apiKey}`, 'x-panja-origin': 'managed_agents' };
    const agentId = settings.searchAgent;
    const begun = await post(AGENTS, { agentId }, headers);
    const { id } = await begun.json() as { id?: string };
    if (!begun.ok || !id) return;
    try {
      const turn = await post(TURNS, { id, agentId, message: { id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text: query }] } }, headers);
      if (turn.ok && turn.body) return await firstPages(turn.body);
      await turn.body?.cancel();
    } finally {
      // Sarvam keeps a conversation until it is deleted, and nobody's question should stay there.
      await request(`${AGENTS}/${id}`, { method: 'DELETE', headers, signal: AbortSignal.timeout(3000) }).catch(() => {});
    }
  }

  async function web({ query, lang }: SearchRequest): Promise<Found[]> {
    if ((!base && !settings.searchAgent) || !await allow(1) || !await charge(base ? 1 : COST)) return [];
    try {
      return pages(base ? await (await post(`${base}/search`, { query, lang })).json() : await bySarvam(query));
    } catch {
      return [];
    }
  }

  return async (question: SearchRequest): Promise<Found[]> => {
    if (settings.mode !== 'live') return [];
    const [fact, found] = await Promise.all([publicFact(question.query, request), web(question)]);
    return fact ? [fact, ...found.slice(0, 3)] : found;
  };
}
