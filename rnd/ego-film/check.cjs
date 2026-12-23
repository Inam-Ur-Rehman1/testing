const assert=require('node:assert/strict'),fs=require('node:fs');
process.chdir(__dirname);
const {shape,lines}=require('./performance.json');
assert.equal(shape.length,2430);
assert.equal(lines.length,21);
assert.deepEqual([...new Set(lines.map(x=>x.actor))],[0,1]);
assert(lines[0].start<.3 && lines.at(-1).end<40.5);
lines.forEach((line,i)=>{
 assert(line.end>line.start);
 if(i)assert(line.start>=lines[i-1].end && line.start-lines[i-1].end<2.5);
 assert(shape.slice(Math.floor(line.start*60),Math.ceil(line.end*60)).some(x=>x[0]>.3))
});
for(const wav of ['mix.wav','dialogue.wav'])assert.equal(fs.statSync(wav).size,44+24000*2*40.5);
for(const file of ['cast-map.png','wardrobe.png']){
 const p=fs.readFileSync(file);
 assert.equal(p.readUInt32BE(16),1774);assert.equal(p.readUInt32BE(20),887);
}
console.log('PASS: 2 cast members, 21 cues, 2430 mouth frames, complete 40.5s stems and both texture maps.')
