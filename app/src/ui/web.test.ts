import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const SRC = join(import.meta.dirname, '..');

test('a file with a web version is imported without its ending, or the web would run the phone’s code', () => {
  const twins = new Set(globSync('**/*.web.ts*', { cwd: SRC }).map((f) => f.replace('.web.', '.')));
  assert.ok(twins.size > 2);
  const wrong = globSync('**/*.{ts,tsx}', { cwd: SRC }).filter((f) => !/\.(?:test|web)\./.test(f)).flatMap((f) =>
    [...readFileSync(join(SRC, f), 'utf8').matchAll(/from '(\.[^']+\.tsx?)'/g)].map((m) => join(dirname(f), m[1])).filter((to) => twins.has(to)).map((to) => `${f} imports ${to}`));
  assert.deepEqual(wrong, []);
});
