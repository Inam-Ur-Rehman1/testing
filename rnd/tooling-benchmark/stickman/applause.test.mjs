import test from 'node:test';
import assert from 'node:assert/strict';
import {duration, sampleFrame, storyboard, sounds} from './editorial/applause.ts';

test('20s story covers every frame and lands the payoff', () => {
  assert.equal(duration, 20 * 60);
  let previous = 0;
  for (let f = 0; f < duration; f++) {
    const {caption, floors, start} = storyboard(f);
    assert.ok(caption && start <= f && floors >= previous);
    previous = floors;
  }
  assert.equal(storyboard(419).day, 1);
  assert.equal(storyboard(420).day, 3);
  assert.equal(storyboard(960).day, 90);
  assert.equal(storyboard(1199).floors, 3);
  assert.equal(storyboard(1199).caption, 'Share the result.');
  assert.throws(() => storyboard(1200));
});
test('sound hits sync to all floor landings and all like increments', () => {
  for (let f = 1; f < duration; f++) {
    for (const key of ['floors', 'likes']) {
      if (storyboard(f)[key] !== storyboard(f-1)[key])
        assert.ok(sounds.some(([t, fx]) => t === f && fx === (key === 'likes' ? 'ping' : 'click')));
    }
  }
  const frames = Array.from({length: 300}, (_, f) => sampleFrame(f));
  assert.equal(new Set(frames).size, 300);
  assert.ok(frames.every(f => f >= 0 && f < duration));
});
