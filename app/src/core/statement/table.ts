import type { Word } from './read.ts';

type Column = 'serial' | 'date' | 'note' | 'ref' | 'value' | 'out' | 'in' | 'balance' | 'amount' | 'side' | 'branch' | 'points' | 'foreign';
export type Layout = Partial<Record<Column, number>>;
export const joined = (words: Word[] = []) => words.map(w => w.text).join(' ');

const labels: [Column, RegExp][] = [
  ['serial', /^(?:s|sr|si|sl|sno|serial)(?:no|number)?$/],
  ['branch', /^(?:branch(?:code|id)?|initbr|brcode)$/],
  ['date', /^(?:txn|trans?|transaction|trn|post(?:ing)?|gl)?(?:date|dt)(?:time)?$/],
  ['value', /^value(?:dt|date)?$/],
  ['note', /^(?:(?:transaction|account)?(?:narration|description|particulars|remarks|details)|descriptionoftransaction|descriptionnarration)$/],
  ['ref', /^(?:(?:chq|cheque|ref|reference|instrument|tran)(?:no|number|num|details|id)?)+$/],
  ['points', /^(?:reward|bonus|loyalty)?(?:points?|pts)(?:earned)?$/],
  ['foreign', /^(?:(?:foreigncurrency|fx|forex|original|foreign|usd|eur|gbp)(?:amount|amt)?|amount(?:usd|eur|gbp))$/],
  ['amount', /^(?:inr|transaction|billing)?(?:amount|amt|withdrawaldrdepositcr)(?:inr|rs)?$/],
  ['side', /^(?:drcr|crdr|debitcredit|creditdebit)$/],
  ['out', /^(?:withdrawals?|debits?|dr|paidout|moneyout)(?:dr)?(?:amt|amount)?(?:inr|rs)?$/],
  ['in', /^(?:deposits?|credits?|cr|paidin|moneyin)(?:cr)?(?:amt|amount)?(?:inr|rs)?$/],
  ['balance', /^(?:closing|running|available)?bal(?:ance)?(?:inr|rs|crdr|drcr)?$/],
];

export function linesOf(page: Word[]) {
  const lines: Word[][] = [];
  for (const w of [...page].sort((a, b) => a.y - b.y)) {
    const line = lines.at(-1);
    if (!line || w.y - line[0].y > 3) lines.push([w]);
    else line.push(w);
  }
  return lines.map(line => line.sort((a, b) => a.x - b.x));
}

const key = (words: Word[]) => joined(words).toLowerCase().replace(/[^a-z]/g, '');
function label(words: Word[]) {
  const text = key(words);
  return labels.find(([, re]) => re.test(text))?.[0];
}

export function heading(lines: Word[][], at: number, visible: Map<Word, string>) {
  if (!/\b(?:date|dt|txn|tran|trans|transaction|post|value|narration|particulars|description|remarks|details)\b/i.test(joined(lines[at]))) return;
  const groups: Word[][] = [];
  let end = at;
  for (; end < Math.min(lines.length, at + 3); end++) {
    const line = lines[end];
    if (line.some(w => /[^A-Za-z .,()/₹-]/.test(w.text))) break;
    const runs: Word[][] = [];
    for (const w of line) {
      const last = runs.at(-1)?.at(-1);
      if (last && w.x - last.x - last.w <= 6) runs.at(-1)!.push(w);
      else runs.push([w]);
    }
    if (runs.every(r => !label(r) && !/^(?:transaction|descriptionof|txn|tran|post|money|paid|closing|running|inr|no|of)$/.test(key(r)))) break;
    const aligned = (run: Word[]) => groups.find(g => g[0].y < run[0].y && Math.abs(g[0].x - run[0].x) < 20);
    // A continuation must extend a heading. A payment just below the table title can itself say "Branch Code".
    if (end > at && !runs.some(run => {
      const above = aligned(run);
      return above && (label([...above, ...run]) || key([...above, ...run]) === 'descriptionof');
    })) break;
    for (const run of runs) {
      const above = aligned(run);
      if (above) above.push(...run);
      else groups.push(run);
    }
  }
  const layout: Layout = {};
  const names: Word[] = [];
  for (const group of groups) {
    const col = label(group);
    if (!col) continue;
    layout[col] ??= Math.min(...group.map(w => w.x));
    if (col !== 'points' && col !== 'foreign') names.push(...group);
  }
  if (layout.date === undefined && layout.value !== undefined) {
    layout.date = layout.value;
    delete layout.value;
  }
  if (layout.date === undefined || layout.note === undefined) return;
  if (layout.out !== undefined && layout.in !== undefined) delete layout.amount;
  else if (layout.amount === undefined) return;
  for (const w of names) visible.set(w, w.text.replace(/[()₹]/g, ''));
  return { layout, end: end - 1 };
}

export function cells(line: Word[], layout: Layout) {
  const columns = (Object.entries(layout) as [Column, number][]).sort((a, b) => a[1] - b[1]);
  const result: Partial<Record<Column, Word[]>> = {};
  for (const word of line) {
    // A label can be centred over a wider amount. Leave room on its left, but keep long descriptions in their column.
    const [col] = columns.findLast(([, x], i) => word.x >= x - (i ? Math.min(18, (x - columns[i - 1][1]) / 3) : 0)) ?? columns[0];
    (result[col] ??= []).push(word);
  }
  return result;
}
