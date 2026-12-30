import { argsProblem, mended, tools } from '../../app/src/ai/agent/tools.ts';
import { isKnown, madeFrom, saidIn } from '../../app/src/ai/agent/numbers.ts';
import type { Call, Final, Reply, Request } from '../../app/src/ai/agent/types.ts';
import { inEnglishLetters, inLanguage } from '../../app/src/ai/inLanguage.ts';
import { langOf } from '../../app/src/core/langs.ts';
import { needsAsking, typedIn } from '../../app/src/core/replyLang.ts';
import { digits } from '../../app/src/core/when.ts';
import { numberWord } from '../../app/src/services/parse.ts';
import type { Settings } from './settings.ts';
import { ApiError } from './errors.ts';
import { ADVISER, closing, opening } from './adviser.ts';
import { agent, briefLines } from './prompts.ts';
import type { Message, Sarvam } from './sarvam.ts';

const MAX_CALLS = 4;
/** The last one may only answer, so a call that can't be made ends in a question to them and never in an error. */
const TRIES = 3;
const MOST_LINES = 10;
const prompt = agent();
/**
 * This model can't think before it writes. So its answer begins with the question as it understood it: whole, with what they
 * suppose and what kind it is, and the words after it answer that. It stays on the server, and the phone's schema never sees it.
 */
const forModel = tools.map(t => {
  if (t.function.name !== 'answer') return t;
  const shape = t.function.parameters as { properties: object; required: string[] };
  return { ...t, function: { ...t.function,
    // An amount in an example comes back in answers as if it were theirs, so the example has none.
    description: t.function.description.replace('{"say":', '{"asked":"Fact: what food has taken so far this month, against last month.","say":')
      .replace(/₹[\d,]+/g, '₹<amount>'),
    parameters: { ...shape, required: ['asked', ...shape.required],
      properties: { asked: { type: 'string', maxLength: 300, description: 'Before say: the whole question in one line, with what they suppose, what earlier turns set, its kind, and what is new against your last answer' }, ...shape.properties } } } };
});
/** The way before had `look` and `status` for what `find`, `read`, `ahead` and `month` do. */
const LOOKING = ['find', 'read', 'ahead', 'month', 'calc'];
const TOOLS_BEFORE = forModel.filter((t) => !LOOKING.includes(t.function.name));
const ANSWER = { type: 'function' as const, function: { name: 'answer', description: 'The answer, once the results have all it needs. Never beside another call.', parameters: { type: 'object', additionalProperties: false, required: ['asked', 'lines', 'so', 'say', 'show', 'next'], properties: {
  asked: { type: 'string', maxLength: 160, description: 'Seen by nobody: what exactly they want to know, in a few English words' },
  lines: { type: 'array', minItems: 0, maxItems: 4, items: { type: 'string', maxLength: 300 }, description: 'Seen by nobody: the sentences of the results that answer it, copied word for word, the one that answers first' },
  so: { type: 'string', maxLength: 300, description: 'Seen by nobody: the answer these lines give to exactly that, in one plain English sentence, and what of it they leave open' },
  say: { type: 'string', maxLength: 1200, description: 'The whole answer in their language, the first sentence answering alone' },
  show: { type: 'array', maxItems: 1, items: { type: 'string' }, description: 'The id of the result to draw under it, or []' },
  next: { type: 'array', maxItems: 2, items: { type: 'string', maxLength: 120 }, description: 'What they may ask next, in their words and language' },
} } } };
const TOOLS_NOW = [...tools.filter((t) => !['look', 'status', 'work_out', 'answer'].includes(t.function.name)), ANSWER];
const clip = (s: string) => s.length <= 3000 ? s : s.slice(0, 2999) + '…';

function languageOf(lang: Request['lang'], typed?: Request['lang']) {
  return lang === 'en-IN' && typed && typed !== 'en-IN' ? inEnglishLetters(typed) : inLanguage(lang);
}

/**
 * Which language a question in English letters is typed in. Our own lists know Hindi and Marathi. For any other, Sarvam's Language ID
 * is asked once for a question, and the phone sends its answer back in later rounds. Without a quick reply it counts as English.
 */
async function typedLanguage(sarvam: Sarvam, { lang, heard, before, brief, typed }: Request): Promise<Request['lang'] | undefined> {
  if (lang !== 'en-IN') return undefined;
  const known = typedIn(heard, before?.at(-1)?.heard) ?? typed;
  if (known || !needsAsking(heard, brief.places.map(p => p.who))) return known;
  try {
    const { language_code, script_code } = await sarvam.identify(heard);
    return (script_code === 'Latn' && language_code && langOf(language_code)) || 'en-IN';
  } catch (error) {
    if (error instanceof ApiError) return 'en-IN';
    throw error;
  }
}

function history(request: Request, typed?: Request['lang']): Message[] {
  const { brief, before, lang, heard, full, steps } = request;
  const content = brief.map ? opening(request) : [
    briefLines(brief),
    ...(before ?? []).map(turn => 'before ' + JSON.stringify(turn)),
    'now ' + JSON.stringify(heard),
    ...(full ? ['which means ' + JSON.stringify(full)] : []),
    'Answer in ' + languageOf(lang, typed) + '.',
  ].join('\n');
  const messages: Message[] = [{ role: 'system', content: brief.map ? ADVISER : prompt }, { role: 'user', content }];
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
      const summary = brief.map || args.as === 'rows' || lines.length <= MOST_LINES ? text : lines.slice(0, MOST_LINES).join('\n') + '…';
      messages.push({ role: 'tool', tool_call_id: id, content: id + ' ' + clip(summary) });
    }
  }
  if (brief.map) messages.push({ role: 'user', content: closing(request, languageOf(lang, typed)) });
  return messages;
}

type Choice = { name: string; arguments: string };
const sameCall = ({ name, args }: Pick<Call, 'name' | 'args'>) => name + JSON.stringify(Object.entries(args as object).sort(([a], [b]) => a < b ? -1 : 1));

function namedRate(heard: string, rate: number) {
  const words = digits(heard.toLowerCase());
  return [...words.matchAll(/(\d+(?:\.\d+)?|[\p{L}\p{M}]+)\s*(?:%|per\s*cent|प्रतिशत|टक्के|फीसदी)/gu)]
    .some(([, n]) => Number(n) === rate || numberWord(n) === rate);
}

/** A picture that isn't there or a suggestion too many is dropped. Asking again for that would cost them three seconds. */
function eased(args: unknown, current: Set<string>): unknown {
  if (!args || typeof args !== 'object') return args;
  const { show, next, pick, told, asked, lines, so, ...rest } = args as Partial<Final> & { asked?: unknown; lines?: unknown; so?: unknown };
  const shown = Array.isArray(show) ? [...new Set(show)].filter(id => current.has(id)).slice(0, 3) : [];
  const asks = Array.isArray(next) ? next.filter(x => typeof x === 'string' && x.trim() && x.length <= 120).slice(0, 3) : [];
  return { ...rest, show: shown, ...(asks.length && { next: asks }), ...(pick?.rows?.length && { pick }), ...(Array.isArray(told) && told.length && { told }) };
}

/**
 * Rupee amounts in his words that stand nowhere: not in a result, the month he read, an earlier turn or their own words. He worked
 * them out himself, or took them from an example. The phone refuses such an answer too, but by then no tool may be called any more.
 * Here one still can, so he is told which. Only amounts with ₹ count, which is less than the phone checks, so nothing it would
 * let through is held up here.
 */
function ownAmounts(say: string, request: Request): string[] {
  const known = new Set(saidIn(JSON.stringify(request)).map(x => x.value));
  // What can be worked out from the amounts beside it is right when they are, and the phone checks it again.
  // With a calculator at hand he is sent to it once, and after that what plainly follows from the amounts beside it stands.
  const made = request.brief.map && !request.again ? () => false : madeFrom(`${say} ${request.heard}`, known);
  return [...new Set(saidIn(say).filter(x => !made(x) && new RegExp('₹\\s?' + x.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(say) && !isKnown(x, known)).map(x => '₹' + x.text))];
}
const notWritten = (tool: string) => ` written nowhere: not in a result, not in the lines, not in their words. Work it out with ${tool} from amounts that are written, or make the look-up that reads it, and answer after that. Or answer at once without `;

function check(choice: Choice, request: Request, current: Set<string>, earlier: Set<string>, mayLook = false) {
  const { name } = choice;
  if (request.last && name !== 'answer') return { error: 'This is the last round. Call answer alone.' };
  let args: unknown;
  try { args = readArgs(choice.arguments); } catch { return { error: 'Arguments must be a JSON object.' }; }
  args = name === 'answer' ? eased(mended(name, args), current) : inTheirIds(mended(name, args), request.brief);
  // What is too long is cut at the end of a sentence on the phone. A right answer was once lost for eight words too many.
  const error = argsProblem(name, name === 'answer' && request.brief.map ? { ...args as Final, say: 'x' } : args);
  if (error) return { error };
  if (name === 'answer') {
    const answer = args as Final;
    if (answer.pick && !current.has(answer.pick.id)) return { error: answer.pick.id + ' is not a result of this turn. Pick from a current one or leave pick out.' };
    const own = mayLook ? ownAmounts(answer.say, request) : [];
    if (own.length) return { reckon: !!request.brief.map, error: own.join(', ') + (own.length > 1 ? ' are' : ' is') + notWritten(request.brief.map ? 'calc' : 'work_out') + (own.length > 1 ? 'them' : 'it') };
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

/** A line's own tag is as good as its id, and every place of the month at once is no choice of places. */
function inTheirIds(args: unknown, { budgets, places }: Request['brief']): unknown {
  if (!args || typeof args !== 'object') return args;
  const a = { ...args } as Record<string, unknown>;
  for (const k of ['budget', 'to_budget', 'than_budget']) a[k] = budgets.find(b => b.ref === a[k])?.id ?? a[k];
  if (Array.isArray(a.names)) {
    const names = a.names.map(n => places.find(p => p.ref === n)?.who ?? n);
    a.names = places.length > 2 && places.every(p => names.includes(p.who)) ? undefined : names;
  }
  return Object.fromEntries(Object.entries(a).filter(([, v]) => v !== undefined));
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

/** Extracts the first complete sentence of `answer`'s `say` field from a partial JSON arguments stream. */
export function extractLead(partial: string): string | undefined {
  const m = /"say"\s*:\s*"/.exec(partial);
  if (!m) return undefined;
  let out = '';
  let i = m.index + m[0].length;
  while (i < partial.length) {
    const ch = partial[i++];
    if (ch === '"') return completeLead(out);
    let next = ch;
    if (ch === '\\') {
      if (i >= partial.length) return undefined;
      const esc = partial[i++];
      if (esc === 'n') next = '\n';
      else if (esc === 'r') next = '\r';
      else if (esc === 't') next = '\t';
      else if (esc === 'u') {
        if (i + 4 > partial.length) return undefined;
        const code = Number.parseInt(partial.slice(i, i + 4), 16);
        if (Number.isNaN(code)) return undefined;
        next = String.fromCharCode(code);
        i += 4;
      } else next = esc;
    }
    if (/\s/.test(next)) {
      const done = completeLead(out);
      if (done) return done;
    }
    out += next;
  }
  return undefined;
}

function completeLead(raw: string): string | undefined {
  const s = raw.trim();
  if (s.length < 8 || !/[.!?।]\**$/.test(s) || /\bRs\.$/i.test(s)) return undefined;
  if (/(?:person|health|payee)_\d+|\{c\d+\}/i.test(s)) return undefined;
  if ((s.match(/\*\*/g)?.length ?? 0) % 2) return undefined;
  return s;
}

export async function nextRound(sarvam: Sarvam, request: Request, model: Settings['agentModel'], onLead?: (text: string) => void): Promise<Reply> {
  const typed = await typedLanguage(sarvam, request);
  /** The phone holds the answer against the language, and sends it back in the next round. */
  const reply = (said: Reply): Reply => typed ? { ...said, typed } : said;
  const messages = history(request, typed);
  const current = new Set(request.steps.flatMap(s => s.calls.map(c => c.id)));
  const earlier = new Set(request.before?.flatMap(t => t.saw?.map(r => r.id) ?? []));
  let number = Math.max(0, ...[...current, ...earlier].map(id => Number(id.slice(1))));
  const calls: Call[] = [];
  const have = new Set(request.steps.flatMap(s => s.calls.map(sameCall)));
  const deadline = Date.now() + sarvam.answerMs;
  let finish = !!request.last;
  // The sum was named when the question was understood. He does it with the calculator before he may answer.
  let reckons = !!request.sum && request.steps.length > 0 && !request.steps.some((s) => s.calls.some((c) => c.name === 'calc'));
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const chatReq = {
      model, reasoning_effort: null, tools: request.brief.map ? TOOLS_NOW : TOOLS_BEFORE, messages,
      tool_choice: finish ? { type: 'function', function: { name: 'answer' } } : reckons ? { type: 'function', function: { name: 'calc' } } : 'required',
      parallel_tool_calls: true, temperature: request.again ? 0.5 : 0, max_tokens: 1400,
    };
    let leadSent = false;
    let answerBuf = '';
    const { tool_calls } = onLead && attempt === 0
      ? await sarvam.chatStream(chatReq, (name, chunk) => {
          if (leadSent || name !== 'answer') return;
          answerBuf += chunk;
          const lead = extractLead(answerBuf);
          // A first sentence with an amount of his own is about to be sent back, so nobody is shown it.
          if (lead) { leadSent = true; if (!ownAmounts(lead, request).length) onLead(lead); }
        }, deadline, { retry: '429', timeoutMs: sarvam.answerMs })
      : await sarvam.chat(chatReq, deadline, { retry: '429', timeoutMs: sarvam.answerMs });
    reckons = false;
    const choices = (tool_calls ?? []).slice(0, MAX_CALLS + 1).map(c => c.function);
    const errors: { choice: Choice; error: string }[] = [];
    let answer: Final | undefined, again = false;
    for (const choice of choices) {
      // Only while a tool may still be called. The last try goes to the phone as it is, which checks every answer anyway.
      const result = check(choice, request, current, earlier, !finish && attempt < TRIES - 1);
      if (result.error) errors.push({ choice, error: result.error });
      // An amount he worked out in his head is worked out once more, with the calculator.
      if (result.reckon) reckons = true;
      answer ??= result.answer;
      if (result.call) {
        const key = sameCall(result.call);
        if (have.has(key)) again = true;
        else if (calls.length < MAX_CALLS) calls.push({ id: 'c' + ++number, ...result.call });
        have.add(key);
      }
    }
    // Which rule it broke, never what was said.
    for (const { choice, error } of errors) console.warn(choice.name, error.slice(0, 80));
    // Looking comes first: an answer written beside a look was written without it, and a call that was wrong can come in the next round.
    if (calls.length) return reply({ calls });
    if (answer) return reply({ answer });
    finish ||= again || attempt === TRIES - 2;
    if (!errors.length) {
      messages.push({ role: 'user', content: again ? 'You have those results already. Call answer now, with what they say.' : 'No tool call received. Call a tool or finish with answer.' });
      continue;
    }
    const failed = errors.map(({ choice }, i) => ({
      id: 'repair' + i, type: 'function' as const, function: {
        name: /^[a-z_]{1,40}$/.test(choice.name) ? choice.name : 'invalid',
        arguments: replayArgs(choice.arguments),
      },
    }));
    messages.push({ role: 'assistant', content: null, tool_calls: failed });
    const then = finish ? ' Now call answer: say what you can, and ask in one short question for what they left out.' : ' If they never said it, call answer and ask them for it in one short question.';
    errors.forEach(({ choice, error }, i) => messages.push({ role: 'tool', tool_call_id: failed[i].id, content: error + '.' + (choice.name === 'answer' ? '' : then) }));
  }
  throw new ApiError(502, 'I couldn’t check that answer. Try again.', { retryable: true });
}
