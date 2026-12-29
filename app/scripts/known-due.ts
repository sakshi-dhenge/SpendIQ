/** Lists what Chanakya knows that has to be looked at again: `node scripts/known-due.ts [days]`, 60 days ahead unless told. It exits with 1 when something is out of date. */
import { dueBy, REFS } from '../src/ai/agent/known/refs.ts';

const day = (ahead: number) => new Date(Date.now() + ahead * 86_400_000).toISOString().slice(0, 10);
const old = dueBy(day(-1));
const soon = dueBy(day(Number(process.argv[2] ?? 60))).filter((r) => !old.includes(r));
for (const [name, refs] of [['Out of date', old], ['Soon', soon]] as const) for (const r of refs) console.log(`${name}: ${r.id}, until ${r.until}\n  ${r.source.url}\n  or search: ${r.search}`);
console.log(`${REFS.length} entries, ${old.length} out of date, ${soon.length} soon, ${REFS.filter((r) => r.until === 'never').length} that don't change.`);
process.exitCode = old.length ? 1 : 0;
