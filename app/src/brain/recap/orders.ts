import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { total } from './look.ts';

export function orders(rows: Entry[]): Fact | undefined {
  const apps = rows.filter(e => e.kind === 'food_app');
  const places = rows.filter(e => e.kind === 'eating_out');
  if (apps.length < 2 || places.length < 2) return;
  const delivery = total(apps), out = total(places);
  return { id: 'orders', delivery, out, weight: 30 + Math.min(30, apps.length * 2) + 40 * Math.abs(delivery - out) / (delivery + out) };
}
