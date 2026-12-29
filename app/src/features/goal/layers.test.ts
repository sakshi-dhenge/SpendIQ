import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAST, layersOf } from './layers.ts';

test('a layer of the bank is as tall as its share, and never too thin for its words', () => {
  const [bills, free, wallet] = layersOf([12949, 13731, 6050]);
  assert.ok(free! > bills! && bills! > wallet!);
  assert.equal(wallet, LEAST);
  // Money put aside goes from one layer to the other, and the card keeps its height.
  const after = layersOf([12949, 8731, 11050]);
  assert.ok(after[1]! < free! && after[2]! > wallet!);
  assert.ok(Math.abs(after.reduce((a, b) => a + b) - (bills! + free! + wallet!)) <= 2);
  for (const odd of [[0, 0, 0], [0, 500, 0], [9e6, 1, 1]]) assert.ok(layersOf(odd).every((h) => h >= LEAST));
});
