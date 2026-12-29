import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sampleBox, SAMPLES } from '../core/mailSample.ts';
import { importMail, touched, withoutMailRefunds } from '../core/messageImport.ts';
import { mailIds, onlyMail } from '../core/money.ts';
import { MAIL_READER, MailError, mailSince, readMail, troubleOf, type Mailbox, type Trouble } from '../core/readMail.ts';
import { bankFrom } from '../core/banks.ts';
import { guard } from '../guard';
import { checkMessages } from '../guard/messages.ts';
import { gmail } from '../services/gmail.ts';
import type { Spend } from '../core/types.ts';
import { now, sampleRestarted, useStore } from './store.ts';

/** Reading the banks' emails. Google's key is only ever in memory, and no email is kept: only what `importMail` makes of it. */
export type Inbox = {
  /** The Gmail account they chose. It stays on this phone. */
  account: string;
  /** When their mail was last read to the end, in epoch milliseconds. 0 means never. */
  readAt: number;
  /** The `MAIL_READER` that read them. */
  by?: number;
  /** What was opened lately, so nothing is opened twice. */
  seen: string[];
  /** The same emails by the id they keep when one account forwards to another, so a copy isn't a second payment. */
  letters: string[];
  /** How many emails were opened from each bank. */
  opened: Record<string, number>;
  /** Emails that used a bank's address without coming from it. */
  forged: number;
  /** Google wants the person to say yes again. In testing that is every seven days. */
  lapsed: boolean;
};
type Data = {
  /** Empty while no email is read. */
  inboxes: Inbox[];
  /** They said "Not now", so Home doesn't bring it up again. */
  declined: boolean;
};
type State = Data & {
  busy: boolean;
  /** Payments the last visit added that nothing else had told. */
  added: number;
  trouble?: Trouble;
  /** Opens Google's own screens, and reads. It adds an account, or asks again for the one named. False when that didn't work, and `trouble` says why. */
  connect(account?: string): Promise<boolean>;
  /** Reads what is new. When a read is already on its way, it waits for that one instead. */
  read(): Promise<void>;
  decline(): void;
  /** Stops reading one account, and ends the permission at Google. With `remove`, what only that account told goes too. Returns how many payments went. */
  stop(account: string, remove?: boolean): number;
};

/** A personal one, an old one and one for work. */
export const MOST_INBOXES = 3;
const unread = { readAt: 0, by: undefined, seen: [], letters: [], opened: {}, forged: 0 } satisfies Partial<Inbox>;
export const newInbox = (account: string): Inbox => ({ account, ...unread, lapsed: false });
const empty: Data = { inboxes: [], declined: false };
const KEPT_IDS = 1500;

/** Whether this phone, or the sample month, has an inbox to offer. The sample's letters are about its own payments, so no other invented person gets them. */
export const canReadMail = (demo: boolean) => (demo ? !useStore.getState().sample : !!guard.mailToken);

/** One for each account. */
const keys = new Map<string, string>();
/** Changes when they stop, or change months, so a read on its way adds nothing. */
let visit = 0;
let reading: Promise<boolean> | undefined;

/** Takes out what only email told. A number an email had replaced is read from the texts again. */
function forget(also: (s: Spend) => boolean = () => true) {
  useStore.setState((s) => ({ spends: withoutMailRefunds(s.spends.filter((x) => !onlyMail(x) || !also(x))), told: s.told.filter((r) => r.via !== 'mail'), ...(!s.demo && { readBy: undefined }) }));
}

/** Once every inbox was read to its end, what they told is the newest there is. One that lost its permission isn't waited for. */
function sure(inboxes: Inbox[]) {
  if (inboxes.some((x) => !x.readAt && !x.lapsed)) return;
  useStore.setState((s) => (s.told.some((r) => r.early) ? { told: s.told.map(({ early: _, ...r }) => r) } : s));
}

export const useMail = create<State>()(
  persist(
    (set, get) => {
      const inbox = (account: string) => get().inboxes.find((x) => x.account === account);
      const edit = (account: string, to: (x: Inbox) => Partial<Inbox>) =>
        set((s) => ({ inboxes: s.inboxes.map((x) => (x.account === account ? { ...x, ...to(x) } : x)) }));
      type Box = Mailbox & { address(): Promise<string> };
      async function box(account: string | undefined, ask: boolean): Promise<{ box: Box; key?: string } | undefined> {
        if (useStore.getState().demo) return { box: sampleBox(account ?? SAMPLES[get().inboxes.length] ?? SAMPLES[0], now()) };
        const key = (account && keys.get(account)) || ((await guard.mailToken?.(account ?? null, ask)) ?? undefined);
        if (key && account) keys.set(account, key);
        return key ? { box: gmail(key), key } : undefined;
      }
      /** One visit goes through the accounts it is given, one after another. No account means a new one, which Google asks about. */
      const open = (accounts: (string | undefined)[], ask: boolean) => (reading = visitAll(accounts, ask));
      async function visitAll(accounts: (string | undefined)[], ask: boolean): Promise<boolean> {
        const mine = ++visit;
        const allowed = () => mine === visit;
        set({ busy: true, trouble: undefined, added: 0 });
        const had = new Set(useStore.getState().spends.map((s) => s.id));
        let all = true;
        for (const account of accounts) {
          if (!allowed()) return false;
          all = (await readInbox(account, ask, had, allowed)) && all;
        }
        if (allowed()) { sure(get().inboxes); set({ busy: false }); }
        return all;
      }
      async function readInbox(known: string | undefined, ask: boolean, had: ReadonlySet<string>, allowed: () => boolean): Promise<boolean> {
        let used: string | undefined;
        try {
          for (let again = false; ; again = true) {
            const got = await box(known, ask);
            if (!allowed()) return false;
            if (!got) { if (known) edit(known, () => ({ lapsed: true })); return false; }
            used = got.key;
            try {
              const account = known || await got.box.address();
              if (!allowed()) return false;
              known = account;
              if (got.key) keys.set(account, got.key);
              if (inbox(account)) edit(account, () => ({ lapsed: false }));
              else set((s) => ({ inboxes: [...s.inboxes, newInbox(account)].slice(0, MOST_INBOXES) }));
              const was = inbox(account);
              if (!was) return false;
              const at = now().getTime();
              // A better reader starts again, and lets go of the old reading only once the new one arrives.
              let old = was.readAt > 0 && was.by !== MAIL_READER;
              const whole = old || !was.readAt;
              const done = await readMail(got.box, mailSince(old ? 0 : was.readAt, at), new Set(old ? [] : was.seen), ({ ids, messages, forged }) => {
                // The accounts were read by the same reader, so all of them start again. The others are next in this visit.
                if (old) { forget((x) => !touched(x)); set((s) => ({ inboxes: s.inboxes.map((x) => ({ ...x, ...unread })) })); }
                old = false;
                const copies = new Set(get().inboxes.flatMap((x) => (x.account === account ? [] : x.letters)));
                const s = useStore.getState();
                const early: typeof s.importBatch = (rows, told, ...rest) => s.importBatch(rows, told.map((r) => ({ ...r, early: true })), ...rest);
                importMail(whole ? { ...s, importBatch: early } : s, messages.filter((m) => !m.letter || !copies.has(m.letter)));
                edit(account, (x) => {
                  const opened = { ...x.opened };
                  for (const m of messages) { const bank = bankFrom(m.from)!; opened[bank] = (opened[bank] ?? 0) + 1; }
                  return { opened, forged: x.forged + forged, seen: [...ids, ...x.seen].slice(0, KEPT_IDS), letters: [...messages.flatMap((m) => m.letter ?? []), ...x.letters].slice(0, KEPT_IDS) };
                });
                set({ added: useStore.getState().spends.filter((x) => onlyMail(x) && !had.has(x.id)).length });
              }, allowed);
              if (done) edit(account, () => ({ readAt: at, by: MAIL_READER }));
              return true;
            } catch (e) {
              if (!(e instanceof MailError) || ![401, 403].includes(e.status) || !used) throw e;
              // Google keeps handing out a key it has refused until it is told to forget it.
              await guard.clearMailToken?.(used);
              if (known) keys.delete(known);
              // The hour is over, or they ended it on Google's page. One new key is asked for.
              if (e.status === 403 || again) throw e;
            }
          }
        } catch (e) {
          // Only the number is kept, so nothing from an email can reach the log.
          const trouble = troubleOf(e);
          console.warn(`Bank emails could not be read: ${trouble.why} ${trouble.code}`);
          if (allowed()) set({ trouble });
          return false;
        }
      }
      return {
        ...empty, busy: false, added: 0,
        connect: (account) => open([account], true),
        read: async () => { if (get().inboxes.length) await (get().busy ? reading : open(get().inboxes.map((x) => x.account), false)); },
        decline: () => { visit++; set({ declined: true, busy: false }); },
        stop: (account, remove = false) => {
          const it = inbox(account);
          if (!it) return 0;
          visit++;
          const held = keys.get(account);
          keys.delete(account);
          const others = get().inboxes.filter((x) => x !== it);
          // They have seen what it does, so it isn't offered on Home again.
          set({ inboxes: others, declined: true, busy: false, added: 0, trouble: undefined });
          const { demo } = useStore.getState();
          if (!demo) void (async () => { if (held) await guard.clearMailToken?.(held); await guard.revokeMail?.(account); })().catch(() => console.warn('Google was not told'));
          let gone = 0;
          if (remove) {
            const seen = new Set(it.seen);
            const theirs = (x: Spend) => !others.length || mailIds(x).every((id) => seen.has(id));
            gone = useStore.getState().spends.filter((x) => onlyMail(x) && theirs(x)).length;
            forget(theirs);
            // Balances, card bills and refunds don't say which account told them, so the others tell theirs again.
            set({ inboxes: others.map((x) => ({ ...x, ...unread })) });
            if (!demo) void checkMessages().catch(() => console.warn('Bank messages could not be checked'));
          }
          if (others.length) void get().read();
          return gone;
        },
      };
    },
    {
      name: 'spendiq-mail', version: 2, storage: createJSONStorage(() => AsyncStorage), partialize: ({ inboxes, declined }) => ({ inboxes, declined }),
      // There was one account at first.
      migrate: (saved, version) => {
        if (version >= 2) return saved as Data;
        const { declined = false, ...one } = saved as Inbox & { declined?: boolean };
        return { inboxes: one.account ? [{ ...newInbox(one.account), ...one }] : [], declined };
      },
    },
  ),
);

/** Reads on opening the app and on coming back to it. */
export function startMail() {
  const check = () => { if (useStore.persist.hasHydrated() && useMail.persist.hasHydrated() && useStore.getState().ready && !useStore.getState().demo) void useMail.getState().read(); };
  // The sample's inbox and their own never meet.
  useStore.subscribe((a, b) => {
    if (!useStore.persist.hasHydrated() || !useMail.persist.hasHydrated()) return;
    if (sampleRestarted(a, b) || a.demo !== b.demo) { visit++; keys.clear(); useMail.setState({ ...empty, busy: false, added: 0, trouble: undefined }); }
  });
  useStore.persist.onFinishHydration(check);
  useMail.persist.onFinishHydration(check);
  check();
  AppState.addEventListener('change', (s) => s === 'active' && check());
}
