import { z } from 'zod';
import { brands, KINDS, MAX_ROWS, RULES, SHAPES, WHEN, type Claim } from '../../app/src/brain/found/types.ts';
import { ApiError } from './errors.ts';
import type { Sarvam } from './sarvam.ts';

const number = z.int().min(0).max(99_999_999);
const stats = z.tuple([z.int().min(0).max(10000), number, number]);
const when = z.enum(['all', ...WHEN]);
const table = z.tuple([z.string().max(60), z.enum(KINDS), when, stats, stats, stats])
  .refine(([subject, kind]) => subject === kind || brands.get(subject) === kind);
const shapes = z.array(z.enum(SHAPES)).max(SHAPES.length);
const request = z.strictObject({
  through: z.int().min(1).max(31), tables: z.array(table).min(1).max(MAX_ROWS),
  said: z.array(z.enum(RULES)).max(RULES.length), useful: shapes, ignored: shapes, resting: shapes,
});
export type NoticeRequest = z.infer<typeof request>;
export function readNotice(value: unknown) {
  const checked = request.safeParse(value);
  if (!checked.success) throw new ApiError(422, 'Send only the daily spending tables.', { retryable: false });
  return checked.data;
}

const prompt = `You select patterns in one person's payments. No prose, numbers or advice. The phone proves each proposal. Choose up to three different claims. If none look true, return an empty list.
Read every row from left to right: NOW | LAST MONTH | TWO MONTHS AGO. Each cell is count/total rupees/average rupees. All cover the same dates. Use the exact subject before the brackets. The bracketed kind includes its shops.
Look at whole subjects first. Prefer a shift between related places. Use when=all except for cluster. Leave other empty except for shift.
shift: one subject up against BOTH earlier months and a related other down against BOTH. Especially more frequent deliveries alongside smaller payments at a shop. Pair two different shops or a kind and a shop outside it within groceries, food, travel or shopping.
win: the oldest total is highest, last month fell substantially and now is just as low or lower.
more_for_less: now has more payments but a smaller total than both previous months.
creep: average payment rose against both earlier months, five or more payments now.
Also propose the strongest cluster if present. A cluster requires FIVE payments or more NOW on the whole subject, and a single day part or weekends holding most rupees in all three months. Look especially at cabs, food deliveries and grocery apps. Weekdays alone are rarely news.
Avoid what rules already said and shapes on rest. Prefer useful over ignored. Look for substantial changes (20% and 300 rupees), robust to one payment.`;

function describe(data: NoticeRequest) {
  const { tables, through, ...feedback } = data;
  const rows = tables.map(([s, k, w, ...months]) => `${s} [${k}] ${w}: ${months.map(m => m.join('/')).join(' | ')}`);
  return [`Through day ${through}. ${JSON.stringify(feedback)}`, 'subject [kind] when: NOW | LAST | EARLIER', ...rows].join('\n');
}

export async function notice(client: Pick<Sarvam, 'chat'>, data: NoticeRequest): Promise<Claim[]> {
  const subjects = [...new Set(data.tables.filter(r => r[2] === 'all').map(r => r[0]))];
  if (!subjects.length) return [];
  const claim = z.strictObject({ shape: z.enum(SHAPES), subject: z.enum(subjects), other: z.enum(['', ...subjects]), when });
  const reply = z.strictObject({ claims: z.array(claim).max(3) });
  const schema = z.toJSONSchema(reply, { target: 'draft-7' });
  const deadline = Date.now() + 60_000;
  for (let attempt = 0; attempt < 2; attempt++) {
    const { content } = await client.chat({
      model: 'sarvam-105b', reasoning_effort: null, temperature: 0, max_tokens: 320,
      messages: [{ role: 'system', content: prompt }, { role: 'user', content: describe(data) },
        ...(attempt ? [{ role: 'user' as const, content: 'Try again. Use only the supplied labels, all required fields and no extra keys.' }] : [])],
      response_format: { type: 'json_schema', json_schema: { name: 'notice', strict: true, schema } },
    }, deadline, { retry: false, timeoutMs: 35_000 });
    let parsed: unknown;
    try { parsed = JSON.parse(content ?? ''); } catch { continue; }
    const result = reply.safeParse(parsed);
    if (result.success) return result.data.claims;
  }
  return [];
}
