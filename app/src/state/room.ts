import AsyncStorage from '@react-native-async-storage/async-storage';

/** Months put aside for the live demo's other people, by `state/people.ts`. */
export const KEPT = 'spendiq-kept-';

/**
 * A browser may refuse to save: its storage is full, or a private window blocks it. The page then goes on with what it holds in
 * memory, as if it were saved, and only a refresh forgets it. The month that is open matters more than those put aside, so they make room.
 */
function forgive() {
  const held = new Map<string, string>();
  const { getItem, setItem, removeItem } = AsyncStorage;
  AsyncStorage.getItem = async (key) => held.get(key) ?? (await getItem(key).catch(() => null));
  AsyncStorage.removeItem = async (key) => { held.delete(key); await removeItem(key).catch(() => {}); };
  AsyncStorage.setItem = async (key, value) => {
    // Another write of this name may finish while this one makes room, and the newest has to win.
    held.set(key, value);
    const save = () => setItem(key, value).then(() => { if (held.get(key) === value) held.delete(key); return true; }, () => false);
    if (await save() || key.startsWith(KEPT)) return;
    const aside = (await AsyncStorage.getAllKeys().catch(() => [])).filter((k) => k.startsWith(KEPT));
    for (const k of aside) await removeItem(k).catch(() => {});
    if (aside.length && held.get(key) === value) await save();
  };
}

// On a phone a write that fails is a fault to see, and there is always room.
if (typeof document !== 'undefined') forgive();
