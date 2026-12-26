import { create } from 'zustand';

/** Demo phone only: the open card covers the drawn status bar, as it would on a real screen. */
export const useStageState = create<{ covered: boolean }>(() => ({ covered: false }));
