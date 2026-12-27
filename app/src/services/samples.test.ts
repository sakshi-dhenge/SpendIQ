import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askOnce, onlyTheirs } from './samples.ts';
import type { Coach, Said } from './types.ts';

test('a server that has only samples never puts one in a real month', async () => {
  const file = { uri: 'x', name: 'x', mime: 'image/png' };
  const audio: Said = { kind: 'audio', file };
  const server = { mode: 'live', readDocument: async () => ({ spends: ['made up'], partial: false }), understand: async () => 'read', route: async () => 'read', answer: async () => 'read' } as unknown as Coach;
  let asked = 0;
  const mode = (m: string) => askOnce(async () => { asked++; return { mode: m }; });

  const real = onlyTheirs(server, () => false, mode('mock'));
  await assert.rejects(real.readDocument(file, 'receipt', []));
  await assert.rejects(real.route(audio, 'en-IN', []));
  await assert.rejects(real.understand(audio, 'en-IN', []));
  await assert.rejects(real.answer(audio, 'en-IN', 'goal'));
  assert.equal(await real.route({ kind: 'text', text: 'chai 20' }, 'en-IN', []), 'read');
  assert.equal(asked, 1);

  assert.equal((await onlyTheirs(server, () => true, mode('mock')).readDocument(file, 'receipt', [])).spends.length, 1);
  assert.equal(await onlyTheirs(server, () => false, mode('live')).route(audio, 'en-IN', []), 'read');
});
