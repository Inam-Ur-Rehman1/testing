import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const file = (name) => readFileSync(new URL(name, import.meta.url));
const read = (name) => JSON.parse(file(name + '.json'));
const lock = read('locked'),
  sync = read('sync'),
  story = read('story');
test('Planetarium voices alternate without crossing the sip or the final hold', () => {
  assert.equal(lock.seconds, 120);
  assert.equal(lock.scenes.length, 24);
  assert.equal(sync.mouth.length, 7200);
  for (const [i, s] of lock.scenes.entries()) {
    assert.equal(s.speaker, 'AB'[i % 2]);
    assert.equal(story.dialogue[i].text, s.tts_text);
    assert.equal(sync.starts[i].length, s.tts_text.split(' ').length);
    const end = s.start_frame + s.speech_frames;
    assert.ok(end < (lock.scenes[i + 1]?.start_frame ?? 7200));
    assert.ok(sync.mouth.slice(s.start_frame, end).some((v) => v > 8));
    assert.ok(
      sync.starts[i].every((x, j, a) => x >= s.start_frame && x < end && (!j || x > a[j - 1])),
    );
  }
  const sip = Math.round(lock.sips[0] * 60) + 48;
  assert.equal(sip, lock.scenes[14].start_frame + lock.scenes[14].speech_frames);
  assert.ok(sip + 24 < lock.scenes[15].start_frame);
});
test('Audio matches transcript provenance and the delivery is clean', () => {
  assert.equal(
    createHash('sha256')
      .update(file(lock.id + '.flac'))
      .digest('hex'),
    read('whisper').sha256,
  );
  assert.equal(read('whisper').scenes.length, 24);
  for (const path of ['Dome.tsx', 'Friends.tsx', lock.id + '.json', lock.id + '.txt']) {
    assert.doesNotMatch(
      file(path).toString(),
      /coachflow|#shorts|<text|<image|caption_text|\.jpe?g/i,
    );
  }
});
test('Delivery metadata has exactly the four YouTube fields', () => {
  const metadata = read(lock.id);
  assert.deepEqual(Object.keys(metadata).sort(), ['description', 'pinned_comment', 'tags', 'title']);
  const text = file(lock.id + '.txt').toString();
  for (const value of Object.values(metadata).flat()) assert.ok(text.includes(value));
  assert.match(text, /CAPTION\n\S/);
});
