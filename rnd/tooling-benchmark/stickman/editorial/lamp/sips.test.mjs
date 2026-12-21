import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import windows from './sips.json' with {type:'json'};

for (const [story, times] of Object.entries(windows)) {
  test(story + ' keeps both mug movements inside recorded A phrases', () => {
    const name = story.toLowerCase();
    const dir = ['lamp','phone'].includes(name) ? name : 'conversations/'+name;
    const read = file => JSON.parse(readFileSync(new URL('../'+dir+'/'+file+'.json', import.meta.url)));
    const script = read('locked').scenes.map(({start,duration_sec,speaker,tts_text}) => [start,start+duration_sec,speaker,tts_text]);
    const {mouth} = read('sync');
    assert.doesNotMatch(JSON.stringify(script), /\b(beer|wine|alcohol|christmas|whiskey|vodka)\b/i);
    assert.equal(times.length, 2);
    assert.ok(times[1]-times[0] > 125/60);
    for (const time of times) {
      const [a,b,who] = script.find(([lo,hi]) => lo<=time && time<hi);
      const f = Math.round(time*60);
      assert.equal(who, 'A');
      assert.ok(f+125 < b*60);
      assert.ok(mouth.slice(Math.round(a*60),f+1).some(Boolean));
      assert.ok(mouth.slice(f+48,f+72).some(Boolean));
      assert.ok(mouth.slice(f+125,Math.round(b*60)).some(Boolean));
    }
    if (story === 'Sorry') assert.deepEqual(script[7].slice(2),['B','How about you?']);
  });
}
