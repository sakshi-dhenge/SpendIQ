import { spendFromMessage } from '../src/core/bankMessages.ts';
import { placeFor } from '../src/core/merchants.ts';
import { rupees } from '../src/core/format.ts';
import { labelled, type Is, type Labelled } from './finance.ts';

const KINDS = ['invest', 'loan', 'insurance', 'bills'] as const;
type Kind = (typeof KINDS)[number];
const isKind = (x: string): x is Kind => (KINDS as readonly string[]).includes(x);

/** What the app makes of one message: a kind that stands apart, some other payment, or no payment. */
function made({ message }: Labelled): { as: Kind | 'other' | 'nothing'; says: string } {
  const row = spendFromMessage(message);
  if (!row) return { as: 'nothing', says: 'no payment' };
  // A plain string, so this also runs while the app doesn't know the three new kinds yet.
  const kind: string = placeFor(row)?.kind ?? 'unsorted';
  return { as: isKind(kind) ? kind : 'other', says: `${placeFor(row)?.name ?? row.merchant}, ${kind}, ${rupees(row.amount)}` };
}
const WANTED: Record<Is, string> = { invest: 'invest', loan: 'loan', insurance: 'insurance', bills: 'bills', out: 'nothing', none: 'nothing', shop: 'other' };

export type Blind = { all: number; right: number; caught: number; wrong: number; kinds: { kind: string; of: number; caught: number; wrongly: number }[]; rest: { what: string; of: number; right: number; wrong: number }[]; misses: string[] };

/** `caught` and `wrong` are in percent. */
export function blind(): Blind {
  const got = labelled.map((x) => ({ x, ...made(x) }));
  const members = got.filter(({ x }) => isKind(x.is));
  const others = got.filter(({ x }) => !isKind(x.is));
  const right = (g: (typeof got)[number]) => g.as === WANTED[g.x.is];
  // For something bought, only a wrong kind counts. Where nothing was paid, any payment is made up.
  const wrong = (g: (typeof got)[number]) => (g.x.is === 'shop' ? isKind(g.as) : g.as !== 'nothing');
  const rest: [Is, string][] = [['shop', 'Look-alikes'], ['none', 'No money moved'], ['out', 'Card bills, own accounts, wallets']];
  return {
    all: got.length, right: got.filter(right).length,
    caught: (members.filter(right).length / members.length) * 100, wrong: (others.filter(wrong).length / others.length) * 100,
    kinds: KINDS.map((kind) => ({ kind, of: got.filter((g) => g.x.is === kind).length, caught: got.filter((g) => g.x.is === kind && right(g)).length, wrongly: got.filter((g) => g.x.is !== kind && g.as === kind).length })),
    rest: rest.map(([is, what]) => { const of = others.filter((g) => g.x.is === is); return { what, of: of.length, right: of.filter(right).length, wrong: of.filter(wrong).length }; }),
    misses: got.filter((g) => !right(g)).map((g) => `| ${g.x.is} | ${g.x.name} | ${g.says} | ${g.x.message.text.replaceAll('\n', ' ⏎ ').replaceAll('|', '\\|')} |`),
  };
}
