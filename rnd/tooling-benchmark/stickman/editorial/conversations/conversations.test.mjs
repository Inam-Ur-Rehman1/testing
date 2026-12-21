import test from 'node:test';
import assert from 'node:assert/strict';
import {state} from '../lamp/timeline.ts';
import {readFileSync} from 'node:fs';
import {dialogue} from '../lamp/timeline.ts';
import config from './timing.json' with {type:'json'};

for (const [title, cues] of Object.entries(config)) {
  const data = (file) => JSON.parse(readFileSync(new URL('./'+title.toLowerCase()+'/'+file+'.json', import.meta.url)));
  const sync=data('sync');
  const story={turns:dialogue(data('script'),sync.starts),mouth:sync.mouth,tears:cues.tears.map(t=>t*60),sample:cues.sample*60};
  test(title+' has a continuous dialogue and readable caption pages', () => {
    const {turns,mouth,tears,sample} = story;
    assert.equal(turns.at(-1).end,mouth.length);
    assert.ok(sample >= 0 && sample+300 <= mouth.length);
    for (const [i,t] of turns.entries()) {
      assert.equal(t.start,turns[i-1]?.end ?? 0);
      assert.equal(t.who,i%2?'B':'A');
      assert.equal(t.starts.length,t.words.length);
      assert.ok(t.starts.every((f,k)=>f>=t.start && f<t.end && (!k || f>t.starts[k-1])));
      assert.ok(t.pages.every(p=>p.lines.length<=2));
      assert.ok(mouth.slice(t.start,t.end).some(Boolean));
    }
    let drops=0;
    for (let f=0;f<mouth.length;f++) {
      const {t,page,word,left,right,tear}=state(f,turns,mouth,tears);
      assert.ok(page.lines.flat().includes(Math.max(0,word)));
      assert.equal(t.who==='A'?right:left,0);
      if (tear>0 && tear<1) {
        assert.equal(t.who,'A');
        drops++;
      }
    }
    assert.equal(drops,tears.length*128);
  });
}
