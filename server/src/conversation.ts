import { z } from 'zod';
import { MOST, type Closer, type Picked, type Question, type Reply } from '../../app/src/ai/wire.ts';
import type { Tell } from '../../app/src/core/about.ts';
import { BILL_KINDS } from '../../app/src/core/aboutAnswer.ts';
import { mayBeSaid, SLOT } from '../../app/src/ai/words.ts';
import { slotsIn } from '../../app/src/core/sum.ts';
import { saidPrices } from '../../app/src/services/parse.ts';
import { readScreen } from '../../app/src/services/screenRead.ts';
import { hasLastMonth } from './prompts.ts';
import { includesWords, readPlan } from './screens.ts';

const day = z.int().min(1).max(31);
const amount = z.int().positive();
const name = z.string().trim().min(1).max(60);
const fact = z.discriminatedUnion('key', [
  z.strictObject({ key: z.literal('goal'), value: z.strictObject({ name, amount: amount.optional(), by: z.iso.date().optional() }) }),
  z.strictObject({ key: z.literal('payday'), value: z.union([day, z.literal('last')]) }),
  z.strictObject({ key: z.literal('pay'), value: amount }),
  z.strictObject({ key: z.literal('bill'), subject: z.enum(BILL_KINDS), value: z.strictObject({ amount, day: day.optional() }) }),
  z.strictObject({ key: z.literal('splits'), subject: name, value: z.int().min(1).max(100) }),
  z.strictObject({ key: z.literal('worth'), subject: name, value: z.enum(['yes', 'no']) }),
]);

function facts(raw: unknown, { heard, brief }: Question): Tell[] {
  if (!Array.isArray(raw) || raw.length > MOST.knows) return [];
  const amounts = saidPrices(heard);
  const told: Tell[] = [];
  for (const item of raw) {
    const f = fact.safeParse(item).data;
    if (!f) continue;
    if (f.key === 'worth' && !includesWords(heard, f.subject)) continue;
    if (f.key === 'splits' && (!brief.budgets.some(b => b.id === f.subject) || !amounts.includes(f.value))) continue;
    if (f.key === 'goal' && !includesWords(heard, f.value.name)) continue;
    const price = f.key === 'pay' ? f.value : f.key === 'bill' || f.key === 'goal' ? f.value.amount : undefined;
    if (price && !amounts.includes(price)) continue;
    told.push(f);
  }
  return told;
}

function sentence(value: unknown, allowed: Set<string>, beside: 'picture' | 'nothing'): string | undefined {
  if (typeof value !== 'string') return;
  const say = value.trim();
  if (!mayBeSaid(say, beside)) return;
  for (const [, key] of say.matchAll(SLOT)) if (!allowed.has(key)) return;
  return say;
}

const answer = z.strictObject({ looks: z.unknown().optional(), closer: z.unknown().optional(), told: z.unknown().optional(), say: z.unknown().optional() });

export function readReply(raw: unknown, q: Question): Reply | undefined {
  const data = answer.safeParse(raw).data;
  if (!data || (data.looks !== undefined && data.closer !== undefined)) return;
  const told = facts(data.told, q);
  const reply: Reply = { by: 'sarvam', ...(told.length && { told }) };
  if (data.closer !== undefined) {
    const look = readPlan([{ as: 'total', of: data.closer }], q)?.looks[0];
    if (look?.as !== 'total') return;
    return { ...reply, closer: look.of };
  }
  if (data.looks !== undefined) {
    const screen = readPlan(data.looks, q);
    if (!screen) return;
    reply.screen = screen;
  }
  const first = reply.screen?.looks[0];
  const slots = new Set<string>();
  if (first?.as === 'sum') {
    slots.add('answer');
    if (first.of) for (const s of slotsIn(first.sum)) if (s === 'total' || s === 'count') slots.add(s);
  } else if (first && 'of' in first) {
    slots.add('total');
    if (first.as === 'versus') { slots.add('before'); slots.add('diff'); }
    else slots.add('count');
    if (first.as === 'split' || first.as === 'list') { slots.add('top'); slots.add('top.amount'); }
  }
  const whole = hasLastMonth(q.brief);
  const goal = q.brief.goal;
  if (goal?.name) slots.add('goal');
  if (goal && goal.target > goal.saved) slots.add('goal.left');
  for (const b of q.brief.budgets) {
    if (b.left > 0) slots.add(b.ref + '.left');
    if (b.spent > 0) slots.add(b.ref + '.spent');
  }
  for (const p of q.brief.places) {
    slots.add(p.ref);
    if (p.times >= 2) slots.add(p.ref + '.times');
    if (p.now > 0) slots.add(p.ref + '.now');
    if (whole && p.last > 0) slots.add(p.ref + '.last');
  }
  const say = sentence(data.say, slots, first ? 'picture' : 'nothing');
  if (say) reply.say = say;
  return reply.screen || say || told.length ? reply : undefined;
}

const picked = z.strictObject({
  rows: z.array(z.int()).max(MOST.rows), title: z.string().trim().min(1).max(MOST.title).regex(/^[^\p{N}{}@₹\r\n]+$/u), say: z.unknown().optional(),
});

export function readPicked(raw: unknown, request: Closer): Picked | undefined {
  const data = picked.safeParse(raw).data;
  if (!data) return;
  const { rows, title } = data;
  if (saidPrices(title).length) return;
  const available = new Set(request.rows.map(r => r.n));
  if (!rows.every(n => available.delete(n))) return;
  const say = rows.length && sentence(data.say, new Set(['total', 'count', 'top', 'top.amount']), 'picture');
  return { rows, title, ...(say && { say }) };
}

export function offlineReply({ heard, last, brief }: Question): Reply {
  // The purchase reader needs a default category, which a new phone may not have yet.
  if (!brief.budgets.length) return { by: 'phone' };
  const { screen } = readScreen(heard, last, { categories: brief.budgets }, new Date(brief.today + 'T12:00:00'));
  return { screen, by: 'phone' };
}
