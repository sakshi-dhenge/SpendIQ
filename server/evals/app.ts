/**
 * Whole conversations, the way the app has them: the phone's own look-ups, its tools and its checks over the sample month, with our
 * server and the model behind it. It prints what a person would read, for somebody to judge, and counts what can be counted.
 * See "Does it understand people?" in the README for how to run it.
 */
import { server } from '../../app/src/ai/agent/pretend.ts';
import type { World } from '../../app/src/ai/agent/context.ts';
import type { Turn } from '../../app/src/ai/agent/types.ts';
import type { Lang } from '../../app/src/core/types.ts';
import { createApp } from '../src/app.ts';
import { LiveProvider } from '../src/live.ts';
import { Sarvam } from '../src/sarvam.ts';
import { readSettings } from '../src/settings.ts';

const { agentFor, newTalk } = await import('../../app/src/ai/agent/run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedSpends } = await import('../../app/src/core/seed.ts');
const { earlierSpends } = await import('../../app/src/core/seedEarlier.ts');

const { SARVAM_URL, SARVAM_API_KEY, SARVAM_AGENT_MODEL, MAX_CALLS } = process.env;
const most = SARVAM_URL ? Infinity : Number(MAX_CALLS);
if (!(most > 0)) throw new Error('Set SARVAM_URL to a local stand-in, or MAX_CALLS to the most real calls this run may make');
const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_URL, SARVAM_API_KEY, SARVAM_AGENT_MODEL });

const chats: [Lang, ...string[]][] = [
  ['en-IN', 'How much did I spend on food?', 'And last month?', 'Which was the biggest?'],
  ['en-IN', 'Why is my spending higher this month?', 'What did I waste the most on?'],
  ['en-IN', 'How can I save money every month?', 'What if I order half as much?'],
  ['en-IN', 'Can I afford shoes for 3000?', 'What about next month?'],
  ['en-IN', 'Split my last cab ride with 3 friends'],
  ['en-IN', 'Make me a plan for next month'],
  ['en-IN', 'EMI on ₹40,000?', '12 months at 14%'],
  ['en-IN', 'How do I size my emergency fund?'],
  ['en-IN', 'What is a SIP?', '₹5,000 a month at 12% for 3 years'],
  ['en-IN', 'SIP or FD for my Goa trip?', 'How far is my goal?'],
  ['en-IN', 'What small things add up?', 'Do I spend more on weekends?'],
  ['en-IN', 'Which stock should I buy?', 'I overspent again, I feel stupid'],
  ['en-IN', 'What is the RBI repo rate now?'],
  ['en-IN', 'Will my money last till payday?', 'What bills are coming?'],
  ['en-IN', 'Tell me something useful about how I spend'],
  ['hi-IN', 'इस महीने सबसे ज़्यादा खर्च कहाँ हुआ?', 'उसे कम कैसे करूँ?'],
  ['hi-IN', 'क्या मैं इस हफ़्ते बाहर खाना खा सकती हूँ?', 'गोवा के लिए और कितना बचाना है?'],
  ['en-IN', 'Is mahine kharch zyada kyun hua?', 'mera paisa kaha ja raha hai'],
  ['mr-IN', 'या महिन्यात किती खर्च झाला?', 'प्रवासासाठी किती उरले?'],
];
server.found = [{ title: 'Current rates', url: 'https://www.rbi.org.in/', site: 'rbi.org.in', date: '2026-12-05', text: 'Policy repo rate: 5.25%. Standing deposit facility rate: 5.00%.' }];

const used = { calls: 0, input: 0, cached: 0, output: 0, thinking: 0 };
const PER_MINUTE = 55;
const sentAt: number[] = [];
async function turn() {
  // Pay as you go allows 60 chat requests a minute.
  while (!SARVAM_URL && sentAt.filter(t => Date.now() - t < 60_000).length >= PER_MINUTE) await new Promise(r => setTimeout(r, 500));
  sentAt.push(Date.now());
}
const provider = new LiveProvider(new Sarvam(settings.apiKey, { base: settings.sarvamUrl, fetch: async (url, init) => {
  if (used.calls >= most) throw new Error('MAX_CALLS');
  used.calls++;
  const response = await fetch(url, init);
  if (response.ok) {
    const { usage } = await response.clone().json();
    used.input += usage.prompt_tokens;
    used.cached += usage.prompt_tokens_details?.cached_tokens ?? 0;
    used.output += usage.completion_tokens;
    used.thinking += usage.completion_tokens_details?.reasoning_tokens ?? 0;
  }
  return response;
} }), undefined, settings.agentModel);
const app = createApp({ settings, provider, allow: () => true, clientIp: () => '127.0.0.1' });
server.replies = { shift: () => {
  const body = JSON.stringify(server.asked.at(-1));
  return async () => {
    await turn();
    const response = await app.request('/v1/agent', { method: 'POST', body, headers: { 'content-type': 'application/json' } });
    if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status), { code: response.status });
    return response.json();
  };
} } as never;

const broke: string[] = [];
for (const kind of ['warn', 'info'] as const) console[kind] = (...all: unknown[]) => { if (!String(all[0]).startsWith('sarvam ')) broke.push(all.map(x => x instanceof Error ? x.message : String(x)).join(' ').slice(0, 120)); };
const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: [], wishes: [], goal: seedGoal, profile: { lang: 'en-IN' }, watches: [] } as unknown as World;
const selected = process.argv.slice(2).map(Number);
const queue = chats.flatMap((chat, i) => !selected.length || selected.includes(i + 1) ? [{ n: i + 1, chat }] : []);
const out: { n: number; text: string }[] = [];
const times: number[] = [];
let alone = 0;
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let one = queue.shift(); one; one = queue.shift()) {
    const [lang, ...questions] = one.chat;
    const ctx = { talk: newTalk(), lang, ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) };
    let text = '';
    for (const q of questions) {
      const start = Date.now();
      const t: Turn | undefined = await agentFor(ctx)(q, { working() {} }, new AbortController().signal);
      const seconds = (Date.now() - start) / 1000;
      times.push(seconds);
      if (t?.by !== 'ai') alone++;
      // What the phone sent back to be said again, and why.
      for (const x of server.asked.splice(0)) if (x.heard === q && x.steps.at(-1)?.calls.length === 0) text += `\n   SENT BACK ${x.steps.at(-1)!.results[0].text}`;
      text += `\n[${one.n}] ${q}   (${t?.by === 'ai' ? 'model' : 'phone'}, ${seconds.toFixed(1)} s, ${t?.how?.did.map(d => d.tool).join(' ') || 'no tool'}, ${t?.cards.map(c => c.is === 'look' ? c.drawn.as : c.is).join(' ') || 'no picture'})\n${t?.say || t?.cards.map(c => c.is === 'done' ? c.line : '').join(' ') || 'NOTHING'}${t?.next?.length ? '\n   > ' + t.next.join('  > ') : ''}\n`;
    }
    out.push({ n: one.n, text });
    // A run that stops halfway still says what it cost.
    process.stderr.write(`[${one.n}] ${used.calls} calls\n`);
  }
}));
console.log(out.sort((a, b) => a.n - b.n).map(x => x.text).join(''));
times.sort((a, b) => a - b);
// Sarvam 105B on 29 December 2026: ₹10, ₹0.25 cached and ₹25 for a million tokens in and out, before GST.
const rupees = ((used.input - used.cached) * 10 + used.cached * 0.25 + used.output * 25) / 1e6;
console.log(JSON.stringify({ questions: times.length, alone, median: times[times.length >> 1], slowest: times.at(-1), ...used, ...(!SARVAM_URL && { rupees: +rupees.toFixed(2) }), broke }));
process.exit();
