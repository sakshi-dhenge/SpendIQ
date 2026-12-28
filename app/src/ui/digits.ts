import { rupees } from '../core/format.ts';

/** What was typed into an amount, as a number, and back with its commas. An empty field is 0. */
export const digits = (s: string) => Number(s.replace(/\D/g, '').slice(0, 8));
export const grouped = (n: number) => (n ? rupees(n).slice(1) : '');
