import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lockedDialogue } from './timeline.ts';

for (const dir of ['lamp','phone','conversations/chair','conversations/sheets','conversations/sorry']) {
  test(dir+' uses the exact locked dialogue and preserves speech buffers', () => {
    const read = file => readFileSync(new URL('../'+dir+'/'+file,import.meta.url),'utf8');
    const lock = JSON.parse(read('locked.json'));
    const script = JSON.parse(read(dir === 'lamp' ? 'study-script.json' : 'script.json'));
    const sync = JSON.parse(read('sync.json'));
    const turns = lockedDialogue(lock,sync.starts);
    assert.equal(turns.length,script.length);
    assert.equal(sync.mouth.length,lock.seconds*60);
    assert.ok(lock.pace.wpm>=105 && lock.pace.wpm<=175);
    const meta = JSON.parse(read(lock.id+'.json'));
    const social = read(lock.id+'.txt');
    assert.equal(meta.filename,lock.id+'.mp4');
    for (const field of [meta.title,meta.description,meta.caption,meta.pinned_comment,...meta.tags.map(t=>'#'+t)]) {
      assert.ok(social.includes(field));
    }
    for (const [i,scene] of lock.scenes.entries()) {
      const t=turns[i];
      assert.deepEqual(script[i].slice(2),[t.who,scene.caption_text]);
      assert.equal(t.start,scene.start_frame - 3);
      assert.equal(t.end,turns[i+1]?.start ?? sync.mouth.length);
      assert.equal(t.words.join(' '),scene.tts_text);
      assert.equal(t.words.length,t.starts.length);
      assert.ok(scene.visual_cue.length);
      const end=scene.start_frame+scene.speech_frames;
      assert.ok((lock.scenes[i+1]?.start_frame ?? sync.mouth.length)-end >= (i===turns.length-1?90:18));
      assert.ok(t.starts.every((f,k)=>f>=scene.start_frame && f<end && (!k || f>t.starts[k-1])));
      assert.ok(!sync.mouth.slice(end+1,t.end).some(Boolean));
    }
  });
}
