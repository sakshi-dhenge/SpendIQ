import { argsProblem, tools } from '../../app/src/ai/agent/tools.ts';
import type { Call, Final, Reply, Request } from '../../app/src/ai/agent/types.ts';
import { typedIn } from '../../app/src/core/replyLang.ts';
import { digits } from '../../app/src/core/when.ts';
import { numberWord } from '../../app/src/services/parse.ts';
import type { Settings } from './settings.ts';
import { ApiError } from './errors.ts';
import { agent, briefLines } from './prompts.ts';
import type { Message, Sarvam } from './sarvam.ts';

const MAX_CALLS = 4;
const MOST_LINES = 10;
const prompt = agent();
const clip = (s: string) => s.length <= 3000 ? s : s.slice(0, 2999) + '…';

function languageOf(lang: Request['lang'], heard: string, before = '') {
  if (lang === 'hi-IN') return 'Hindi, in Devanagari';
  if (lang === 'mr-IN') return 'Marathi, in Devanagari';
  const typed = typedIn(heard, before);
  return typed ? (typed === 'mr-IN' ? 'Marathi' : 'Hindi') + ' typed in English letters, as they do' : 'English, with no Hindi word in it';
}

function history({ brief, before, lang, heard, steps }: Request): Message[] {
  const content = [
    briefLines(brief),
    ...(before ?? []).map(turn => 'before ' + JSON.stringify(turn)),
    'now ' + JSON.stringify(heard),
    'Answer in ' + languageOf(lang, heard, before?.at(-1)?.heard) + '.',
  ].join('\n');
  const messages: Message[] = [{ role: 'system', content: prompt }, { role: 'user', content }];
  for (const { calls, results } of steps) {
    if (!calls.length) {
      messages.push({ role: 'user', content: 'Correction from phone: ' + JSON.stringify(clip(results[0].text)) });
      continue;
    }
    messages.push({ role: 'assistant', content: null, tool_calls: calls.map(({ id, name, args }) =>
      ({ id, type: 'function', function: { name, arguments: JSON.stringify(args) } })) });
    for (const { id, text } of results) {
      const args = calls.find(c => c.id === id)?.args as { as?: string };
      const lines = text.split('\n');
      const summary = args.as === 'rows' || lines.length <= MOST_LINES ? text : lines.slice(0, MOST_LINES).join('\n') + '…';
      messages.push({ role: 'tool', tool_call_id: id, content: id + ' ' + clip(summary) });
    }
  }
  return messages;
}

/** An answer usually takes three seconds. One that hangs is asked for a second time, and whichever comes first is used. */
const HANGS_MS = 5500;
export function sooner<T>(ask: () => Promise<T>, ms = HANGS_MS): Promise<T> {
  return new Promise((done, fail) => {
    let open = 0;
    const one = () => { open++; ask().then((x) => { clearTimeout(again); done(x); }, (e: unknown) => { if (!--open) { clearTimeout(again); fail(e); } }); };
    const again = setTimeout(one, ms);
    one();
  });
}

type Choice = { name: string; arguments: string };

function namedRate(heard: string, rate: number) {
  const words = digits(heard.toLowerCase());
  return [...words.matchAll(/(\d+(?:\.\d+)?|[\p{L}\p{M}]+)\s*(?:%|per\s*cent|प्रतिशत|टक्के|फीसदी)/gu)]
    .some(([, n]) => Number(n) === rate || numberWord(n) === rate);
}

/** A picture that isn't there or a suggestion too many is dropped. Asking again for that would cost them three seconds. */
function eased(args: unknown, current: Set<string>): unknown {
  if (!args || typeof args !== 'object') return args;
  const { show, next, pick, told, ...rest } = args as Partial<Final>;
  const shown = Array.isArray(show) ? [...new Set(show)].filter(id => current.has(id)).slice(0, 3) : [];
  const asks = Array.isArray(next) ? next.filter(x => typeof x === 'string' && x.trim() && x.length <= 120).slice(0, 3) : [];
  return { ...rest, show: shown, ...(asks.length && { next: asks }), ...(pick?.rows?.length && { pick }), ...(Array.isArray(told) && told.length && { told }) };
}

function check(choice: Choice, request: Request, current: Set<string>, earlier: Set<string>) {
  const { name } = choice;
  if (request.last && name !== 'answer') return { error: 'This is the last round. Call answer alone.' };
  let args: unknown;
  try { args = readArgs(choice.arguments); } catch { return { error: 'Arguments must be a JSON object.' }; }
  if (name === 'answer') args = eased(args, current);
  const error = argsProblem(name, args);
  if (error) return { error };
  if (name === 'answer') {
    const answer = args as Final;
    if (answer.pick && !current.has(answer.pick.id)) return { error: answer.pick.id + ' is not a result of this turn. Pick from a current one or leave pick out.' };
    return { answer };
  }
  if (name === 'work_out') {
    const calculation = args as { what: string; rate: number; sum?: string };
    if (calculation.what === 'sip' && ![request.heard, ...request.before?.map(t => t.heard) ?? []].some(s => namedRate(s, calculation.rate))) {
      return { error: 'Ask for a SIP rate or use monthly_saving without a rate to show contributions only.' };
    }
    for (const [, id] of calculation.sum?.matchAll(/\{(c\d+)\}/g) ?? []) {
      if (!current.has(id) && !earlier.has(id)) return { error: id + ' has no result yet. Get the amount first.' };
    }
  }
  return { call: { name: name as Call['name'], args } };
}

/** A model that writes paragraphs often puts the line break itself into the JSON, where only "\n" may stand. */
const readArgs = (raw: string): unknown => JSON.parse(raw.replace(/"(?:[^"\\]|\\[^])*"/g, s => s.replace(/\r?\n/g, '\\n').replace(/[\u0000-\u001f]/g, ' ')));

function replayArgs(raw: string) {
  if (raw.length > 3000) return '{}';
  try {
    const value = JSON.stringify(readArgs(raw));
    return /@|\p{Nd}{6}/u.test(value) ? '{}' : value;
  } catch {
    return '{}';
  }
}

export async function nextRound(sarvam: Sarvam, request: Request, model: Settings['agentModel']): Promise<Reply> {
  const messages = history(request);
  const current = new Set(request.steps.flatMap(s => s.calls.map(c => c.id)));
  const earlier = new Set(request.before?.flatMap(t => t.saw?.map(r => r.id) ?? []));
  let number = Math.max(0, ...[...current, ...earlier].map(id => Number(id.slice(1))));
  const calls: Call[] = [];
  const accepted = new Set<string>();
  const deadline = Date.now() + 16_000;
  for (let attempt = 0; attempt < 2; attempt++) {
    const { tool_calls } = await sooner(() => sarvam.chat({
      model, reasoning_effort: null, tools, messages,
      tool_choice: request.last ? { type: 'function', function: { name: 'answer' } } : 'required',
      parallel_tool_calls: true, temperature: 0, max_tokens: 1400,
    }, deadline, { retry: false, timeoutMs: 16_000 })).catch((error: unknown) => {
      if (calls.length && error instanceof ApiError) return { tool_calls: [] };
      throw error;
    });
    const choices = (tool_calls ?? []).slice(0, MAX_CALLS - calls.length).map(c => c.function);
    const errors: { choice: Choice; error: string }[] = [];
    for (const choice of choices) {
      const result = check(choice, request, current, earlier);
      if (result.error) errors.push({ choice, error: result.error });
      if (result.answer) {
        if (!calls.length && (choices.length === 1 || request.last)) return { answer: result.answer };
        errors.push({ choice, error: 'Call answer alone, after tool results arrive.' });
      }
      if (result.call) {
        const key = JSON.stringify(result.call);
        if (!accepted.has(key)) calls.push({ id: 'c' + ++number, ...result.call });
        accepted.add(key);
      }
    }
    // Which rule it broke, never what was said.
    for (const { choice, error } of errors) console.warn(choice.name, error.slice(0, 80));
    if (attempt || (!errors.length && calls.length)) break;
    if (!errors.length) {
      messages.push({ role: 'user', content: 'No tool call received. Call a tool or finish with answer.' });
      continue;
    }
    // Replay only rejected calls. Accepted actions have not run yet and must not be requested twice.
    const failed = errors.map(({ choice }, i) => ({
      id: 'repair' + i, type: 'function' as const, function: {
        name: /^[a-z_]{1,40}$/.test(choice.name) ? choice.name : 'invalid',
        arguments: replayArgs(choice.arguments),
      },
    }));
    messages.push({ role: 'assistant', content: null, tool_calls: failed });
    errors.forEach(({ error }, i) => messages.push({ role: 'tool', tool_call_id: failed[i].id, content: 'Correct this call only. ' + error }));
  }
  if (calls.length) return { calls };
  throw new ApiError(502, 'I couldn’t check that answer. Try again.', { retryable: true });
}
