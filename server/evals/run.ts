/**
 * Does /v1/ask hear the right things? Offline it checks the app's own reader, which is also the fallback.
 *   npm run eval
 *   npm run eval -- --live [--model=sarvam-105b-conversations] [--thinking=low]
 */
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { routesOffline } from '../../app/src/services/route.ts';
import { ASKING, type Asking, LiveProvider } from '../src/live.ts';
import type { Asked, AskRoute } from '../src/provider.ts';
import { modelAsk, offlineAsk } from '../src/screens.ts';
import { screens, type ScreenCase } from './screens.ts';
import { Sarvam } from '../src/sarvam.ts';
import { evaluatePlaces } from './places.ts';
import { type Case, CATEGORIES, GROUPS } from './cases.ts';

const RUNS = 3;
/** Sarvam allows 50 to 60 chat calls a minute, depending on the model. */
const EVERY_MS = 1_250;

const { values } = parseArgs({ options: { live: { type: 'boolean' }, places: { type: 'boolean' }, model: { type: 'string' }, thinking: { type: 'string' } } });
type Question = Case | ScreenCase;
const routes = Object.values(GROUPS).flat();
const cases: Question[] = [...routes, ...screens];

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
const miss = (c: Question, got: string) => console.log(`  MISS  ${c.said}\n        want ${'screen' in c ? JSON.stringify(c.screen) : show(c.want)}\n        got  ${got}`);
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
    const { screen } = offlineAsk(c.said, CATEGORIES, c.last);
    if (isDeepStrictEqual(screen, c.screen)) exact++;
    else miss(c, JSON.stringify(screen));
  }
  console.log(`Offline screens: ${percent(exact, screens.length)} right`);
}

type Usage = { completion_tokens_details?: { reasoning_tokens?: number | null } | null };
type Run = { got: Asked; ms: number; thought?: number; own: boolean };

async function live(key: string) {
  const model = (values.model ?? ASKING.model) as Asking['model'];
  const thinking = values.thinking === 'low' ? 'low' : ASKING.reasoning_effort;
  // The conversations model never thinks, and the docs don't say it takes "none".
  const asking: Asking = model === 'sarvam-105b' ? { model, reasoning_effort: thinking } : { model };

  async function once(c: Question): Promise<Run> {
    const last = 'screen' in c ? c.last : undefined;
    let thought: number | undefined;
    let own = true;
    // The provider hides a failed call behind the offline reader, so look at the reply itself.
    const watched: typeof fetch = async (input, init) => {
      const response = await fetch(input, init);
      const body = (await response.clone().json().catch(() => undefined)) as { usage?: Usage; choices?: { message?: { tool_calls?: Parameters<typeof modelAsk>[0] } }[] } | undefined;
      thought = body?.usage?.completion_tokens_details?.reasoning_tokens ?? undefined;
      own = !(response.ok && modelAsk(body?.choices?.[0]?.message?.tool_calls ?? [], c.said, CATEGORIES, last));
      return response;
    };
    const started = performance.now();
    const got = await new LiveProvider(new Sarvam(key, { fetch: watched }), asking).route(c.said, 'en-IN', CATEGORIES, last);
    return { got, ms: performance.now() - started, thought, own };
  }

  const jobs = Array.from({ length: RUNS }, () => cases).flat();
  console.log(`${model}, thinking ${asking.reasoning_effort ?? 'off'}: ${cases.length} sentences, ${RUNS} times each, about ${Math.ceil((jobs.length * EVERY_MS) / 60_000)} minutes\n`);
  const runs = await Promise.all(jobs.map(async (c, i) => {
    await new Promise((r) => setTimeout(r, i * EVERY_MS));
    return once(c);
  }));

  // Only what Sarvam itself got right counts, not what the offline reader rescued.
  const good = (r: Run, c: Question) => !r.own && ('screen' in c ? isDeepStrictEqual(r.got.screen, c.screen) : right([r.got.route, ...r.got.more], c));
  const of = (i: number) => runs.filter((_, j) => j % cases.length === i);
  cases.forEach((c, i) => {
    const wrong = of(i).filter((r) => !good(r, c));
    if (wrong.length) miss(c, `${wrong[0].own ? 'no usable reply' : 'screen' in c ? JSON.stringify(wrong[0].got.screen) : show([wrong[0].got.route, ...wrong[0].got.more])}  (wrong ${wrong.length} of ${RUNS})`);
  });
  const times = runs.map((r) => r.ms).sort((a, b) => a - b);
  const at = (p: number) => `${Math.round(times[Math.ceil(times.length * p) - 1])} ms`;
  const thoughts = runs.flatMap((r) => r.thought ?? []);
  console.log(`\nRight: ${percent(runs.filter((r, i) => good(r, jobs[i])).length, runs.length)}`);
  const exact = runs.filter((r, i) => 'screen' in jobs[i] && good(r, jobs[i])).length;
  console.log(`Exact screens: ${percent(exact, screens.length * RUNS)}`);
  console.log(`Right all ${RUNS} times: ${percent(cases.filter((c, i) => of(i).every((r) => good(r, c))).length, cases.length)}`);
  console.log(`No usable reply, so the offline reader answered: ${runs.filter((r) => r.own).length}`);
  console.log(`Time: 50th percentile ${at(0.5)}, 95th percentile ${at(0.95)}`);
  console.log(`reasoning_tokens: ${thoughts.length ? `${thoughts.reduce((a, b) => a + b, 0)} in ${thoughts.length} replies` : 'not reported'}`);
}

const refuse = (message: string) => {
  console.error(message);
  process.exit(2);
};
if (values.places) {
  if (values.model || values.thinking) refuse('--places uses the same settings as the app.');
  if (values.live && !process.env.SARVAM_API_KEY?.trim()) refuse('--live needs SARVAM_API_KEY. Nothing was sent.');
  await evaluatePlaces(values.live ? new LiveProvider(new Sarvam(process.env.SARVAM_API_KEY!.trim())) : undefined);
} else if (!values.live) offline();
else {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) refuse('--live needs SARVAM_API_KEY in server/.env or the environment. Nothing was sent.');
  if (values.model && !['sarvam-105b', 'sarvam-105b-conversations'].includes(values.model)) refuse('--model must be sarvam-105b or sarvam-105b-conversations.');
  if (values.thinking && !['none', 'low'].includes(values.thinking)) refuse('--thinking must be none or low.');
  await live(key!);
}
