import type { BudgetTone } from '../core/money.ts';
import type { CategoryIcon } from '../core/types.ts';

/**
 * The "guard" notices that a watched app opened and shows the budget pill.
 * Android: native overlay service. iOS (later): Shortcuts automation or Screen Time shield, with a
 * Live Activity. Web: the simulated phone in the demo. Everything after the tap is shared React.
 */
export type GuardPermission = 'usage' | 'overlay' | 'microphone' | 'notifications';
export type PermissionState = 'granted' | 'denied' | 'unavailable';

export type Pill = {
  /** Shown while the pill is wide, for example "₹840 left". */
  text: string;
  /** Read out by TalkBack, for example "Food budget, 840 rupees left. Open". */
  label: string;
  /** Share of the budget left, 0 to 1, drawn as the ring. */
  fraction: number;
  tone: BudgetTone;
  icon: CategoryIcon;
};

export type GuardConfig = {
  watched: { pkg: string; categoryId: string }[];
  /** Local midnight, in epoch milliseconds, of the day `days[0]` belongs to. */
  from: number;
  /**
   * The pill for each category on each coming day, assuming nothing more is spent. The native side draws while
   * JavaScript is asleep, so without this it would show last month's amount on the 1st.
   */
  days: Record<string, Pill>[];
  /** Milliseconds before the pill shrinks to a ring. */
  collapseAfter: number;
};

export interface Guard {
  readonly platform: 'android' | 'ios' | 'web';
  permissions(): Promise<Record<GuardPermission, PermissionState>>;
  /** Opens the system prompt or settings page. Resolves when the user returns to the app. */
  request(p: GuardPermission): Promise<PermissionState>;
  /** Saves the config natively so the pill works while JavaScript is not running. */
  configure(c: GuardConfig): Promise<void>;
  start(): Promise<void>;
  stop(): Promise<void>;
  isRunning(): Promise<boolean>;
  /** Shows the pill now, for testing without opening a watched app. */
  preview(categoryId: string): Promise<void>;
  /** Closes the card that the pill opened and returns to the watched app. */
  closeMoment(): Promise<void>;
}
