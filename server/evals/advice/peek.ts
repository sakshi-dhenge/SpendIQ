/**
 * What the tools say about one of the invented people. It costs nothing and asks no model.
 *
 *   npm run peek -- who                                          # everybody there is
 *   npm run peek -- salaried                                     # what there is to look up for them
 *   HEARD="can I buy a phone" npm run peek -- salaried '{"look":"ahead","spend":3000}'
 */
import '../../../app/src/ai/agent/pretend.ts';
import { PEOPLE } from './cases.ts';
import { AT } from './lives.ts';

const { newTalk } = await import('../../../app/src/ai/agent/run.ts');
const { catalogOf } = await import('../../../app/src/ai/agent/catalog.ts');
const { TOOL } = await import('../../../app/src/ai/agent/tools/index.ts');
const [who = 'who', ...looks] = process.argv.slice(2);
const l = PEOPLE[who];
if (!l) { console.log(Object.keys(PEOPLE).join(' ')); process.exit(); }
const ctx = { l: { ...l }, now: new Date(AT(who)), lang: 'en-IN', heard: process.env.HEARD ?? '', talk: newTalk(), id: 'c1' } as never;
if (!looks.length) console.log(catalogOf(ctx).join('\n'));
for (const said of looks) {
  const { look, ...args } = JSON.parse(said);
  const { text, card } = await TOOL[look as keyof typeof TOOL].run(args as never, ctx);
  console.log(`> ${said}\n${text}${card ? `\n[${card.is}]` : ''}`);
}
