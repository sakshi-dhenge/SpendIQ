import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { total } from './look.ts';

export function baskets(rows: Entry[]): Fact | undefined {
  const express = rows.filter(e => e.kind === 'quick');
  const other = rows.filter(e => e.kind === 'grocery');
  if (express.length < 2 || other.length < 2) return;
  const quick = total(express), grocery = total(other);
  return { id: 'baskets', quick, grocery, weight: 45 + 45 * quick / (quick + grocery) };
}
