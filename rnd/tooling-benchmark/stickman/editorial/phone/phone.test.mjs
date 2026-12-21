import test from 'node:test';
import assert from 'node:assert/strict';
import script from './script.json' with {type:'json'};
import sync from './sync.json' with {type:'json'};
import {dialogue,state} from '../lamp/timeline.ts';

test('phone dialogue covers 90 seconds, with a single tear during the request', () => {
  const turns = dialogue(script,sync.starts);
  assert.equal(turns.length,22);
  assert.equal(sync.mouth.length,5400);
  const tears = [];
  for (let f=0; f<5400; f++) {
    const {t,word,page,left,right,tear} = state(f,turns,sync.mouth,[2100]);
    assert.equal(t.who === 'A' ? right : left,0);
    assert.ok(page.lines.flat().includes(Math.max(0,word)));
    if (tear>0 && tear<1) {
      tears.push(f);
      assert.equal(t,turns[10]);
    }
  }
  assert.deepEqual([tears[0],tears.at(-1),tears.length],[2101,2228,128]);
  turns.forEach((t,i)=>{
    assert.equal(t.start,turns[i-1]?.end ?? 0);
    assert.equal(t.starts.length,t.words.length);
    assert.ok(t.starts.every((f,k)=>f>=t.start && f<t.end && (!k || f>t.starts[k-1])));
    assert.ok(t.pages.every(p=>p.lines.length<=2));
    assert.ok(sync.mouth.slice(t.start,t.end).some(Boolean));
  });
});
