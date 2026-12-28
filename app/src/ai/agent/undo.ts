import { sampleLeft, sampleRestarted, useStore } from '../../state/store.ts';

/**
 * The way back for everything she did, by the id on its card. It is kept only while the app is open: after a restart the change
 * has been lived with, and its own page is where it is changed again.
 */
const back = new Map<string, () => void>();
let made = 0;

export function undoWith(how: () => void): string {
  const id = `u${Date.now().toString(36)}-${++made}`;
  back.set(id, how);
  return id;
}
export const canTakeBack = (id: string) => back.has(id);
/** False when it can't be taken back any more. */
export function takeBack(id: string): boolean {
  const how = back.get(id);
  back.delete(id);
  how?.();
  return !!how;
}
// What was done in the sample month went with it.
useStore.subscribe((s, was) => { if (sampleLeft(s, was) || sampleRestarted(s, was)) back.clear(); });
