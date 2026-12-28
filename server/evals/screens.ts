import type { By, Look, Money, Screen } from '../../app/src/core/screen.ts';

export type ScreenCase = { said: string; screen: Screen; last?: Screen };
const screen = (...looks: Look[]): Screen => ({ looks });
const month: Money = { period: 'this_month' };
const food = { ...month, budget: 'food' };
const travel = { ...month, budget: 'travel' };
const delivery = { ...month, names: ['Swiggy', 'Zomato'] };
const noApps = { ...food, without: delivery.names };
const total = (of: Money): Look => ({ as: 'total', of });
const split = (by: By, of = month): Look => ({ as: 'split', of, by });
/** The phone shows both breakdowns for an open-ended "where", and a place split includes the overall total. */
const where = screen(split('budget'), split('place'));
const versus = (of: Money): Look => ({ as: 'versus', of, than: 'last_month' });
const list = (order: 'largest' | 'latest', of = month): Look => ({ as: 'list', of, order });

/** Each follow-up starts from a known screen so one mistake cannot skew the next score. */
export const screens: ScreenCase[] = [
  { said: 'How much did I spend this month?', screen: screen(total(month)) },
  { said: 'How much have I spent on food?', screen: screen(total(food)) },
  { said: 'Break down food by place', screen: screen(split('place', food)) },
  { said: 'Split my spending by weekday', screen: screen(split('weekday')) },
  { said: 'Show spending by hour', screen: screen(split('hour')) },
  { said: 'Where did my money go?', screen: where },
  { said: 'Show my largest payments over 500', screen: screen(list('largest', { ...month, above: 500 })) },
  { said: 'List the latest travel payments', screen: screen(list('latest', travel)) },
  { said: 'Compare food with last month', screen: screen(versus(food)) },
  { said: 'How much on Swiggy and Zomato?', screen: screen(split('place', delivery)) },
  { said: 'And without Swiggy and Zomato?', last: screen(total(food)), screen: screen(total(noApps)) },
  { said: 'Why more than last month?', last: screen(total(noApps)), screen: screen(versus(noApps)) },
  { said: 'Show my food total, then split it by place', screen: screen(total(food), split('place', food)) },
  { said: 'Show travel by day and the biggest travel payments', screen: screen(split('day', travel), list('largest', travel)) },

  { said: 'इस महीने कितना खर्च हुआ?', screen: screen(total(month)) },
  { said: 'खाने पर कितना खर्च किया?', screen: screen(total(food)) },
  { said: 'पिछले महीने खाने पर कितना खर्च हुआ?', screen: screen(total({ ...food, period: 'last_month' })) },
  { said: 'कल कितना खर्च हुआ?', screen: screen(total({ period: 'yesterday' })) },
  { said: 'पैसे कहाँ गए?', screen: where },
  { said: 'दिन के हिसाब से खर्च दिखाओ', screen: screen(split('day')) },
  { said: 'पाँच सौ से ऊपर के सबसे बड़े भुगतान दिखाओ', screen: screen(list('largest', { ...month, above: 500 })) },
  { said: 'खाने पर पिछले महीने से कम खर्च क्यों हुआ?', screen: screen(versus(food)) },
  { said: 'और पिछले हफ़्ते?', last: screen(total(food)), screen: screen(total({ ...food, period: 'last_week' })) },
  { said: 'और पिछले महीने से ज़्यादा क्यों?', last: screen(total(travel)), screen: screen(versus(travel)) },

  { said: 'या महिन्यात किती खर्च झाला?', screen: screen(total(month)) },
  { said: 'जेवणावर किती खर्च झाला?', screen: screen(total(food)) },
  { said: 'गेल्या महिन्यात प्रवासावर किती खर्च झाला?', screen: screen(total({ ...travel, period: 'last_month' })) },
  { said: 'काल किती खर्च झाला?', screen: screen(total({ period: 'yesterday' })) },
  { said: 'पैसे कुठे गेले?', screen: where },
  { said: 'वारानुसार खर्च दाखव', screen: screen(split('weekday')) },
  { said: 'सगळ्यात मोठे व्यवहार दाखव', screen: screen(list('largest')) },
  { said: 'प्रवासावर गेल्या महिन्यापेक्षा जास्त खर्च का झाला?', screen: screen(versus(travel)) },
  { said: 'आणि या आठवड्यात?', last: screen(total(food)), screen: screen(total({ ...food, period: 'this_week' })) },
  { said: 'आणि गेल्या महिन्यापेक्षा कमी का?', last: screen(total(food)), screen: screen(versus(food)) },

  { said: 'Is mahine kitna kharch hua?', screen: screen(total(month)) },
  { said: 'Food pe kitna kharcha hua?', screen: screen(total(food)) },
  { said: 'Pichhle hafte travel pe kitna gaya?', screen: screen(total({ ...travel, period: 'last_week' })) },
  { said: 'Swiggy aur Zomato pe kitna gaya?', screen: screen(split('place', delivery)) },
  { said: 'Food ka place wise breakdown dikhao', screen: screen(split('place', food)) },
  { said: 'Sabse bade payments dikhao', screen: screen(list('largest')) },
  { said: 'Latest payments 500 se upar dikhao', screen: screen(list('latest', { ...month, above: 500 })) },
  { said: 'Aur pichhle mahine se zyada kyun?', last: screen(total(food)), screen: screen(versus(food)) },
  { said: 'Swiggy aur Zomato hata ke?', last: screen(total(food)), screen: screen(total(noApps)) },
  { said: 'Aur kal?', last: screen(total(delivery)), screen: screen(total({ ...delivery, period: 'yesterday' })) },
];
