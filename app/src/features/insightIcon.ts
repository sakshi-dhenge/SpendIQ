import type { IconName } from '../ui/Icon.tsx';
import type { SolidName } from '../ui/Solid.tsx';

/** The picture of each rule in `brain/insights`: the thing it is about. */
export const INSIGHT_ICON: Record<string, IconName | SolidName> = {
  found: 'message', double: 'bills', short: 'cash', part_paid: 'bills', fees: 'cash', twice: 'repeat', price_up: 'repeat', orders: 'food', visits: 'store', baskets: 'groceries', cabs: 'travel', big_one: 'shopping', month: 'tab_calendar', free: 'tab_goal', ahead: 'tab_goal', refund: 'cash',
};
