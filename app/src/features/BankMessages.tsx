import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { clock } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import { guard } from '../guard';
import { checkMessages, useMessageStatus } from '../guard/messages.ts';
import type { PermissionState } from '../guard/types.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useStore } from '../state/store.ts';
import { Badge, Card, T, Tap, Toggle } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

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
  if (permission === 'unavailable') return null;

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
    <Card style={{ paddingHorizontal: 16 }}>
      <Tap accessibilityRole="switch" accessibilityLabel={`${t.title}. ${note}`} accessibilityState={{ checked: on, disabled: demo }} aria-checked={on} disabled={demo} onPress={() => void toggle()} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12 }}>
        <Badge icon="message" />
        <View style={{ flex: 1 }}><T w="m">{t.title}</T><T size="small" color={c.sub}>{note}</T></View>
        <Toggle on={on} />
      </Tap>
      {on || demo ? null : <T size="small" color={c.sub} style={{ borderTopWidth: 1, borderColor: c.line, paddingVertical: 12 }}>{t.privacy}</T>}
    </Card>
  );
}
