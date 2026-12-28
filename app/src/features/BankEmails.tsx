import { router } from 'expo-router';
import { clock } from '../core/format.ts';
import { mailCopy } from '../i18n/mail.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { canReadMail, useMail } from '../state/mail.ts';
import { useStore } from '../state/store.ts';
import { Matter } from './Matters.tsx';
import { Row } from '../ui/Row.tsx';

const open = () => router.push('/mail');

/** The way in from the Add page, beside the bank's texts. */
export function BankEmails({ first }: { first?: boolean }) {
  const demo = useStore((s) => s.demo);
  const m = useMail();
  const { lang } = useCopy();
  const say = mailCopy[lang];
  if (!canReadMail(demo)) return null;
  const read = Math.max(0, ...m.inboxes.map((x) => x.readAt));
  const note = !m.inboxes.length ? say.row.off : m.inboxes.some((x) => x.lapsed) ? say.row.lapsed : m.busy ? say.row.reading : m.trouble || !read ? say.row.failed : say.row.on(clock(new Date(read), lang));
  return <Row first={first} icon="mail" title={say.title} note={note} label={`${say.title}. ${note}`} onPress={open} />;
}

/** On Home it is offered once, and it comes back only when Google has stopped sharing. */
export function useMailMatter(): 'ask' | 'again' | undefined {
  const { demo, readMessages, spends } = useStore();
  const { inboxes, declined, busy } = useMail();
  if (!canReadMail(demo) || busy) return undefined;
  if (inboxes.length) return inboxes.some((x) => x.lapsed) ? 'again' : undefined;
  return !declined && (demo || (readMessages && spends.length > 0)) ? 'ask' : undefined;
}
export function MailMatter({ what, first }: { what: 'ask' | 'again'; first?: boolean }) {
  const { lang } = useCopy();
  const { row, ask, lapsed } = mailCopy[lang];
  return what === 'again'
    ? <Matter first={first} icon="over" title={row.lapsed} pills={[{ label: row.again, onPress: () => { const { inboxes, connect } = useMail.getState(); void connect(inboxes.find((x) => x.lapsed)?.account); } }]} onPress={open} />
    : <Matter first={first} icon="mail" title={ask.home} note={ask.homeNote} pills={[{ label: row.connect, onPress: open }]} onPress={open} />;
}
