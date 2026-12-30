/**
 * What the phone works out before anybody is asked, for every plain question in every life of lives.ts. It costs nothing and needs no
 * model. A question with nothing worked out for it is a gap: the model would then have to find its own way.
 *
 *   npm run eval:prepared            # only the gaps
 *   npm run eval:prepared -- free    # everything for one question, in every life
 *   npm run eval:prepared -- late    # everything for one life
 *   npm run eval:prepared -- blind-astra-ira-1   # one conversation of the blind sets, or all that begin so
 *   npm run eval:prepared -- sheet   # the money sheet he reads in every life
 */
import { says, server, watch } from '../../../app/src/ai/agent/pretend.ts';
import { PEOPLE } from './cases.ts';
import { BLIND } from './blind.ts';
import { AT, GRID, IS } from './lives.ts';

const { agentFor, newTalk } = await import('../../../app/src/ai/agent/run.ts');
const only = process.argv.slice(2);
const blind = only.some((x) => x.startsWith('blind'));
console.warn = (...x) => { if (blind) console.log('  !', ...x); };
if (only[0] === 'sheet') {
  const { sheetOf } = await import('../../../app/src/ai/agent/sheet.ts');
  for (const who of only[1] ? Object.keys(PEOPLE).filter((x) => x.includes(only[1])) : new Set(GRID.map((c) => String(c.who)))) console.log(`\n## ${who}${IS[who] ? ` (${IS[who]})` : ''}\n${sheetOf({ l: PEOPLE[who], now: new Date(AT(who)), talk: newTalk(), heard: '', lang: 'en-IN' } as never).lines.map((x) => `- ${x}`).join('\n')}`);
  process.exit();
}
let [asked, gaps] = [0, 0];
for (const c of blind ? BLIND : GRID) {
  const [, who, ...rest] = c.id.split('-');
  if (only.length && !only.some((x) => x === who || x === rest.join('-') || (blind && c.id.startsWith(x)))) continue;
  const talk = newTalk();
  for (const [said] of c.turns) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.'), says('Okay.'), says('Okay.')], found: [], shop: undefined });
    const { turn } = await watch((on, signal) => agentFor({ talk, lang: c.lang, ai: true, ledger: () => PEOPLE[c.who], now: () => new Date(AT(c.who)) } as never)(said, on, signal));
    const text = server.asked[0]?.steps.flatMap((s) => s.results.map((r) => r.text)).join('\n') ?? '';
    asked++;
    const none = turn.by !== 'phone' && !text;
    if (none) gaps++;
    if (none || only.length) console.log(`\n## ${who} · ${said}${IS[who] ? `\n   (${IS[who]})` : ''}\n${turn.by === 'phone' ? `THE PHONE: ${turn.say || turn.cards.map((x) => ('line' in x ? x.line : x.is)).join(' ')}` : text || 'NOTHING WORKED OUT'}`);
  }
}
console.log(`\n${asked} questions, ${gaps} with nothing worked out`);
process.exit(gaps && !only.length ? 1 : 0);
