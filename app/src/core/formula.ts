/**
 * A formula as somebody writes it: numbers, + - * / ( ), names, and functions of numbers. It is read here and never run as code, so
 * whatever a model writes can only ever give a number. Undefined when it can't be read, or divides by nothing.
 */
export type Functions = Record<string, { takes: [least: number, most: number]; run(...n: number[]): number }>;
export type Read = { value: number; /** The numbers written in it, without those in a name. */ written: number[]; /** What each function was given, for whoever has to hold it against something. */ calls: { name: string; given: number[] }[] };

const TOKEN = /\s*(?:(\d[\d,]*(?:\.\d+)?|\.\d+)|([a-z_][a-z0-9_]*)|([-+*/(),×÷−]))/giy;
const LONGEST = 300;
/** "5,00,000". */
const GROUPED = /(?<![\d,])\d{1,3}(?:,\d{2,3})*,\d{3}(?!\d)/g;
const joined = (n: string) => n.replace(/,/g, '');
/** The same formula with every comma inside a function parting two numbers, unless that call shows by a space after another comma how it parts them. */
function parted(source: string): string {
  return source.replace(GROUPED, (n, at: number) => {
    let [depth, open] = [0, at];
    while (open-- > 0) { if (source[open] === ')') depth++; else if (source[open] === '(' && !depth--) break; }
    if (open < 0 || !/[a-z_]\w*\s*$/i.test(source.slice(0, open))) return joined(n);
    let own = '';
    for (let [i, deep] = [open + 1, 0]; i < source.length && (deep || source[i] !== ')'); i++) { if (source[i] === '(') deep++; else if (source[i] === ')') deep--; else if (!deep) own += source[i]; }
    return /,\s/.test(own) ? joined(n) : n;
  });
}

export function formula(text: string, names: ReadonlyMap<string, number> = new Map(), functions: Functions = {}): Read | undefined {
  if (!text.trim() || text.length > LONGEST) return undefined;
  const plain = text.replace(/₹/g, '');
  // "max(60,340)" can be two numbers or one. Where only one of them can be read that one is meant, and where both can, nobody knows.
  const [one, two] = [...new Set([plain.replace(GROUPED, joined), parted(plain)])].flatMap((x) => readOne(x, names, functions) ?? []);
  return two && two.value !== one.value ? undefined : one;
}

function readOne(source: string, names: ReadonlyMap<string, number>, functions: Functions): Read | undefined {
  const all: { n?: number; name?: string; op?: string }[] = [];
  TOKEN.lastIndex = 0;
  for (let at = 0; source.slice(at).trim(); at = TOKEN.lastIndex) {
    TOKEN.lastIndex = at;
    const m = TOKEN.exec(source);
    if (!m) return undefined;
    // "min(4200,900)": this comma parts two numbers, so only the first is taken here.
    if (m[1]?.includes(',')) { const [first] = m[1].split(','); TOKEN.lastIndex = at + m[0].indexOf(first) + first.length; all.push({ n: Number(first) }); } else if (m[1]) all.push({ n: Number(m[1]) });
    else all.push(m[2] ? { name: m[2].toLowerCase() } : { op: { '×': '*', '÷': '/', '−': '-' }[m[3]] ?? m[3] });
  }
  let i = 0;
  const [written, calls]: [number[], Read['calls']] = [[], []];
  const is = (op: string) => all[i]?.op === op && !!++i;
  const fail = (): never => { throw new SyntaxError('formula'); };
  const sum = (): number => { let n = product(); for (;;) { if (is('+')) n += product(); else if (is('-')) n -= product(); else return n; } };
  const product = (): number => { let n = one(); for (;;) { if (is('*')) n *= one(); else if (is('/')) n /= one(); else return n; } };
  const one = (): number => {
    if (is('-')) return -one();
    if (is('(')) { const n = sum(); return is(')') ? n : fail(); }
    const t = all[i++];
    if (t?.n !== undefined) { written.push(t.n); return t.n; }
    if (!t?.name) return fail();
    const f = Object.hasOwn(functions, t.name) ? functions[t.name] : undefined;
    if (!f) return names.get(t.name) ?? fail();
    if (!is('(')) return fail();
    const given = [sum()];
    while (is(',')) given.push(sum());
    if (!is(')') || given.length < f.takes[0] || given.length > f.takes[1]) return fail();
    calls.push({ name: t.name, given });
    return f.run(...given);
  };
  try {
    const value = sum();
    return i === all.length && Number.isFinite(value) ? { value, written, calls } : undefined;
  } catch { return undefined; }
}
