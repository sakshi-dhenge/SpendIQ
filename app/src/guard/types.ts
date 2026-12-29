import type { Message } from '../core/bankMessages.ts';
import type { BudgetTone } from '../core/money.ts';
import type { CategoryIcon, Visit } from '../core/types.ts';

/**
 * The "guard" notices that a watched app opened and shows the budget at the top of the screen.
 * Android 16 and later: a Live Update, which the phone draws itself. Older Android: our own pill. iOS: a Live Activity,
 * started by the person's own Shortcuts automation. Web: the simulated phone in the demo. Everything after the tap is shared React.
 */
/** `live` is the phone's own space beside the camera or in the status bar. Where it exists, `overlay` isn't needed. */
export type GuardPermission = 'usage' | 'live' | 'overlay' | 'microphone' | 'notifications' | 'messages';
export type PermissionState = 'granted' | 'denied' | 'unavailable';

export type Pill = {
  /** Shown while the pill is wide, for example "₹4,160 spent on food". */
  text: string;
  /** Read out by TalkBack, for example "Food budget, ₹4,160 spent. ₹840 left of your ₹5,000 budget". */
  label: string;
  /** The budget's name alone, for the iPhone's wider layouts and the list in Shortcuts: "Food budget". */
  budget: string;
  /** The amount beside that name: "₹4,160 spent". */
  spent: string;
  /** Beside the camera or in the status bar, where only about six characters fit: "₹4,160". */
  short: string;
  /** The alert once opened: "₹4,160 spent on food", then "₹840 left of your ₹5,000 budget". */
  title: string;
  detail: string;
  /** Share of the budget used, 0 to 1, drawn as the ring or the bar. */
  fraction: number;
  /** How much of what is spent lies past the budget, 0 to 1. The end of the banner's bar is darker by that much. */
  over: number;
  /** Green, amber and red over other apps. */
  tone: BudgetTone;
  icon: CategoryIcon;
  /** Only while the budget is low or over. */
  nudge?: Nudge;
};

/** What is said over a shop's app without being asked. Every line is ready, because JavaScript is asleep by then. */
export type Nudge = {
  /** Never the amount spent, which is beside the camera: "₹160 over your food budget". */
  title: string;
  /** One fact, a different one each day: "₹1,240 more than by this day in November". */
  detail: string;
  /** In its place as a payment app opens: "Before you pay: ₹5,160 spent this month". */
  before: string;
  /** On the pause: "3 days to go", and what the money could do instead: "Goa trip needs ₹8,300 more". */
  days: string; pause: string;
};

/** "₹649 over your food budget", "After ₹489 to Swiggy, with 3 days to go". */
export type PaidNudge = Pick<Pill, 'fraction' | 'over' | 'tone' | 'icon'> & { title: string; detail: string; categoryId: string };

export type WidgetDay = {
  kind: 'left' | 'over' | 'plan' | 'kept';
  amount: string; caption: string; detail: string; headline?: string;
  /** The whole month as one bar. `share` is the part in colour: what is left, or once over, what lies past the budgets. */
  share: number; tone: BudgetTone;
};

export type GuardConfig = {
  widget?: WidgetDay[];
  watched: { pkg: string; categoryId: string }[];
  /** Local midnight, in epoch milliseconds, of the day `days[0]` belongs to. */
  from: number;
  /**
   * The pill for each category on each coming day, assuming nothing more is spent. The native side draws while
   * JavaScript is asleep, so without this it would show last month's amount on the 1st.
   */
  days: Record<string, Pill>[];
  /** Milliseconds before our own pill leaves, on a phone without live alerts. */
  collapseAfter: number;
  /** They asked for a pause as a shop opens while its budget is over. */
  pause: boolean;
};

export interface Guard {
  /** Check availability, or ask the launcher to add it after a tap. */
  pinWidget?(mode: 'check' | 'offer' | 'pin'): Promise<boolean>;
  readonly platform: 'android' | 'ios' | 'web';
  permissions(): Promise<Record<GuardPermission, PermissionState>>;
  /** Opens the system prompt or settings page. Resolves when the user returns to the app. */
  request(p: GuardPermission): Promise<PermissionState>;
  /** Saves the config natively so the pill works while JavaScript is not running. */
  configure(c: GuardConfig): Promise<void>;
  /** Only `enable`, an explicit choice, undoes `stop` or a pause. */
  start(mode?: 'enable'): Promise<void>;
  stop(): Promise<void>;
  /** False once it was switched off in the app, and for the rest of the day after "Pause for today" on the notification. */
  isOn(): Promise<boolean>;
  isRunning(): Promise<boolean>;
  /** Shows the pill now, for testing without opening a watched app. */
  preview(categoryId: string): Promise<void>;
  /** Closes the card that the pill opened and returns to the watched app. */
  closeMoment(): Promise<void>;
  /** Inbox messages from businesses after `since`, in epoch milliseconds. Messages from people never leave the native side. */
  messagesSince(since: number): Promise<Message[]>;
  /** Calls back when the inbox changes while the app is running. Needs the `messages` permission first. Returns a stop function. */
  onInboxChanged(changed: () => void): () => void;
  /**
   * Google's own key for reading Gmail, good for an hour. With `ask`, Google's screens may open. Without it, nothing opens,
   * it also works while the app is closed, and null means the person has to say yes again. Not set where the app can't read Gmail.
   */
  mailToken?(account: string | null, ask: boolean): Promise<string | null>;
  /** Forgets a key that Gmail no longer accepts, so the next one is new. */
  clearMailToken?(token: string): Promise<void>;
  /** Ends the permission at Google too. */
  revokeMail?(account: string): Promise<void>;
  /** Shows what a payment that just left did to the month. */
  paid?(n: PaidNudge): Promise<void>;
  /** Every app with an icon on this phone, by the name under it. Not set where a phone doesn't say. */
  apps?(): Promise<{ pkg: string; label: string }[]>;
  /** When the watched apps were opened in the last two weeks. */
  visits?(): Promise<Visit[]>;
  /** Whether a call or another app has the microphone, which then gives us silence and no error. */
  microphoneTaken?(): Promise<boolean>;
  /** When a banner about a low or over budget was really shown over a watched app, once for each visit. */
  nudges?(): Promise<Visit[]>;
  /** Closes the card and goes to the phone's home screen instead. */
  leaveApp(): Promise<void>;
}
