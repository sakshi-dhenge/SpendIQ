import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sampleBox } from '../core/mailSample.ts';
import { importMail, touched, withoutMailRefunds } from '../core/messageImport.ts';
import { onlyMail } from '../core/money.ts';
import { MAIL_READER, MailError, mailSince, readMail, troubleOf, type Mailbox, type Trouble } from '../core/readMail.ts';
import { bankFrom } from '../core/banks.ts';
import { guard } from '../guard';
import { checkMessages } from '../guard/messages.ts';
import { gmail } from '../services/gmail.ts';
import type { Spend } from '../core/types.ts';
import { now, sampleRestarted, useStore } from './store.ts';

/** Reading the banks' emails. Google's key is only ever in memory, and no email is kept: only what `importMail` makes of it. */
type Data = {
  /** The Gmail account they chose, or empty while no email is read. It stays on this phone. */
  account: string;
  /** When their mail was last read to the end, in epoch milliseconds. 0 means never. */
  readAt: number;
  /** The `MAIL_READER` that read them. */
  by?: number;
  /** What was opened lately, so nothing is opened twice. */
  seen: string[];
  /** How many emails were opened from each bank. */
  opened: Record<string, number>;
  /** Emails that used a bank's address without coming from it. */
  forged: number;
  /** They said "Not now", so Home doesn't bring it up again. */
  declined: boolean;
  /** Google wants the person to say yes again. In testing that is every seven days. */
  lapsed: boolean;
};
type State = Data & {
  busy: boolean;
  /** Payments the last visit added that nothing else had told. */
  added: number;
  trouble?: Trouble;
  /** Opens Google's own screens, and reads. False when that didn't work, and `trouble` says why. */
  connect(): Promise<boolean>;
  /** Reads what is new. When a read is already on its way, it waits for that one instead. */
  read(): Promise<void>;
  decline(): void;
  /** Stops, and ends the permission at Google. With `remove`, what only email told goes too. Returns how many payments went. */
  stop(remove?: boolean): number;
};

const empty: Data = { account: '', readAt: 0, by: undefined, seen: [], opened: {}, forged: 0, declined: false, lapsed: false };
const SAMPLE = 'asha@example.com';
const KEPT_IDS = 1500;

/** Whether this phone, or this sample month, has an inbox to offer. */
export const canReadMail = (demo: boolean) => demo || !!guard.mailToken;

let key: string | undefined;
/** Changes when they stop, or change months, so a read on its way adds nothing. */
let visit = 0;
let reading: Promise<boolean> | undefined;

/** Takes out what only email told. A number an email had replaced is read from the texts again. */
function forget(also: (s: Spend) => boolean = () => true) {
  useStore.setState((s) => ({ spends: withoutMailRefunds(s.spends.filter((x) => !onlyMail(x) || !also(x))), told: s.told.filter((r) => r.via !== 'mail'), ...(!s.demo && { readBy: undefined }) }));
}

export const useMail = create<State>()(
  persist(
    (set, get) => {
      async function box(ask: boolean): Promise<(Mailbox & { address(): Promise<string> }) | undefined> {
        if (useStore.getState().demo) return sampleBox(SAMPLE, now());
        key ??= (await guard.mailToken?.(get().account || null, ask)) ?? undefined;
        return key ? gmail(key) : undefined;
      }
      const open = (ask: boolean) => (reading = readBox(ask));
      async function readBox(ask: boolean): Promise<boolean> {
        const mine = ++visit;
        const allowed = () => mine === visit;
        set({ busy: true, trouble: undefined, added: 0 });
        const had = new Set(useStore.getState().spends.map((s) => s.id));
        try {
          for (let again = false; ; again = true) {
            const inbox = await box(ask);
            if (!allowed()) return false;
            if (!inbox) { if (get().account) set({ lapsed: true }); return false; }
            try {
              const account = get().account || await inbox.address();
              if (!allowed()) return false;
              set({ account, lapsed: false });
              const at = now().getTime();
              // A better reader starts again, and lets go of the old reading only once the new one arrives.
              let old = get().readAt > 0 && get().by !== MAIL_READER;
              const done = await readMail(inbox, mailSince(old ? 0 : get().readAt, at), new Set(old ? [] : get().seen), ({ ids, messages, forged }) => {
                if (old) { forget((x) => !touched(x)); set({ readAt: 0, seen: [], opened: {}, forged: 0 }); }
                old = false;
                importMail(useStore.getState(), messages);
                set((s) => {
                  const opened = { ...s.opened };
                  for (const m of messages) { const bank = bankFrom(m.from)!; opened[bank] = (opened[bank] ?? 0) + 1; }
                  return { opened, forged: s.forged + forged, seen: [...ids, ...s.seen].slice(0, KEPT_IDS), added: useStore.getState().spends.filter((x) => onlyMail(x) && !had.has(x.id)).length };
                });
              }, allowed);
              if (done) set({ readAt: at, by: MAIL_READER });
              return true;
            } catch (e) {
              if (!(e instanceof MailError) || ![401, 403].includes(e.status) || !key) throw e;
              // Google keeps handing out a key it has refused until it is told to forget it.
              await guard.clearMailToken?.(key);
              key = undefined;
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
        } finally {
          if (allowed()) set({ busy: false });
        }
      }
      return {
        ...empty, busy: false, added: 0,
        connect: () => open(true),
        read: async () => { if (get().account) await (get().busy ? reading : open(false)); },
        decline: () => { visit++; key = undefined; set({ declined: true, busy: false }); },
        stop: (remove = false) => {
          const { account } = get();
          visit++;
          const held = key;
          key = undefined;
          // They have seen what it does, so it isn't offered on Home again.
          set({ ...empty, declined: true, busy: false, added: 0, trouble: undefined });
          const { demo } = useStore.getState();
          if (account && !demo) void (async () => { if (held) await guard.clearMailToken?.(held); await guard.revokeMail?.(account); })().catch(() => console.warn('Google was not told'));
          if (!remove) return 0;
          const gone = useStore.getState().spends.filter(onlyMail).length;
          forget();
          if (!demo) void checkMessages().catch(() => console.warn('Bank messages could not be checked'));
          return gone;
        },
      };
    },
    { name: 'spendiq-mail', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ account, readAt, by, seen, opened, forged, declined, lapsed }) => ({ account, readAt, by, seen, opened, forged, declined, lapsed }) },
  ),
);

/** Reads on opening the app and on coming back to it. */
export function startMail() {
  const check = () => { if (useStore.persist.hasHydrated() && useMail.persist.hasHydrated() && useStore.getState().ready && !useStore.getState().demo) void useMail.getState().read(); };
  // The sample's inbox and their own never meet.
  useStore.subscribe((a, b) => {
    if (!useStore.persist.hasHydrated() || !useMail.persist.hasHydrated()) return;
    if (sampleRestarted(a, b) || a.demo !== b.demo) { visit++; key = undefined; useMail.setState({ ...empty, busy: false, added: 0, trouble: undefined }); }
  });
  useStore.persist.onFinishHydration(check);
  useMail.persist.onFinishHydration(check);
  check();
  AppState.addEventListener('change', (s) => s === 'active' && check());
}
