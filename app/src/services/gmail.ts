import type { GmailMessage } from '../core/mail.ts';
import { MailError, type Mailbox } from '../core/readMail.ts';

const ROOT = 'https://gmail.googleapis.com/gmail/v1/users/me';

/** Talks to Google straight from the phone. The key is Google's, lasts an hour and is never saved. */
export function gmail(token: string): Mailbox & { address(): Promise<string> } {
  async function ask<T>(path: string): Promise<T> {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 15_000);
    try {
      const r = await fetch(ROOT + path, { headers: { Authorization: `Bearer ${token}` }, signal: stop.signal });
      // Gmail says "too fast" with a 403 too. Any other 403 means it wasn't allowed.
      if (!r.ok) throw new MailError(r.status === 403 && /ratelimitexceeded/i.test(await r.text()) ? 429 : r.status);
      return await r.json() as T;
    } finally {
      clearTimeout(timer);
    }
  }
  return {
    address: async () => (await ask<{ emailAddress: string }>('/profile?fields=emailAddress')).emailAddress,
    list: async (q, page) => {
      const r = await ask<{ messages?: { id: string }[]; nextPageToken?: string }>(`/messages?maxResults=100&fields=messages/id,nextPageToken&q=${encodeURIComponent(q)}${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`);
      return { ids: (r.messages ?? []).map((m) => m.id), ...(r.nextPageToken && { next: r.nextPageToken }) };
    },
    get: (id) => ask<GmailMessage>(`/messages/${encodeURIComponent(id)}?format=full&fields=id,internalDate,payload`),
  };
}
