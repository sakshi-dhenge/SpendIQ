/**
 * Every chart of `features/talk/charts/` with made-up money, to look at while drawing: few and many, one giant, long names, nothing, three alphabets.
 * It isn't part of the app. To see it, copy it to `src/app/charts.tsx` in a throwaway checkout and open `/charts?set=up`.
 */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { rupees } from '../src/core/format.ts';
import type { Lang } from '../src/core/types.ts';
import { wayCopy } from '../src/i18n/charts.ts';
import type { Chart, Form, Mark, Way } from '../src/features/talk/chart.ts';
import { FigureView } from '../src/features/talk/Figure.tsx';
import { budgetColour } from '../src/features/talk/figure.ts';
import { useLedger } from '../src/features/talk/useChat.ts';
import { T } from '../src/ui/kit.tsx';
import { c, TEXT } from '../src/ui/tokens.ts';

type Case = { say: string; lang?: Lang; charts: Chart[]; forms?: Form[] };
const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const BUDGETS = [['food', 'Food'], ['groceries', 'Groceries'], ['shopping', 'Shopping'], ['travel', 'Travel'], ['bills', 'Bills']] as const;

function cases(ids: string[]): Record<string, Case[]> {
  const some = (n: number, at = 0) => Array.from({ length: n }, (_, i) => ids[(at * 7 + i) % Math.max(1, ids.length)]).filter(Boolean);
  const hue = (icon: string) => budgetColour(icon)!;
  const mark = (name: string, size: number, i: number, more: Partial<Mark> = {}): Mark => ({ key: `${name}${i}`, name, short: name, size, right: rupees(size), ids: size ? some(i % 3 ? 5 : 1, i) : [], ...more });
  const bars = (title: string, lie: boolean, list: Mark[], more: Partial<Extract<Chart, { is: 'bars' }>> = {}): Chart => {
    const sizes = list.map((x) => (x.rest ? 0 : x.size));
    return { is: 'bars', title, lie, bars: list, mark: sizes.indexOf(Math.max(...sizes)), most: Math.max(...list.map((x) => Math.max(x.size, x.soft ?? 0, x.before ?? 0))), colour: c.faint, ...more };
  };
  const long = ['July', 'August', 'September', 'October', 'November', 'December'];
  const months = (sizes: number[], more: (i: number) => Partial<Mark> = () => ({})) => sizes.map((n, i) => mark(long[i + 6 - sizes.length], n, i, { short: long[i + 6 - sizes.length].slice(0, 3), ids: some(6, i), ...more(i) }));
  const year = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const pieces = (sizes: number[]) => sizes.map((n, i) => ({ key: BUDGETS[i][0], name: BUDGETS[i][1], size: n, right: rupees(n), ids: some(4, i), colour: hue(BUDGETS[i][0]) }));
  const kinds = BUDGETS.map(([key, name]) => ({ key, name, colour: hue(key) }));
  const table = (title: string, names: string[], heads: string[], at: (i: number, j: number) => number, icons?: string[]): Chart => {
    const cell = (name: string, n: number, i: number) => ({ name, size: n, right: rupees(n), ids: n ? some(3, i) : [] });
    const rows = names.map((name, i) => ({ key: name, name, icon: icons?.[i], cells: [...heads.map((h, j) => cell(`${name}, ${h}`, at(i, j), i + j)), cell(name, sum(heads.map((_, j) => at(i, j))), i)] }));
    return { is: 'table', title, heads: [...heads, 'Total'], mark: [0, heads.length - 1], rows: [...rows, { key: '=', name: 'Total', foot: true, cells: rows[0].cells.map((_, j) => cell('Total', sum(rows.map((r) => r.cells[j].size)), j)) }] };
  };
  const lines = (title: string, steps: string[], all: [string, string, (number | undefined)[]][], at: number): Chart => ({ is: 'lines', title, steps: steps.map((x) => ({ key: x, name: x, short: x })), mark: at, most: Math.max(...all.flatMap(([, , ns]) => ns.map((n) => n ?? 0))), lines: all.map(([name, colour, ns], k) => ({ key: name, name, colour, points: ns.map((n, i) => (n === undefined ? undefined : { name: steps[i], size: n, right: rupees(n), ids: n ? some(2, i + k) : [] })) })) });
  const pie = (title: string, list: Mark[]): Chart => { const all = sum(list.map((x) => x.size)); return { is: 'pie', title, slices: list, all: rupees(all), share: `${Math.round((100 * list[0].size) / all)}%` }; };
  const budgets = (sizes: number[], more: (i: number) => Partial<Mark> = () => ({})) => sizes.map((n, i) => mark(BUDGETS[i][1], n, i, { colour: hue(BUDGETS[i][0]), icon: BUDGETS[i][0], ids: some(6, i), ...more(i) }));
  const food = months([3620, 4310, 2980, 4120, 5160, 3854], (i) => (i === 5 ? { soft: 5400 } : {}));
  const split = months([3620, 4310, 2980, 4120, 5160, 3854], (i) => { const list = [3620, 4310, 2980, 4120, 5160, 3854]; return { size: list[i] * 2.4, right: rupees(list[i] * 2.4), pieces: pieces([list[i], list[i] * 0.6, list[i] * 0.4, list[i] * 0.3, list[i] * 0.1]) }; });
  return {
    up: [
      { say: 'Food month by month', charts: [bars('November cost the most', false, food, { colour: hue('food'), usual: { size: 4038, text: 'Usually ₹4,038' } }), lines('November cost the most', long, [['Food', hue('food'), food.map((x) => x.size)]], 4), table('The most: Food, November', ['Food'], long, (_, j) => food[j].size, ['food'])] },
      { say: 'Two', charts: [bars('December is already the highest', false, months([5160, 6354]))] },
      { say: 'Three, one of nothing', charts: [bars('December cost the most', false, months([5160, 0, 6354]))] },
      { say: 'A year with one giant', charts: [bars('June cost the most', false, year.map((x, i) => mark(x, i === 5 ? 84000 : 4000 + ((i * 1733) % 3000), i)), { most: 13800 })] },
    ],
    up2: [
      { say: 'Weekdays', charts: [bars('Saturdays cost the most', false, week.map((x, i) => mark(x, [900, 1200, 0, 640, 2100, 3900, 2700][i], i)))] },
      { say: 'This month beside last month', charts: [bars('Saturdays made the biggest difference', false, week.map((x, i) => mark(x, [900, 1200, 0, 640, 2100, 3900, 2700][i], i, { before: [1100, 700, 300, 900, 1800, 1900, 2900][i], was: rupees([1100, 700, 300, 900, 1800, 1900, 2900][i]) })), { most: 3900, sides: ['December', 'November'] })] },
      { say: 'Months in budgets', charts: [bars('November cost the most', false, split, { kinds })] },
    ],
    lie: [
      { say: 'Budgets', charts: [bars('Food took the most', true, budgets([9120, 5480, 3200, 1210, 180]))] },
      { say: 'Two', charts: [bars('Swiggy took over half', true, [mark('Swiggy', 6200, 1), mark('Zomato', 1900, 2)])] },
      { say: 'Places, long names, the rest', charts: [bars('Swiggy took the most', true, [mark('Swiggy', 6200, 1), mark('Sri Venkateshwara Vegetables and Fruits Market', 4100, 2), mark('BLINKIT', 2210, 4), mark('Amazon Pay Later EMI December', 1240, 3), mark('everything else', 8300, 5, { rest: true })], { mark: 0 })] },
    ],
    lie2: [
      { say: 'Against last month', charts: [bars('Food made the biggest difference', true, budgets([9120, 5480, 3200, 1210], (i) => ({ before: [6100, 5900, 0, 1400][i], was: rupees([6100, 5900, 0, 1400][i]) })), { sides: ['December', 'November'] })] },
      { say: 'Giant', charts: [bars('Rent took over half', true, [mark('Rent to Ramesh Kumar', 45000, 2), mark('Swiggy', 6200, 1), mark('Blinkit', 3900, 4)], { most: 12400 })] },
      { say: 'Cards in budgets', charts: [bars('HDFC took the most', true, [mark('HDFC Millennia', 9100, 1, { pieces: pieces([4100, 2500, 1500, 1000]) }), mark('ICICI Amazon Pay', 5200, 2, { pieces: pieces([1200, 900, 3100]) })], { kinds: kinds.slice(0, 4) })] },
    ],
    many: [{ say: 'Twelve', charts: [bars('Swiggy took the most', true, Array.from({ length: 12 }, (_, i) => mark(['Swiggy', 'Zomato', 'Blinkit', 'Uber', 'Rapido', 'Amazon', 'Myntra', 'BESCOM', 'Airtel', 'Netflix', 'Apollo', 'Third Wave Coffee'][i], 6200 - i * 480, i + 1)))] }],
    words: [
      { say: 'खाने पर हर महीने', lang: 'hi-IN', charts: [bars('सबसे ज़्यादा खर्च नवंबर में', false, ['अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'].map((x, i) => mark(x, [4310, 2980, 4120, 5160, 3854][i], i, { ids: some(5, i) })))] },
      { say: 'दिन के समय', lang: 'hi-IN', charts: [bars('सबसे ज़्यादा खर्च रात को', false, ['सुबह', 'दोपहर', 'शाम', 'रात', 'बिना समय वाले पेमेंट'].map((x, i) => mark(x, [310, 980, 2120, 5160, 854][i], i)))] },
      { say: 'Tamil', lang: 'ta-IN', charts: [bars('சனிக்கிழமை அதிகம்', false, ['திங்', 'செவ்', 'புத', 'வியா', 'வெள்', 'சனி', 'ஞாயி'].map((x, i) => mark(x, [900, 1200, 400, 640, 2100, 3900, 2700][i], i))), bars('மளிகை அதிகம்', true, budgets([9120, 5480, 3200], (i) => ({ name: ['மளிகைப் பொருட்கள் மற்றும் காய்கறிகள்', 'உணவு', 'பயணம்'][i] })))] },
    ],
    table: [
      { say: 'Budgets by month', charts: [table('The most: Food, December', BUDGETS.map((x) => x[1]), ['Sep', 'Oct', 'Nov', 'Dec'], (i, j) => [3000, 1800, 900, 0, 400][i] + ((i * 7 + j * 5) % 4) * 640, BUDGETS.map((x) => x[0]))] },
      { say: 'Small', charts: [table('The most: Swiggy, December', ['Swiggy', 'Zomato'], ['Nov', 'Dec'], (i, j) => 1200 * (i + 1) + j * 340)] },
      { say: 'Large amounts, long names', charts: [table('The most: Rent, December', ['Rent to Ramesh Kumar', 'Sri Venkateshwara Vegetables', 'Uber', 'BESCOM', 'Netflix', 'Myntra', 'everything else'], ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], (i, j) => (i ? 640 * i + j * 210 : 145000))] },
    ],
    line: [
      { say: 'Food by month', charts: [lines('November cost the most', long, [['Food', hue('food'), [3620, 4310, 2980, 4120, 5160, 3854]]], 4)].map((x) => ({ ...x, open: true }) as Chart) },
      { say: 'Four budgets', charts: [lines('Food took the most', long, [['Food', hue('food'), [3620, 4310, 2980, 4120, 5160, 3854]], ['Groceries', hue('groceries'), [2900, 3100, 3300, 2100, 3000, 3400]], ['Shopping', hue('shopping'), [0, 1200, 400, 5100, 900, 1500]], ['Travel', hue('travel'), [800, 760, 900, 640, 1100, 420]]], 5)] },
      { say: 'December over November, day by day', charts: [lines('Above November since 2 December', Array.from({ length: 30 }, (_, i) => String(i + 1)), [['December', c.ink, Array.from({ length: 30 }, (_, i) => (i > 25 ? undefined : Math.round(i * 148 + (i % 4) * 90)))], ['November', c.faint, Array.from({ length: 30 }, (_, i) => Math.round(i * 96 + (i % 5) * 60))]], 25)] },
    ],
    pie: [
      { say: 'Budgets', charts: [pie('Food took the most', budgets([9120, 5480, 3200, 1210, 180]))] },
      { say: 'Two', charts: [pie('Swiggy took over half', [mark('Swiggy', 6200, 1, { colour: hue('food') }), mark('Zomato', 1900, 2)])] },
      { say: 'Long names, the rest', charts: [pie('Rent took over half', [mark('Rent to Ramesh Kumar', 145000, 2, { colour: hue('bills') }), mark('Sri Venkateshwara Vegetables', 14100, 2), mark('Blinkit', 9210, 4), mark('Amazon Pay Later', 4240, 3), mark('everything else', 28300, 5, { rest: true })])] },
    ],
    ways: [{ say: 'Where did it go?', forms: ['bars', 'pie', 'table'], charts: [bars('Food took the most', true, budgets([9120, 5480, 3200, 1210])), pie('Food took the most', budgets([9120, 5480, 3200, 1210])), table('The most: Food, December', BUDGETS.slice(0, 4).map((x) => x[1]), ['Nov', 'Dec'], (i, j) => [4100, 2500, 1500, 500][i] + j * 300, BUDGETS.map((x) => x[0]))] }],
  };
}

function One({ x, still }: { x: Case; still: boolean }) {
  const ledger = useLedger();
  const lang = x.lang ?? 'en-IN';
  const ways = x.charts.map((chart, i): Way => { const form = x.forms?.[i] ?? ((chart.is === 'lines' ? 'line' : chart.is) as Form); return { key: `${form}${i}`, form, name: wayCopy[lang].name[form as Exclude<Form, 'none'>] }; });
  const [way, setWay] = useState(ways[0].key);
  return (
    <View style={{ gap: 12 }}>
      <T size="big">{x.say}</T>
      <FigureView figure={x.charts[ways.findIndex((w) => w.key === way)]} ways={ways} way={way} onWay={setWay} onAll={() => {}} ledger={ledger} lang={lang} still={still} />
    </View>
  );
}

export default function Charts() {
  const { set = 'up', live } = useLocalSearchParams<{ set?: string; live?: string }>();
  const ledger = useLedger();
  const all = cases(ledger.spends.map((s) => s.id));
  return <ScrollView style={{ flex: 1, backgroundColor: c.chat }} contentContainerStyle={{ paddingHorizontal: TEXT, paddingVertical: 24, gap: 32 }}>{(all[set] ?? []).map((x) => <One key={x.say} x={x} still={!live} />)}</ScrollView>;
}
