import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dialogue, frames, state, sampleStart } from './editorial/lamp/timeline.ts';
const data = (name) =>
  JSON.parse(readFileSync(new URL(`./editorial/${name === 'script' ? 'lamp' : 'honest'}/${name}.json`, import.meta.url), 'utf8'));
const { starts, mouth } = data('sync');
const turns = dialogue(data('script'), starts);
test('all spoken words fit their turn and appear in order in one or two lines', () => {
  assert.equal(turns.length, 32);
  assert.equal(turns.at(-1).end, frames);
  turns.forEach((t, i) => {
    assert.equal(t.start, turns[i - 1]?.end ?? 0);
    assert.equal(t.who, i % 2 ? 'B' : 'A');
    assert.equal(t.starts.length, t.words.length);
    assert.deepEqual(
      t.pages.flatMap((p) => p.lines.flat()),
      t.words.map((_, i) => i),
    );
    for (const p of t.pages) assert.ok(p.lines.length <= 2);
    t.starts.forEach((f, k) => {
      assert.ok(f >= t.start && f < t.end && (k === 0 || f > t.starts[k - 1]));
      assert.equal(state(f, turns, mouth).word, k);
    });
    assert.ok(mouth.slice(t.start, t.end).some((n) => n > 0));
  });
});
test('inactive speaker stays still throughout and tears only appear twice', () => {
  assert.equal(mouth.length, frames);
  const tears = [];
  for (let f = 0; f < frames; f++) {
    const s = state(f, turns, mouth);
    assert.equal(s.t.who === 'A' ? s.right : s.left, 0);
    assert.ok(mouth[f] >= 0 && mouth[f] <= 15);
    if (s.tear > 0 && s.tear < 1) {
      assert.equal(s.t.who, 'A');
      if (!tears.length || tears.at(-1).at(-1) !== f - 1) tears.push([]);
      tears.at(-1).push(f);
    }
  }
  assert.deepEqual(
    tears.map((g) => g[0]),
    [1861, 5701],
  );
  assert.throws(() => state(frames, turns, mouth), RangeError);
});
test('sample covers the car confession and the reply', () => {
  assert.equal(sampleStart, 1800);
  assert.equal(state(sampleStart, turns, mouth).t.who, 'A');
  assert.equal(state(sampleStart + 299, turns, mouth).t.who, 'B');
});
