import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { seenOut } from '../ai/outbound.ts';
import { dayKey } from '../core/money.ts';
import { countSeen } from '../services/coach.ts';

/** The last day this phone or browser was counted. It stays here, and what is sent says only "first time" or "another day". */
const KEY = 'spendiq-seen';
const app = Platform.OS === 'web' ? 'web' : 'android';

/** Counts this opening once a day. Nothing waits for it, and nothing is said when it fails: it is tried again next time. */
export async function startSeen() {
  if (!countSeen || (Platform.OS === 'web' && navigator.webdriver)) return;
  try {
    const [last, today] = [await AsyncStorage.getItem(KEY), dayKey(new Date())];
    if (last !== today && (await countSeen(seenOut(last ? 'day' : 'first', app, Platform.OS === 'web' ? document.referrer : undefined)))) await AsyncStorage.setItem(KEY, today);
  } catch { /* no connection */ }
}
