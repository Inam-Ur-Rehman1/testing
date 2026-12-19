import test from 'node:test';
import assert from 'node:assert/strict';
import { stage, cues, sampleFrame, coinLandings, claps, typing } from './editorial/office/timeline.ts';

test('office cuts isolate the executive from the worker and manager desk pair', () => {
  assert.deepEqual([0, 96, 204, 324, 408, 474, 552, 732, 840, 960, 1008, 1110].map(stage), [
    'belt',
    'upper',
    'desk',
    'desk',
    'belt',
    'upper',
    'desk',
    'upper',
    'desk',
    'desk',
    'portrait',
    'tears',
  ]);
  for (const f of [-1, 1200, 5.5]) assert.throws(() => stage(f), RangeError);
});
test('two coin impacts, applause and keystrokes stay in sync', () => {
  const frames = (kind) => cues.filter((c) => c[1] === kind).map((c) => c[0]);
  assert.deepEqual(frames('coin'), coinLandings);
  assert.equal(coinLandings.length, 2);
  assert.deepEqual(frames('clap'), claps);
  assert.ok(typing(408) < typing(0));
  for (const f of frames('tap')) assert.equal(f % typing(f), 0);
  for (const [f, , len] of cues) assert.ok(f >= 0 && len > 0 && f + len <= 1200);
});
test('five seconds of distinct source frames, seasons then portrait', () => {
  const sample = Array.from({ length: 300 }, (_, i) => sampleFrame(i));
  assert.equal(new Set(sample).size, 300);
  assert.deepEqual([sample[0], sample[179], sample[180], sample[299]], [552, 731, 1008, 1127]);
});
