import { bankMail, mailQuery, sentBy, type GmailMessage } from './mail.ts';
import { type Message } from './bankMessages.ts';

/** The two things asked of Gmail. A failure carries the HTTP status. */
export type Mailbox = {
  list(query: string, page?: string): Promise<{ ids: string[]; next?: string }>;
  get(id: string): Promise<GmailMessage>;
};
export class MailError extends Error {
  readonly status: number;
  constructor(status: number) { super(`Gmail said ${status}`); this.status = status; }
}
/** Why Gmail didn't open: they closed Google's screen, Google doesn't know this build, or anything else. The number is Google's own. */
export type Trouble = { why: 'closed' | 'setup' | 'other'; code: string };
export function troubleOf(e: unknown): Trouble {
  if (e instanceof MailError) return { why: 'other', code: String(e.status) };
  const [, status = '', detail = ''] = /^MAIL_(\d+)(?:_(\d+))?$/.exec(String((e as { code?: unknown } | null)?.code)) ?? [];
  const code = [status, detail].filter(Boolean).join(' ');
  return { why: status === '10' || detail === '28444' ? 'setup' : status === '16' ? 'closed' : 'other', code };
}

const DAY = 86_400_000;
/** Raise this when emails are read better. What untouched emails had added is then read once more. */
export const MAIL_READER = 2;
/** This month and the bill before it. Texts already cover three months. */
export const FIRST_MAIL_DAYS = 35;
/**
 * An email can arrive after the one behind it, so a little is asked for again. What was opened isn't opened twice.
 * Gmail's history would give only what is new, but it can't look for a sender, so everybody's emails would have to be
 * opened to find the bank's. Its bookmark can also run out. One search an hour costs next to nothing.
 */
export const mailSince = (readAt: number, now: number) => (readAt ? Math.min(readAt, now) - 2 * DAY : now - FIRST_MAIL_DAYS * DAY);

/** Gmail allows about a hundred emails a minute for one person. */
const AT_ONCE = 10;
const REST_MS = 12_000;
const TRIES = 8;

export type Opened = { messages: Message[]; ids: string[]; /** Emails that used a bank's address without coming from it. */ forged: number };

/**
 * Opens the banks' new emails, oldest first, so a refund always finds the payment it was for. Each handful is handed over
 * as it comes. False when it was told to stop. What was handed over is already kept, so the next read goes on from there.
 */
export async function readMail(box: Mailbox, since: number, seen: ReadonlySet<string>, got: (o: Opened) => void, allowed: () => boolean, rest = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))): Promise<boolean> {
  const patiently = async <T>(ask: () => Promise<T>): Promise<T> => {
    for (let n = 1; ; n++) {
      try { return await ask(); } catch (e) {
        const busy = e instanceof MailError && (e.status === 429 || e.status >= 500);
        if (!busy || n === TRIES) throw e;
        await rest(REST_MS);
        if (!allowed()) throw e;
      }
    }
  };
  // Gmail lists the newest first.
  const fresh: string[] = [];
  let page: string | undefined;
  do {
    if (!allowed()) return false;
    const found = await patiently(() => box.list(mailQuery(since), page));
    fresh.push(...found.ids.filter((id) => !seen.has(id)));
    page = found.next;
  } while (page);
  fresh.reverse();
  for (let i = 0; i < fresh.length; i += AT_ONCE) {
    if (!allowed()) return false;
    const ids = fresh.slice(i, i + AT_ONCE);
    const mails = await Promise.all(ids.map((id) => patiently(() => box.get(id))));
    if (!allowed()) return false;
    got({ ids, messages: mails.flatMap((m) => bankMail(m) ?? []), forged: mails.filter((m) => !sentBy(m)).length });
  }
  return true;
}
