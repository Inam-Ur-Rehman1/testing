import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lockedDialogue, state } from '../lamp/timeline.ts';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const lock = read('locked.json'),
  sync = read('sync.json');
const turns = lockedDialogue(lock, sync.starts);

test('Advice holds the last reply in the portrait and keeps speech inside the cuts', () => {
  assert.equal(turns.length, 7);
  assert.equal(turns[5].who, 'B');
  assert.equal(sync.mouth.length, lock.seconds * 60);
  for (const [i, t] of turns.entries()) {
    const scene = lock.scenes[i];
    assert.equal(t.words.join(' '), scene.tts_text);
    assert.equal(t.words.length, t.starts.length);
    const end = scene.start_frame + scene.speech_frames;
    assert.ok(
      t.starts.every((v, j) => v >= scene.start_frame && v < end && (!j || v > t.starts[j - 1])),
    );
    assert.ok((lock.scenes[i + 1]?.start_frame ?? sync.mouth.length) - end >= (i === 6 ? 90 : 18));
  }
  for (let f = 0; f < sync.mouth.length; f++) {
    const { t, left, right } = state(f, turns, sync.mouth, []);
    assert.ok(t.start <= f && f < t.end);
    assert.ok(!left || !right);
    if (f >= 18 && f <= 143) assert.equal(t.who, 'A');
  }
  assert.deepEqual(lock.sips, [0.3]);
  assert.equal(read(lock.id + '.json').filename, lock.id + '.mp4');
});
