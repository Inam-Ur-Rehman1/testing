import fs from "node:fs";
import assert from "node:assert/strict";
const read=name=>JSON.parse(fs.readFileSync(new URL(name+".json",import.meta.url)));
const rows=read("dialogue"), script=read("script");
assert.equal(rows.length,script.lines.length);
for(const [i,row] of rows.entries()){
  const [speaker,text,cue]=script.lines[i];
  assert.deepEqual([row.speaker,row.tts_text,row.visual_cue],[speaker,text,cue]);
  assert.equal(row.caption_text,text);
  assert.equal(row.text,text);
  assert.equal(row.words.map(w=>w[0]).join(" "),text);
  let count=0;
  for(const page of row.pages){
    assert.equal(page.first,count);
    for(const n of page.lines)count+=n;
  }
  assert.equal(count,row.words.length);
  if(i)assert(row.at>=rows[i-1].at+rows[i-1].dur+.299);
  if(row.sip){
    assert.equal(speaker,"A");
    assert(row.sip.start>=row.at && row.sip.return+.31<row.at+row.dur);
  }
}
assert.equal(rows.filter(x=>x.sip).length,1);
console.log("Script, caption coverage, pauses and listener sip passed");

// Consecutive clips from one speaker share a single pacing limit.
let lastSpeaker, turnWords=0;
const lock=read("../../../config/locked/cg-parents-stayed-a1");
assert.equal(lock.scenes.length,rows.length);
assert.equal(lock.seconds,read("timeline").seconds);
for(const [i,row] of rows.entries()){
  const scene=lock.scenes[i];
  if(row.speaker!==lastSpeaker)turnWords=0;
  lastSpeaker=row.speaker;
  turnWords+=row.words.length;
  assert(turnWords<=28,"Overlong turn ending at clip "+(i+1));
  assert.deepEqual([scene.start,scene.duration_sec,scene.speaker,scene.tts_text,scene.caption_text],
    [row.at,row.dur,row.speaker,row.text,row.caption_text]);
}
assert(lock.seconds-rows.at(-1).at-rows.at(-1).dur>=1.5);
console.log("Locked dialogue and grouped turn pacing passed");
