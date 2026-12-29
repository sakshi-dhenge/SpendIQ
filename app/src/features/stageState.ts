import { create } from 'zustand';

/** From this width there is room for the panel beside the phone. */
export const WIDE = 860;

/** The web demo only. `covered`: the open card covers the drawn status bar, as it would on a real screen. `choosing`: the first page was asked for again. */
export const useStageState = create<{ covered: boolean; choosing: boolean; openBudget?: () => void }>(() => ({ covered: false, choosing: false }));
