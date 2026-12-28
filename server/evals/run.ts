/**
 * Does /v1/converse hear the right things? Offline it checks the app's own reader, which is also the fallback.
 *   npm run eval
 *   npm run eval -- --live [--model=sarvam-105b-conversations] [--thinking=low]
 */
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { routesOffline } from '../../app/src/services/route.ts';
import { ASKING, type Asking, LiveProvider } from '../src/live.ts';
import type { AskRoute } from '../src/provider.ts';
import type { Reply, Question as Turn } from '../../app/src/ai/wire.ts';
import { offlineReply } from '../src/conversation.ts';
import { brief, open, sentences } from './conversation.ts';
import { screens, type ScreenCase } from './screens.ts';
import { Sarvam } from '../src/sarvam.ts';
import { localAddress } from '../src/settings.ts';
import { evaluatePlaces } from './places.ts';
import { type Case, CATEGORIES, GROUPS } from './cases.ts';

const RUNS = 3;
/** Sarvam allows 50 to 60 chat calls a minute, depending on the model. */
const EVERY_MS = 1_250;

const { values } = parseArgs({ options: { live: { type: 'boolean' }, places: { type: 'boolean' }, model: { type: 'string' }, thinking: { type: 'string' } } });
const base = values.live ? localAddress(process.env.SARVAM_URL) : undefined;
type Question = Case | ScreenCase | typeof open[number];
const routes = Object.values(GROUPS).flat();
const cases: Question[] = [...routes, ...screens, ...open, ...sentences];

const matches = (got: AskRoute[], want: AskRoute[]) => {
  const rest = [...got];
  return got.length === want.length && want.every((w) => {
    const at = rest.findIndex((g) => {
      const own = (r: AskRoute, key: 'item' | 'name') => (r as { item?: string; name?: string })[key]?.toLowerCase();
      const same = (r: AskRoute) => JSON.stringify(Object.entries({ ...r, item: own(w, 'item') && own(r, 'item'), name: own(w, 'name') && own(r, 'name') }).sort());
      return same(g) === same(w);
    });
    return at >= 0 && rest.splice(at, 1);
  });
};
const right = (got: AskRoute[], c: Case) => [c.want, ...(c.or ?? [])].some((w) => matches(got, w));
const show = (routes: AskRoute[]) => routes.map(({ kind, ...rest }) => [kind, ...Object.entries(rest).map(([k, v]) => `${k}=${v}`)].join(' ')).join(' + ');
const miss = (c: Question, got: string) => console.log(`  MISS  ${c.said}\n        want ${'screen' in c ? JSON.stringify(c.screen) : 'passes' in c ? c.want : show(c.want)}\n        got  ${got}`);
const percent = (n: number, of: number) => `${n} of ${of} (${Math.round((n / of) * 100)}%)`;

function offline() {
  let passed = 0;
  for (const [name, group] of Object.entries(GROUPS)) {
    const got = group.map((c) => routesOffline(c.said, CATEGORIES));
    const good = group.filter((c, i) => right(got[i], c)).length;
    passed += good;
    console.log(`${name}: ${good} of ${group.length}`);
    group.forEach((c, i) => right(got[i], c) || miss(c, show(got[i])));
  }
  console.log(`\nOffline routes: ${percent(passed, routes.length)} right`);
  let exact = 0;
  for (const c of screens) {
    const { screen } = offlineReply(turn(c));
    if (isDeepStrictEqual(screen, c.screen)) exact++;
    else miss(c, JSON.stringify(screen));
  }
  console.log(`Offline screens: ${percent(exact, screens.length)} right`);
}

type Usage = { completion_tokens_details?: { reasoning_tokens?: number | null } | null };
function turn(c: Question): Turn {
  const lang = 'lang' in c ? c.lang : /किती|माझ|दाखव|महिन्या|काल|खाण|जेवण|आणि|झाल|गेले|सगळ|वारानुसार|आठवड|प्रवास|कुठे/.test(c.said)
    ? 'mr-IN' : /[अ-ह]|\b(kitna|kharch|pe|aur|pichhle|khana|hai|dikhao|kyun|kar|ka|ki|ke|se|mahine)\b/i.test(c.said) ? 'hi-IN' : 'en-IN';
  return { brief, lang, heard: c.said, ...('screen' in c && c.last && { last: c.last }) };
}

function correct(got: Reply, c: Question) {
  if (got.by !== 'sarvam') return false;
  if ('passes' in c) return c.passes(got);
  if ('screen' in c) return isDeepStrictEqual(got.screen, c.screen);
  // Earlier route cases express totals as "spent". Match these against the same slice on the new screen.
  const looks = got.screen?.looks ?? [];
  return [c.want, ...(c.or ?? [])].some(expected => {
    const remaining = [...looks];
    return expected.length === looks.length && expected.every(w => {
      const i = remaining.findIndex(l => l.as === 'route' ? matches([l.route], [w]) :
        w.kind === 'spent' && l.as === 'total' && isDeepStrictEqual(l.of, { period: w.period, ...(w.categoryId && { budget: w.categoryId }) }));
      return i >= 0 && remaining.splice(i, 1);
    });
  });
}

type Run = { got: Reply; ms: number; thought?: number; own: boolean };

async function live(key: string) {
  const model = (values.model ?? ASKING.model) as Asking['model'];
  const thinking = values.thinking === 'low' ? 'low' : ASKING.reasoning_effort;
  // The conversations model never thinks, and the docs don't say it takes "none".
  const asking: Asking = model === 'sarvam-105b' ? { model, reasoning_effort: thinking } : { model };

  async function once(c: Question): Promise<Run> {
    let thought: number | undefined;
    const watched: typeof fetch = async (input, init) => {
      const response = await fetch(input, init);
      const body = (await response.clone().json().catch(() => undefined)) as { usage?: Usage } | undefined;
      thought = body?.usage?.completion_tokens_details?.reasoning_tokens ?? undefined;
      return response;
    };
    const started = performance.now();
    const got = await new LiveProvider(new Sarvam(key, { base, fetch: watched }), asking).converse(turn(c));
    return { got, ms: performance.now() - started, thought, own: got.by === 'phone' };
  }

  const jobs = Array.from({ length: RUNS }, () => cases).flat();
  console.log(`${model}, thinking ${asking.reasoning_effort ?? 'off'}: ${cases.length} sentences, ${RUNS} times each, about ${Math.ceil((jobs.length * EVERY_MS) / 60_000)} minutes\n`);
  const runs = await Promise.all(jobs.map(async (c, i) => {
    await new Promise((r) => setTimeout(r, i * EVERY_MS));
    return once(c);
  }));

  // Only what Sarvam itself got right counts, not what the offline reader rescued.
  const good = (r: Run, c: Question) => correct(r.got, c);
  const of = (i: number) => runs.filter((_, j) => j % cases.length === i);
  cases.forEach((c, i) => {
    const wrong = of(i).filter((r) => !good(r, c));
    if (wrong.length) miss(c, `${wrong[0].own ? 'no usable reply' : JSON.stringify(wrong[0].got)}  (wrong ${wrong.length} of ${RUNS})`);
  });
  const times = runs.map((r) => r.ms).sort((a, b) => a - b);
  const at = (p: number) => `${Math.round(times[Math.ceil(times.length * p) - 1])} ms`;
  const thoughts = runs.flatMap((r) => r.thought ?? []);
  console.log(`\nRight: ${percent(runs.filter((r, i) => good(r, jobs[i])).length, runs.length)}`);
  const exact = runs.filter((r, i) => 'screen' in jobs[i] && good(r, jobs[i])).length;
  console.log(`Exact screens: ${percent(exact, screens.length * RUNS)}`);
  for (const [name, probes] of [['Open', open], ['Sentences', sentences]] as const) {
    const passed = runs.filter((r, i) => { const c = jobs[i]; return 'passes' in c && probes.includes(c) && good(r, c); });
    console.log(`${name}: ${percent(passed.length, probes.length * RUNS)}`);
  }
  console.log(`Right all ${RUNS} times: ${percent(cases.filter((c, i) => of(i).every((r) => good(r, c))).length, cases.length)}`);
  console.log(`No usable reply, so the offline reader answered: ${runs.filter((r) => r.own).length}`);
  console.log(`Time: 50th percentile ${at(0.5)}, 95th percentile ${at(0.95)}`);
  console.log(`reasoning_tokens: ${thoughts.length ? `${thoughts.reduce((a, b) => a + b, 0)} in ${thoughts.length} replies` : 'not reported'}`);
}

const refuse = (message: string) => {
  console.error(message);
  process.exit(2);
};
const key = values.live && !base ? process.env.SARVAM_API_KEY?.trim() ?? '' : '';
if (values.live && !key && !base) refuse('--live needs SARVAM_API_KEY or a local SARVAM_URL. Nothing was sent.');
if (values.places) {
  if (values.model || values.thinking) refuse('--places uses the same settings as the app.');
  await evaluatePlaces(values.live ? new LiveProvider(new Sarvam(key, { base })) : undefined);
} else if (!values.live) offline();
else {
  if (values.model && !['sarvam-105b', 'sarvam-105b-conversations'].includes(values.model)) refuse('--model must be sarvam-105b or sarvam-105b-conversations.');
  if (values.thinking && !['none', 'low'].includes(values.thinking)) refuse('--thinking must be none or low.');
  await live(key);
}
