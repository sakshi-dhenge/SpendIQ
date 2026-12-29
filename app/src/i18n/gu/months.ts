import { oneDecimal, rupees } from '../../core/format.ts';
import type { monthsCopy as Copy } from '../months.ts';

const SAME = 100;

export const monthsCopy: (typeof Copy)['en-IN'] = {
  today: 'આજ પર પાછા',
  each: 'દરેક મહિનો',
  soFar: 'અત્યાર સુધી',
  than: (by, month) => (Math.abs(by) < SAME ? `લગભગ ${month} જેટલું જ` : `${month} કરતાં ${rupees(Math.abs(by))} ${by < 0 ? 'ઓછું' : 'વધુ'}`),
  from: (date) => `ફક્ત ${date} થી દેખાય છે`,
  since: (date) => `${date} થી`,
  none: (month) => `${month} માં કંઈ દેખાયું નથી`,
  budgets: 'તમારા બજેટમાં',
  went: (month) => `${month} કેવો રહ્યો`,
  stood: 'શું ખાસ રહ્યું',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'ઓછા' : 'વધુ'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, અને ${month} માં ${rupees(before)}`,
  largest: (date) => `સૌથી મોટું પેમેન્ટ, ${date}`,
  short: (n) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
