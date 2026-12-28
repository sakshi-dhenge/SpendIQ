import { z } from 'zod';
import { MOST, type Closer, type Question } from '../../app/src/ai/wire.ts';
import { TOOLS, type Request, type SearchRequest } from '../../app/src/ai/agent/types.ts';
import { checkArgs } from '../../app/src/ai/agent/tools.ts';
import { ApiError } from './errors.ts';
import { kind, shapes } from './screens.ts';

const text = (max: number) => z.string().min(1).max(max).regex(/\S/);
const id = text(100);
const amount = z.int().nonnegative();
const budgetRef = z.templateLiteral(['b', z.number()]).refine(s => /^b[1-9]\d*$/.test(s));
const placeRef = z.templateLiteral(['p', z.number()]).refine(s => /^p[1-9]\d*$/.test(s));
const budget = z.strictObject({
  ref: budgetRef, id, name: text(80), limit: amount, spent: amount, left: z.int(), last: amount,
});
const place = { who: text(100), kind, budget: id.optional() };
const brief = z.strictObject({
  today: z.iso.date(),
  budgets: z.array(budget).max(MOST.budgets),
  places: z.array(z.strictObject({ ...place, ref: placeRef, now: amount, times: amount, last: amount, lastTimes: amount })).max(MOST.places),
  months: z.array(z.strictObject({ month: z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/), spent: amount })).max(MOST.months),
  goal: z.strictObject({ name: text(100).optional(), target: amount, saved: amount, by: z.iso.date().optional() }).optional(),
  knows: z.array(text(160)).max(MOST.knows),
});
const turn = { heard: text(MOST.heard), lang: z.enum(['en-IN', 'hi-IN', 'mr-IN']) };
const before = z.strictObject({ heard: turn.heard, say: text(MOST.say).optional() });
const question = z.strictObject({ ...turn, brief, before: z.array(before).max(2).optional(), last: z.unknown().optional() });
const row = z.strictObject({ ...place, n: z.int().nonnegative(), new: z.literal(true).optional(), day: z.iso.date(), time: z.iso.time({ precision: -1 }).optional(), amount });
const closer = z.strictObject({ ...turn, rows: z.array(row).max(MOST.rows) });

function reject(field: string): never {
  console.warn(field);
  throw new ApiError(422, 'Check the fields and remove private details.', { retryable: false });
}

// Only walk the parsed, strictly bounded shape. Even an unknown field name could contain private text.
function checkStrings(value: unknown, field: string) {
  if (typeof value === 'string' && /@|\p{Nd}{6}/u.test(value)) reject(field);
  if (Array.isArray(value)) value.forEach(item => checkStrings(item, field));
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) checkStrings(item, key);
  }
}

function parse<T>(shape: z.ZodType<T>, raw: unknown, field: string): T {
  const result = shape.safeParse(raw);
  if (!result.success) {
    const key = result.error.issues[0].path.filter(k => typeof k === 'string').at(-1);
    reject(typeof key === 'string' ? key : field);
  }
  return result.data;
}

const unique = (values: (number | string)[]) => new Set(values).size === values.length;

function checkBrief({ budgets, places }: Question['brief']) {
  if (!unique(budgets.map(b => b.id))) reject('id');
  if (!unique([...budgets, ...places].map(b => b.ref))) reject('ref');
}

export function readQuestion(raw: unknown): Question {
  const { last, ...data } = parse(question, raw, 'question');
  checkBrief(data.brief);
  const value = last === undefined ? data : { ...data, last: parse(shapes(data.brief.budgets).screen, last, 'last') };
  checkStrings(value, 'question');
  return value;
}

export function readCloser(raw: unknown): Closer {
  const data = parse(closer, raw, 'closer');
  checkStrings(data, 'closer');
  if (!unique(data.rows.map(row => row.n))) reject('n');
  return data;
}

const callId = z.string().regex(/^c[1-9]\d{0,4}$/);
const call = z.strictObject({ id: callId, name: z.enum(TOOLS), args: z.unknown() }).refine(c => checkArgs(c.name, c.args));
const result = z.strictObject({ id: callId, text: text(12_000) });
const step = z.strictObject({ calls: z.array(call).max(4), results: z.array(result.extend({ id: z.union([callId, z.literal('answer')]) })).min(1).max(4) });
const past = z.strictObject({ heard: z.string().max(MOST.heard), say: z.string().max(800), saw: z.array(result.extend({ text: text(600) })).max(16).optional() });
const agent = z.strictObject({
  heard: z.string().max(MOST.heard), lang: turn.lang, brief, before: z.array(past).max(4).optional(),
  steps: z.array(step).max(6), last: z.literal(true).optional(), noticed: text(400).optional(),
});

export function readAgent(raw: unknown): Request {
  const data = parse(agent, raw, 'agent');
  checkBrief(data.brief);
  if (data.noticed ? data.heard !== '' : !data.heard.trim()) reject('heard');
  const ids = new Set<string>();
  for (const s of data.steps) {
    if (!s.calls.length) {
      // Only the phone can send back an unsupported number for a final correction.
      if (!data.last || s !== data.steps.at(-1) || s.results.length !== 1 || s.results[0].id !== 'answer') reject('steps');
      continue;
    }
    const pending = new Set(s.calls.map(c => c.id));
    if (pending.size !== s.calls.length) reject('id');
    for (const { id } of s.results) {
      if (ids.has(id) || !pending.delete(id)) reject('id');
      ids.add(id);
    }
    if (pending.size) reject('results');
  }
  checkStrings(data, 'agent');
  return data;
}

const search = z.strictObject({ query: text(120), lang: turn.lang });

export function readSearch(raw: unknown): SearchRequest {
  const data = parse(search, raw, 'search');
  if (!checkArgs('web', { query: data.query })) reject('query');
  return data;
}
