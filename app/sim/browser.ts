import { END, live } from './months.ts';
import { ownFacts } from './own.ts';
import { everyone } from './people.ts';

/**
 * Prints one invented person's app as it stands after their quarter, for a browser to open as if it were the sample month.
 *   node sim/browser.ts "Couple"
 */
const person = everyone(false).find((p) => p.who.includes(process.argv[2]));
if (!person) throw new Error(`Nobody is called "${process.argv[2]}"`);
const { disk } = await live(person, 'lived', []);
const saved = Object.fromEntries(disk);
const main = JSON.parse(saved.spendiq);
// The sample's rules hold for them too: a clock of their own, and nothing is ever taken for the developer's money.
Object.assign(main.state, { demo: true, ready: true, demoClock: new Date(END).toISOString(), readMessages: false });
main.state.profile.lang = 'en-IN';
if (!main.state.goal.target) main.state.goal = { name: 'Goa trip', target: 40000, startedOn: '2026-11-09', planDays: 120, picture: 'sample:beach' };
const about = JSON.parse(saved['spendiq-about'] ?? '{"state":{"book":{"facts":[],"removed":[],"asked":[]},"verdicts":[]},"version":1}');
about.state = ownFacts(about.state, main.state, new Date(END));
process.stdout.write(JSON.stringify({ who: person.who, saved: { ...saved, spendiq: JSON.stringify(main), 'spendiq-about': JSON.stringify(about) } }));
