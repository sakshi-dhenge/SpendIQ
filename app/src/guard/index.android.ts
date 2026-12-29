import { requireNativeModule, type EventSubscription } from 'expo';
import { UPI_APPS } from '../core/subscriptions.ts';
import { widgetCopy } from '../i18n/widget.ts';
import { momentCopy } from '../i18n/moment.ts';
import { useStore } from '../state/store.ts';
import type { Guard } from './types.ts';

type Mail = 'mailToken' | 'clearMailToken' | 'revokeMail';
const native = requireNativeModule<Omit<Guard, 'pinWidget' | Mail | 'platform' | 'start' | 'configure' | 'onInboxChanged'> & Required<Pick<Guard, Mail>> & {
  pinWidget: NonNullable<Guard['pinWidget']>;
  start(enable: boolean): Promise<void>;
  configure(json: string): Promise<void>;
  addListener(event: 'onInboxChanged', listener: () => void): EventSubscription;
}>('SpendGuard');

export const guard: Guard = {
  platform: 'android',
  pinWidget: (mode) => native.pinWidget(mode),
  permissions: () => native.permissions(),
  request: (permission) => native.request(permission),
  configure: (config) => {
    const { lang } = useStore.getState().profile;
    const copy = momentCopy[lang];
    const over = lang === 'en-IN' ? 'Over' : copy.over;
    const { start, ask, notNow } = widgetCopy[lang];
    return native.configure(JSON.stringify({ ...config, over, start, ask, notNow, payments: UPI_APPS.map((a) => a.pkg) }));
  },
  start: (mode) => native.start(mode === 'enable'),
  stop: () => native.stop(),
  isOn: () => native.isOn(),
  isRunning: () => native.isRunning(),
  preview: (categoryId) => native.preview(categoryId),
  closeMoment: () => native.closeMoment(),
  messagesSince: (since) => native.messagesSince(since),
  onInboxChanged: (changed) => {
    const sub = native.addListener('onInboxChanged', changed);
    return () => sub.remove();
  },
  leaveApp: () => native.leaveApp(),
  mailToken: (account, ask) => native.mailToken(account, ask),
  clearMailToken: (token) => native.clearMailToken(token),
  revokeMail: (account) => native.revokeMail(account),
};
