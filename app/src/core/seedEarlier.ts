import { OTHER_SAMPLE_CARD, SAMPLE_BANK, SAMPLE_GOAL, SAMPLE_SAFETY } from './seed.ts';
import type { Spend } from './types.ts';

/** The two months before the sample's December, also made up, so an earlier month has something to show. Two plans began in November. */
type Row = [day: number, merchant: string, categoryId: string, amount: number, time: string, item?: string];
const OCTOBER: Row[] = [
  [1, 'Shree Kirana', 'groceries', 340, '19:30'], [1, 'Metro', 'travel', 60, '09:04'], [2, 'Swiggy', 'food', 310, '20:50'], [3, 'DMart', 'groceries', 1080, '11:40', 'Weekly groceries'], [3, 'BookMyShow', 'other', 520, '18:10'],
  [5, 'Udupi Café', 'food', 160, '13:10'], [6, 'Zomato', 'food', 290, '21:05'], [6, 'Rapido', 'travel', 110, '18:20'], [8, 'Metro', 'travel', 60, '09:02'], [9, 'Swiggy', 'food', 340, '21:20'],
  [10, 'Blinkit', 'groceries', 420, '19:15'], [11, 'Punjabi Dhaba', 'food', 540, '21:10'], [12, 'Amazon', 'shopping', 1299, '16:00', 'Backpack'], [13, 'Metro', 'travel', 60, '09:05'], [14, 'Zomato', 'food', 240, '20:40'],
  [16, 'Uber', 'travel', 240, '22:30'], [17, 'DMart', 'groceries', 960, '11:30', 'Weekly groceries'], [18, 'Dosa Corner', 'food', 180, '09:45'], [19, 'Vegetable market', 'groceries', 390, '19:40'], [20, 'Swiggy', 'food', 280, '20:55'],
  [22, 'Metro', 'travel', 60, '09:01'], [23, 'Myntra', 'shopping', 1450, '17:25', 'Kurta'], [24, 'Tea stall', 'food', 60, '17:10'], [25, 'BigBasket', 'groceries', 870, '12:20'], [27, 'Zomato', 'food', 260, '21:00'], [28, 'Uber', 'travel', 210, '19:30'], [30, 'Sweet shop', 'food', 640, '16:20'],
];
const NOVEMBER: Row[] = [
  [1, 'Metro', 'travel', 60, '09:03'], [2, 'Swiggy', 'food', 330, '20:45'], [3, 'Shree Kirana', 'groceries', 210, '19:35'], [4, 'Zomato', 'food', 380, '21:15'], [5, 'DMart', 'groceries', 1140, '11:25', 'Weekly groceries'],
  [6, 'Croma', 'shopping', 3499, '18:30', 'Headphones'], [7, 'Zomato', 'food', 290, '13:20'], [8, 'Sweet shop', 'food', 720, '17:00', 'Diwali sweets'], [8, 'AJIO', 'shopping', 1850, '15:40', 'Diwali kurta'], [9, 'Uber', 'travel', 320, '22:10'],
  [10, 'Metro', 'travel', 60, '09:00'], [11, 'Swiggy', 'food', 420, '20:30'], [12, 'Blinkit', 'groceries', 360, '19:20'], [13, 'Udupi Café', 'food', 150, '13:15'], [14, 'Swiggy', 'food', 360, '21:10'], [15, 'Rapido', 'travel', 130, '18:25'],
  [16, 'DMart', 'groceries', 980, '11:50', 'Weekly groceries'], [18, 'Zomato', 'food', 310, '20:50'], [19, 'Metro', 'travel', 60, '09:06'], [20, 'Swiggy', 'food', 390, '21:00'], [21, 'Punjabi Dhaba', 'food', 680, '21:30'], [22, 'BigBasket', 'groceries', 910, '12:15'],
  [23, 'Uber', 'travel', 280, '19:15'], [25, 'Swiggy', 'food', 300, '20:40'], [26, 'Blinkit', 'groceries', 410, '19:45'], [27, 'Metro', 'travel', 60, '09:04'], [28, 'Zomato', 'food', 350, '21:20'], [29, 'Vegetable market', 'groceries', 430, '19:30'], [30, 'Swiggy', 'food', 340, '20:35'],
];
const REPEATS: [month: 10 | 11, day: number, merchant: string, amount: number, item?: string][] = [
  [10, 5, 'HDFC Mutual Fund', 3000, 'SIP'], [10, 7, 'Bajaj Finance', 2400, 'Phone EMI'], [10, 15, 'HDFC Life', 850, 'Term insurance'],
  [11, 5, 'HDFC Mutual Fund', 3000, 'SIP'], [11, 7, 'Bajaj Finance', 2400, 'Phone EMI'], [11, 15, 'HDFC Life', 850, 'Term insurance'],
];
const day = (month: number, n: number, time: string) => `2026-${month}-${String(n).padStart(2, '0')}T${time}:00`;

export const earlierSpends: Spend[] = [
  { id: 'demo-flight', at: day(11, 22, '13:20'), merchant: 'IndiGo', item: 'Flight', categoryId: 'other', amount: 3200, source: 'sms', account: SAMPLE_BANK, goal: SAMPLE_GOAL },
  ...([[10, OCTOBER], [11, NOVEMBER]] as const).flatMap(([month, rows]) => rows.map(([d, merchant, categoryId, amount, time, item], i): Spend => (
    { id: `demo-${month}-${i}`, at: day(month, d, time), merchant, categoryId, amount, source: 'sms', account: merchant === 'Croma' ? OTHER_SAMPLE_CARD : SAMPLE_BANK, ...(item && { item }) }))),
  ...REPEATS.map(([month, d, merchant, amount, item], i): Spend => ({ id: `demo-${month}-r${i}`, at: day(month, d, '08:00'), merchant, categoryId: 'other', amount, source: 'sms', ...(item && { item }), ...(item === 'SIP' && { goal: SAMPLE_SAFETY }) })),
];
