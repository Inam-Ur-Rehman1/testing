import assert from 'node:assert/strict';
import test from 'node:test';
import {state, cues, seals, sampleFrame} from './editorial/bucket/timeline.ts';

test('same start, three lasting repairs before refill, only repaired bucket wins', () => {
  let last = 0;
  for (let f=0; f<1200; f++) {
    const a=state(f,false), b=state(f,true);
    if (f<190) assert.deepEqual(a,b);
    assert.equal(a.patched,0);
    assert.ok(b.level>=last && b.level<=100);
    assert.equal(b.patched,seals.filter(t=>f>=t).length);
    if (b.input>0) assert.equal(b.patched,3);
    last=b.level;
  }
  assert.equal(last,100);
  assert.equal(state(1199,false).level,5);
  assert.throws(()=>state(1200,true));
});
test('cue and sample ranges stay in bounds', () => {
  assert.deepEqual(cues.filter(c=>c[1]==='seal').map(c=>c[0]),seals);
  for (const [f,,n] of cues) assert.ok(f>=0 && f+n<=1200);
  assert.equal(new Set(Array.from({length:300},(_,i)=>sampleFrame(i))).size,300);
});

test('water is visible exactly during the matching sound, after jug anticipation', () => {
  for (const repair of [false, true]) {
    const spans = cues.filter(([, kind]) => kind === (repair ? 'pour' : 'glug'));
    for (let f = 0; f < 1200; f++) {
      const audible = spans.some(([start,, length]) => f >= start && f < start + length);
      assert.equal(state(f, repair).input > 0, audible, 'frame ' + f);
    }
  }
  assert.ok(state(569, true).tilt > 0);
  assert.equal(state(569, true).input, 0);
  assert.ok(state(570, true).input >= .5);
});
