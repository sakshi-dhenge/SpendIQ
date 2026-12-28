import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { clock } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import { guard } from '../guard';
import { checkMessages, useMessageStatus } from '../guard/messages.ts';
import type { PermissionState } from '../guard/types.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { canReadMail } from '../state/mail.ts';
import { useStore } from '../state/store.ts';
import { Panel, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c } from '../ui/tokens.ts';
import { BankEmails } from './BankEmails.tsx';

/** The switch for reading payments from bank messages. Only the Android build made with SPENDIQ_SMS=1 shows it. */
export function BankMessages() {
  const { demo, readMessages, messagesReadAt, setReadMessages } = useStore();
  const { lang, copy } = useCopy();
  const t = copy.add.messages;
  const status = useMessageStatus();
  const [permission, setPermission] = useState<PermissionState>('unavailable');
  useEffect(() => {
    const refresh = () => void guard.permissions().then((p) => setPermission(p.messages));
    refresh();
    // The phone's settings can change this while we are away.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => sub.remove();
  }, []);
  if (permission === 'unavailable') return canReadMail(demo) ? <Panel><BankEmails first /></Panel> : null;

  const on = !demo && readMessages && permission === 'granted';
  const toggle = async () => {
    setReadMessages(!on);
    if (on || permission === 'granted') return;
    setPermission(await guard.request('messages'));
    await checkMessages();
  };
  const added = status.day === dayKey(new Date()) ? status.added : 0;
  const note = demo ? t.demo
    : !readMessages ? t.what
    : !on ? t.blocked
    : status.reading && !added ? t.reading
    : status.failed ? t.failed
    : added ? t.added(added)
    : messagesReadAt ? t.nothingNew(clock(new Date(messagesReadAt), lang)) : t.what;
  return (
    <Panel><Row
      first icon="message" title={t.title} note={note} label={`${t.title}. ${note}`} on={on} onPress={demo ? undefined : () => void toggle()}
      below={on || demo ? undefined : <T size="small" color={c.sub}>{t.privacy}</T>} /><BankEmails /></Panel>
  );
}
