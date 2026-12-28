import { useEffect, useState, type ReactNode } from 'react';
import { TextInput } from 'react-native';
import type { Choice as Answer, NowCard } from '../brain/now.ts';
import { rupees } from '../core/format.ts';
import type { JobCard } from '../core/jobs.ts';
import { stepLine } from '../core/ask.ts';
import { categoryState } from '../core/money.ts';
import { didCopy } from '../i18n/did.ts';
import { homeCopy } from '../i18n/home.ts';
import { planCopy } from '../i18n/plan.ts';
import { categoryWords } from '../i18n/words.ts';
import { readAmount } from '../services/parse.ts';
import { useJobs } from '../state/jobs.ts';
import { justDid } from '../state/justDid.ts';
import { now, useStore } from '../state/store.ts';
import type { IconName } from '../ui/Icon.tsx';
import { Badge, Chip, T, typed } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import type { SolidName } from '../ui/Solid.tsx';
import { c, categoryColour, radius, tall } from '../ui/tokens.ts';
import { act } from './act.ts';
import { useJobChoices } from './JobLead.tsx';
import { ChoicePair, useRenewal, type Choice } from './Renewal.tsx';

const ICON: Record<NowCard['kind'], IconName | SolidName> = { after_plan: 'calendar', plan_day: 'calendar', went: 'repeat', wish: 'clock', watch: 'clock', over: 'target', risk_hour: 'clock', groceries: 'groceries', debit: 'repeat', same: 'search', sweep: 'check', kept: 'check', learn: 'search', reached: 'plane', review: 'unsorted' };
/** Two answers that weigh the same, or one that is not the likely one: these are read before anything is tapped. */
const READ_FIRST: NowCard['kind'][] = ['same', 'plan_day'];
const ABOUT_ONE: NowCard['kind'][] = ['over', 'risk_hour', 'watch'];
/** The longest label that still leaves the words beside it their room. */
const SHORT = 13;

type Pill = { label: string; onPress: () => void };

/** One thing on the card under the budgets: what it is, one line of why, and one small button that does it. A tap on its words opens the rest. */
export function Matter({ icon, title, note, pill, saved, first, open, onPress, children }: {
  icon: IconName | SolidName; title: string; note?: string; pill?: Pill; saved?: boolean; first?: boolean;
  open?: boolean; onPress?: () => void; children?: ReactNode;
}) {
  return (
    <Row
      first={first} icon={<Badge icon={icon} saved={saved} />} title={title} note={note} onPress={onPress} open={children ? !!open : undefined}
      act={pill && !open ? <Chip on {...pill} /> : undefined}>
      {children}
    </Row>
  );
}

type Shown = { card: NowCard; first?: boolean; /** The one that matters most has its button in view. */ main?: boolean; open: boolean; toggle: () => void; onDone: () => void };
export function NowMatter(p: Shown) {
  if ('job' in p.card) return <Job {...p} card={p.card as JobCard & NowCard} />;
  return p.card.charge ? <Renewing {...p} charge={p.card.charge} /> : <Plain {...p} />;
}

const bare = (title: string) => title.replace(/[.।]$/, '');
/** One sentence fits beside a button, and the others wait for a tap. */
const cut = (body: string, last?: boolean) => {
  const all = body.split(/(?<=[.।]) /);
  const [note] = all.splice(last ? -1 : 0, 1);
  return { note, more: all.join(' ') };
};
const short = (label: string) => label.length <= SHORT;

function Plain({ card: k, first, main, open, toggle, onDone }: Shown) {
  const { profile: { lang }, categories, spends } = useStore();
  const say = homeCopy[lang];
  const likely = k.choices?.at(-1) ?? k.action;
  const run = (a: Answer) => {
    if (a.do.kind === 'how_much') return;
    const undo = act(a.do);
    onDone();
    if (undo) justDid(a.do.kind === 'do' ? a.do.steps.map((x) => stepLine(x, categories, lang, true).title).join(', ') : didCopy[lang].done, undo);
  };
  const step = likely?.do.kind === 'do' ? likely.do.steps[0] : undefined;
  const label = k.kind === 'risk_hour' || k.kind === 'learn' || k.kind === 'reached' ? say.pill[k.kind]
    : step?.do === 'move' ? say.pill.move(step.amount) : step?.do === 'sweep' ? say.pill.put(step.amount) : likely?.label;
  const pill = main && likely && label && short(label) && !READ_FIRST.includes(k.kind) ? { label, onPress: () => run(likely) } : undefined;
  // With one way on and nothing more to read, the row itself is that way.
  const leads = !k.choices && k.action && k.action.do.kind !== 'do';
  // At the hour they usually order, what is left in that budget is the whole message.
  const budget = k.kind === 'risk_hour' ? categories.find((x) => x.id === k.about) : undefined;
  const left = budget ? categoryState(budget, spends, now()).left : 0;
  // A card about one budget wears that budget's picture.
  const picture = (ABOUT_ONE.includes(k.kind) && categories.find((x) => x.id === k.about)?.icon) || ICON[k.kind];
  const said = cut(k.body);
  const note = budget && left > 0 ? `${rupees(left)} ${say.leftFor(categoryWords(lang, budget).for)}` : said.note;
  return (
    <Matter icon={picture} saved={k.tone === 'saved'} first={first} title={budget?.id === 'food' && left > 0 ? say.ordering : bare(k.title)} note={note} pill={pill} open={open} onPress={leads ? () => run(k.action!) : likely ? toggle : undefined}>
      {leads || !likely ? undefined : (
        <>
          {said.more ? <T color={c.sub}>{said.more}</T> : null}
          <Answers choices={k.choices ?? [k.action!]} run={run} />
        </>
      )}
    </Matter>
  );
}

function Renewing({ card: k, charge, first, main, open, toggle }: Shown & { charge: NonNullable<NowCard['charge']> }) {
  const say = homeCopy[useStore((s) => s.profile.lang)];
  const { steps, choices } = useRenewal(charge.due, charge.asking);
  const stop = choices[1];
  const pill = main ? { label: charge.asking ? stop.label : charge.due.service?.cancel ? say.pill.debit : say.pill.how, onPress: () => { if (steps) return toggle(); stop.onPress(); if (!charge.asking && !charge.due.service?.cancel) toggle(); } } : undefined;
  return (
    <Matter icon={ICON[k.kind]} first={first} title={steps && open ? steps.title : bare(k.title)} note={steps && open ? undefined : charge.asking ? k.body : k.why} pill={pill} open={open} onPress={toggle}>
      {steps ? <T color={c.sub}>{steps.body}</T> : charge.asking ? null : <T color={c.sub}>{k.body}</T>}
      {/* With only steps to follow, neither answer is the likely one yet. */}
      <ChoicePair lead={!steps} choices={choices} />
    </Matter>
  );
}

function Job({ card: k, first, main, open, toggle }: Shown & { card: JobCard & NowCard }) {
  const choices = useJobChoices(k);
  const likely = choices[1];
  const { job } = k;
  // The price is the news. The rest is for whoever opens the row.
  const { note, more } = job.brief ? { note: open ? undefined : job.brief, more: k.body } : cut(k.body, job.kind === 'basket');
  const id = job.kind === 'watch' && !job.asking ? job.id : undefined;
  useEffect(() => { if (id) useJobs.getState().told(id); }, [id]);
  return (
    <Matter icon={k.kind === 'watch' && k.about && k.about in categoryColour ? k.about as SolidName : ICON[k.kind]} first={first} title={bare(k.title)} note={note} pill={main && short(likely.label) ? likely : undefined} open={open} onPress={toggle}>
      {more ? <T color={c.sub}>{more}</T> : null}
      <ChoicePair lead choices={choices} />
    </Matter>
  );
}

/** One to three answers. "Something else" opens a line to type the amount in. */
function Answers({ choices, run }: { choices: Answer[]; run: (a: Answer) => void }) {
  const lang = useStore((s) => s.profile.lang);
  const say = planCopy[lang];
  const [asking, setAsking] = useState<string>();
  const [draft, setDraft] = useState('');
  const amount = readAmount(draft);
  const send = () => { if (asking && amount > 0) justDid(didCopy[lang].done, act({ kind: 'came_to', spendId: asking, amount })); };
  const shown: Choice[] = asking
    ? [{ label: say.after.back, onPress: () => setAsking(undefined) }, { label: say.after.save, onPress: send }]
    : choices.map((x) => { const { do: it } = x; return { label: x.label, onPress: () => (it.kind === 'how_much' ? setAsking(it.spendId) : run(x)) }; });
  return (
    <>
      {asking ? <TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={send} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={c.sub} accessibilityLabel={say.after.less} style={[typed('en-IN'), { minHeight: tall.button, borderRadius: radius.inner, backgroundColor: c.soft, paddingHorizontal: 16 }]} /> : null}
      <ChoicePair lead choices={shown} />
    </>
  );
}
