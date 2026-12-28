import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Ledger } from '../../brain/now.ts';
import { storyOf } from '../../brain/story.ts';
import { MOST, wide } from '../../core/marks.ts';
import type { Lang } from '../../core/types.ts';
import { lay } from './lay.ts';

const people: { who: string; saved: { spendiq: string } }[] = JSON.parse(readFileSync(new URL('../../../public/dev/people.json', import.meta.url), 'utf8'));
const TEXT = 14;

test('on a small phone and a usual one, no bar is cut, no name is short of room, and nothing leaves the page', () => {
  for (const person of people) for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as Lang[]) for (const back of [0, 1]) {
    const l = JSON.parse(person.saved.spendiq).state as Ledger & { demoClock: string };
    for (const part of storyOf(l, new Date(l.demoClock), back, lang)!.parts) for (const [width, height] of [[334, 338], [304, 160]]) {
      const at = lay(part.picture, { width, height, text: TEXT });
      const where = `${person.who}, ${lang}, ${back}, ${part.is} at ${width}`;
      assert.ok(at.marks.length && at.marks.length <= MOST, where);
      assert.deepEqual(at.marks.filter((m) => m.cut || m.written), [], where);
      for (const m of at.marks) assert.ok(m.x >= -0.5 && m.x + m.w <= width + 4 && m.y >= -0.5 && m.y + m.h <= height + 0.5, `${where}: a mark at ${m.x}, ${m.y}`);
      at.labels.forEach((name, i) => {
        assert.ok(name.x >= 0 && name.room >= wide(name.text, TEXT) && name.x + wide(name.text, TEXT) <= width + 4, `${where}: ${name.text}`);
        assert.ok(!i || name.x >= at.labels[i - 1].x + wide(at.labels[i - 1].text, TEXT), `${where}: ${name.text} runs into the name before it`);
      });
      // The sentence names every group of such a picture, so each keeps its name under it.
      if (part.picture.how === 'beside') assert.deepEqual(at.labels.map((x) => x.text), part.picture.lanes[0].groups.filter((g) => g.label && g.marks.length).map((g) => g.label), where);
      // Split or joined, the marks still hold every payment of the picture, and all of its money.
      const sum = (ms: { size: number }[]) => Math.round(ms.reduce((n, m) => n + m.size, 0));
      assert.equal(sum(at.marks), sum(part.picture.lanes.flatMap((x) => x.groups.flatMap((g) => g.marks))), where);
    }
  }
});
