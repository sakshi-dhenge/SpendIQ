import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const SRC = join(import.meta.dirname, '..');
/** The sizes themselves, a made-up shop that has to look like somebody else's app, the phone and its banner drawn for the web version, and the recap's own looks. */
const OWN = ['ui/tokens.ts', 'ui/design.test.ts', 'screens/shop.page.tsx', 'features/Swiggy.tsx', 'features/Stage.web.tsx', 'moment/Banner.tsx', 'features/Upi.tsx', 'ui/PhoneBar.tsx',
  'features/recap/paper/style.ts', 'features/recap/story/style.ts', 'features/recap/magazine/style.ts'];
const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.') && !OWN.includes(f));

/** Every use of a style in the app that `bad` doesn't allow, as file:line, so it can be opened. */
function wrong(names: string, bad: (value: string, file: string) => boolean) {
  const found: string[] = [];
  for (const file of files) readFileSync(join(SRC, file), 'utf8').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(new RegExp(String.raw`(?<![\w.])(?:${names}): ([^,}]+)`, 'g'))) if (bad(m[1].trim(), file)) found.push(`${relative(SRC, join(SRC, file))}:${i + 1}  ${m[0]}`);
  });
  return found;
}
const numbers = (value: string) => [...value.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

test('every gap, margin and padding is a step of one scale', () => {
  const STEPS = new Set([0, 2, 4, 8, 12, 16, 24, 32, 48]);
  assert.deepEqual(wrong('gap|rowGap|columnGap|(?:margin|padding)(?:Horizontal|Vertical|Top|Bottom|Left|Right)?', (v) => /^[-\d. ?:()\w]+$/.test(v) && numbers(v).some((n) => !STEPS.has(n))), []);
});

test('a corner is a named one, half of a height, or a third of a small tile', () => {
  assert.deepEqual(wrong('borderRadius', (v) => !/radius\.|\/ [23]$|^[a-z]\w*$/.test(v)), []);
});

test('text sizes come from T, so a page never sets its own', () => {
  assert.deepEqual(wrong('fontSize|lineHeight|letterSpacing', (_, file) => !['ui/kit.tsx', 'ui/Rolling.tsx'].includes(file)), []);
});

test('lines between things are drawn by one piece', () => {
  assert.deepEqual(wrong('border(?:Top|Bottom|Left|Right)Width', (_, file) => file !== 'ui/kit.tsx'), []);
});

test('colours live in the tokens', () => {
  assert.deepEqual(wrong('\\w*[cC]olor|stroke|fill', (v) => /['"]#|rgba?\(/.test(v)), []);
});
