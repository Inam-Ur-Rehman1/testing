import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lockedDialogue, state } from '../lamp/timeline.ts';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const lock = read('locked.json'),
  sync = read('sync.json'),
  story = read('story.json');
const turns = lockedDialogue(lock, sync.starts);

test('Two taps has a complete alternating dialogue and frame-locked caption pages', () => {
  assert.equal(story.slug, lock.id);
  assert.equal(turns.length, 24);
  assert.equal(sync.mouth.length, 7200);
  assert.equal(read(lock.id + '.json').filename, lock.id + '.mp4');
  for (const [i, t] of turns.entries()) {
    const s = lock.scenes[i];
    assert.equal(t.words.join(' '), story.dialogue[i].text);
    assert.equal(t.words.join(' '), s.tts_text);
    assert.equal(t.who, 'AB'[i % 2]);
    assert.equal(t.words.length, t.starts.length);
    assert.ok(t.words.length <= 28);
    assert.ok(s.caption_text.split('\n').every((line) => line.length <= 21));
    assert.ok(
      t.starts.every(
        (n, j) =>
          n >= s.start_frame && n < s.start_frame + s.speech_frames && (!j || n > t.starts[j - 1]),
      ),
    );
  }
});

test('Only the current speaker moves their mouth and the water sip fits in the pause', () => {
  const sip = Math.round(lock.sips[0] * 60) + 48;
  assert.equal(sip, lock.scenes[14].start_frame + lock.scenes[14].speech_frames);
  assert.ok(sip + 24 < turns[15].start);
  for (let f = 0; f < 7200; f++) {
    const { t, left, right } = state(f, turns, sync.mouth, []);
    assert.ok(t.start <= f && f < t.end);
    assert.equal(t.who === 'A' ? right : left, 0);
    if (f >= sip && f < sip + 24) assert.equal(left + right, 0);
  }
});
