import { z } from 'zod';
import type { Kind } from '../../app/src/core/merchants.ts';
import { merchantName, type PlaceMatch } from '../../app/src/services/types.ts';
import { ApiError } from './errors.ts';

export const kinds = [
  'food_app', 'eating_out', 'quick', 'grocery', 'online', 'store', 'cab', 'travel',
  'fuel', 'health', 'fun', 'subscription', 'bills', 'local',
] as const satisfies Exclude<Kind, 'person' | 'cash' | 'invest' | 'loan' | 'insurance'>[];

const row = z.strictObject({ said: z.string(), name: z.string().trim().max(40), kind: z.enum(kinds) });
const envelope = z.strictObject({ places: z.array(z.unknown()).max(40) });

const letters = (s: string) => s.normalize('NFD').toLowerCase().replace(/[^\p{L}]/gu, '');

/** Allow spacing, merchant prefixes and a cut-off last word, without accepting a different shop. */
function related(said: string, name: string) {
  const raw = letters(said);
  const display = letters(name);
  if (display.length < 3) return raw === display;
  const start = display.slice(0, Math.max(3, Math.ceil(display.length * 0.6)));
  return raw.includes(start);
}

export function readPlaces(names: string[], content: string | undefined | null): PlaceMatch[] {
  const unreadable = () => new ApiError(502, 'Couldn’t read the places. Try again.', { retryable: true });
  let value: unknown;
  try { value = JSON.parse(content ?? ''); } catch { throw unreadable(); }
  const reply = envelope.safeParse(value);
  if (!reply.success) throw unreadable();
  const wanted = new Set(names);
  const places: PlaceMatch[] = [];
  for (const item of reply.data.places) {
    const parsed = row.safeParse(item);
    if (!parsed.success) continue;
    const { said, name } = parsed.data;
    if (!wanted.has(said) || !merchantName(name) || !related(said, name)) continue;
    places.push(parsed.data);
    wanted.delete(said);
  }
  return places;
}
