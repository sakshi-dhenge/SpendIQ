import { z } from 'zod';
import { MOST, type Closer, type Question } from '../../app/src/ai/wire.ts';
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

export function readQuestion(raw: unknown): Question {
  const { last, ...data } = parse(question, raw, 'question');
  const { budgets, places } = data.brief;
  if (!unique(budgets.map(b => b.id))) reject('id');
  if (!unique([...budgets, ...places].map(b => b.ref))) reject('ref');
  const value = last === undefined ? data : { ...data, last: parse(shapes(budgets).screen, last, 'last') };
  checkStrings(value, 'question');
  return value;
}

export function readCloser(raw: unknown): Closer {
  const data = parse(closer, raw, 'closer');
  checkStrings(data, 'closer');
  if (!unique(data.rows.map(row => row.n))) reject('n');
  return data;
}
