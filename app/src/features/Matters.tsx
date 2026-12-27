import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { Choice as Answer, NowCard } from '../brain/now.ts';
import { rupees } from '../core/format.ts';
import type { JobCard } from '../core/jobs.ts';
import { categoryState } from '../core/money.ts';
import { homeCopy } from '../i18n/home.ts';
import { planCopy } from '../i18n/plan.ts';
import { categoryWords } from '../i18n/words.ts';
import { readAmount } from '../services/parse.ts';
import { useJobs } from '../state/jobs.ts';
import { now, useStore } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { Badge, noOutline, T, Tap } from '../ui/kit.tsx';
import type { SolidName } from '../ui/Solid.tsx';
import { c, font, radius } from '../ui/tokens.ts';
import { act } from './act.ts';
import { useJobChoices } from './JobLead.tsx';
import { Turn, Unfold } from './Open.tsx';
import { ChoicePair, useRenewal, type Choice } from './Renewal.tsx';

const ICON: Record<NowCard['kind'], IconName | SolidName> = { after_plan: 'calendar', plan_day: 'calendar', went: 'repeat', wish: 'clock', watch: 'clock', over: 'target', risk_hour: 'clock', groceries: 'groceries', debit: 'repeat', same: 'search', sweep: 'check', kept: 'check', learn: 'layers', reached: 'plane', review: 'unsorted' };
/** Two answers that weigh the same, or one that is not the likely one: these are read before anything is tapped. */
const READ_FIRST: NowCard['kind'][] = ['same', 'plan_day'];
/** The longest label that still leaves the words beside it their room. */
const SHORT = 13;

type Pill = { label: string; icon?: IconName; onPress: () => void };
type Undo = (undo?: () => void) => void;

/** One thing on the card under the budgets: what it is, one line of why, and one small button that does it. A tap on its words opens the rest. */
export function Matter({ icon, picture, title, note, pill, saved, first, open, onPress, children }: {
  icon?: IconName | SolidName; picture?: ReactNode; title: string; note?: string; pill?: Pill; saved?: boolean; first?: boolean;
  open?: boolean; onPress?: () => void; children?: ReactNode;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 13 }}>
      <View style={{ height: 68, justifyContent: 'center' }}>{picture ?? <Badge icon={icon!} saved={saved} size={40} />}</View>
      <View style={{ flex: 1, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: c.edge }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Tap disabled={!onPress} onPress={onPress} hitSlop={{ left: 53 }} accessibilityState={children ? { expanded: !!open } : undefined} aria-expanded={children ? !!open : undefined} style={{ flex: 1, minHeight: 68, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1, gap: 1 }}>
              <T w="s" style={{ letterSpacing: -0.2 }}>{title}</T>
              {note ? <T size="small" color={c.sub}>{note}</T> : null}
            </View>
            {!onPress || (pill && !open) ? null : children ? <Turn open={!!open} /> : <Icon name="next" size={16} color={c.faint} />}
          </Tap>
          {pill && !open ? (
            <Tap onPress={pill.onPress} hitSlop={6} style={{ minHeight: 38, borderRadius: 19, backgroundColor: c.ink, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: pill.icon ? 12 : 15, paddingRight: 15 }}>
              {pill.icon ? <Icon name={pill.icon} size={15} color="#fff" weight={2} /> : null}
              <T w="s" color="#fff" style={{ fontSize: 14.5, lineHeight: 19 }}>{pill.label}</T>
            </Tap>
          ) : null}
        </View>
        {children ? <Unfold open={!!open}><View style={{ gap: 12, paddingBottom: 16 }}>{children}</View></Unfold> : null}
      </View>
    </View>
  );
}

type Shown = { card: NowCard; first?: boolean; /** The one that matters most has its button in view. */ main?: boolean; open: boolean; toggle: () => void; onDone: Undo };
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
  const run = (a: Answer) => { if (a.do.kind !== 'how_much') onDone(act(a.do)); };
  const step = likely?.do.kind === 'do' ? likely.do.steps[0] : undefined;
  const label = k.kind === 'risk_hour' || k.kind === 'learn' || k.kind === 'reached' ? say.pill[k.kind]
    : step?.do === 'move' ? say.pill.move(step.amount) : step?.do === 'sweep' ? say.pill.put(step.amount) : likely?.label;
  const pill = main && likely && label && short(label) && !READ_FIRST.includes(k.kind) ? { label, icon: likely.do.kind === 'talk' ? 'mic' as const : undefined, onPress: () => run(likely) } : undefined;
  // With one way on and nothing more to read, the row itself is that way.
  const leads = !k.choices && k.action && k.action.do.kind !== 'do';
  // At the hour they usually order, what is left in that budget is the whole message.
  const budget = k.kind === 'risk_hour' ? categories.find((x) => x.id === k.about) : undefined;
  const left = budget ? categoryState(budget, spends, now()).left : 0;
  const said = cut(k.body);
  const note = budget && left > 0 ? `${rupees(left)} ${say.leftFor(categoryWords(lang, budget).for)}` : said.note;
  return (
    <Matter icon={ICON[k.kind]} saved={k.tone === 'saved'} first={first} title={bare(k.title)} note={note} pill={pill} open={open} onPress={leads ? () => run(k.action!) : likely ? toggle : undefined}>
      {leads || !likely ? undefined : (
        <>
          {said.more ? <T color={c.sub}>{said.more}</T> : null}
          <Answers choices={k.choices ?? [k.action!]} run={run} onDone={onDone} />
        </>
      )}
    </Matter>
  );
}

function Renewing({ card: k, charge, first, main, open, toggle }: Shown & { charge: NonNullable<NowCard['charge']> }) {
  const say = homeCopy[useStore((s) => s.profile.lang)];
  const { steps, choices } = useRenewal(charge.due, charge.asking);
  const stop = choices[1];
  const pill = main ? { label: charge.asking ? stop.label : say.pill.debit, onPress: () => { stop.onPress(); if (!charge.asking && !charge.due.service?.cancel) toggle(); } } : undefined;
  return (
    <Matter icon={ICON[k.kind]} first={first} title={steps && open ? steps.title : bare(k.title)} note={steps && open ? undefined : charge.asking ? k.body : k.why} pill={pill} open={open} onPress={toggle}>
      {steps ? <T color={c.sub}>{steps.body}</T> : charge.asking ? null : <T color={c.sub}>{k.body}</T>}
      <ChoicePair lead choices={choices} />
    </Matter>
  );
}

function Job({ card: k, first, main, open, toggle }: Shown & { card: JobCard & NowCard }) {
  const choices = useJobChoices(k);
  const likely = choices[1];
  const { job } = k;
  // Today's price is the news about the basket. How often they buy it is why we ask.
  const { note, more } = cut(k.body, job.kind === 'basket');
  const id = job.kind === 'watch' && !job.asking ? job.id : undefined;
  useEffect(() => { if (id) useJobs.getState().told(id); }, [id]);
  return (
    <Matter icon={ICON[k.kind]} first={first} title={bare(k.title)} note={note} pill={main && short(likely.label) ? likely : undefined} open={open} onPress={toggle}>
      {more ? <T color={c.sub}>{more}</T> : null}
      <ChoicePair lead choices={choices} />
    </Matter>
  );
}

/** One to three answers. "Something else" opens a line to type the amount in. */
function Answers({ choices, run, onDone }: { choices: Answer[]; run: (a: Answer) => void; onDone: Undo }) {
  const say = planCopy[useStore((s) => s.profile.lang)];
  const [asking, setAsking] = useState<string>();
  const [draft, setDraft] = useState('');
  const amount = readAmount(draft);
  const send = () => { if (asking && amount > 0) onDone(act({ kind: 'came_to', spendId: asking, amount })); };
  const shown: Choice[] = asking
    ? [{ label: say.after.back, onPress: () => setAsking(undefined) }, { label: say.after.save, onPress: send }]
    : choices.map((x) => { const { do: it } = x; return { label: x.label, onPress: () => (it.kind === 'how_much' ? setAsking(it.spendId) : run(x)) }; });
  return (
    <>
      {asking ? <TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={send} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={c.sub} accessibilityLabel={say.after.less} style={[{ minHeight: 50, borderRadius: radius.button, backgroundColor: c.soft, color: c.ink, paddingHorizontal: 16, fontSize: 17, fontFamily: font.m }, noOutline]} /> : null}
      <ChoicePair lead choices={shown} />
    </>
  );
}

/** Said after something was done from here, with the way back. */
export function Undone({ first, onUndo }: { first?: boolean; onUndo: () => void }) {
  const lang = useStore((s) => s.profile.lang);
  return <Matter icon="check" saved first={first} title={homeCopy[lang].did} pill={{ label: planCopy[lang].undo, onPress: onUndo }} />;
}
