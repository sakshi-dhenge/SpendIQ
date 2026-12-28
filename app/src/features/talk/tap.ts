import { Linking, Platform, Share } from 'react-native';
import type { Tap } from '../../ai/agent/types.ts';

/** A whole day in Google Calendar's own form. It opens filled in, and they save it. */
export const calendarLink = ({ title, on }: { title: string; on: string }) => {
  const day = on.slice(0, 10);
  const next = new Date(`${day}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${day.replace(/-/g, '')}/${next.toISOString().slice(0, 10).replace(/-/g, '')}`;
};
/** Gets something ready in another app. Sending, saving and paying stay with the person. */
export function doTap(t: Tap) {
  const done = t.do !== 'share' ? Linking.openURL(t.do === 'open' ? t.url : calendarLink(t))
    : Platform.OS === 'web' ? Linking.openURL(`https://wa.me/?text=${encodeURIComponent(t.text)}`) : Share.share({ message: t.text });
  void done.catch((e: unknown) => console.warn('Could not open it', e));
}
