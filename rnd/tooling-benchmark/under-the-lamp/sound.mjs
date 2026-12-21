import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {score} from "./score.mjs";

const rate=48000;
const dialogue=JSON.parse(fs.readFileSync(new URL("dialogue.json",import.meta.url)));
const dest=process.argv[2];
const voice=new Float32Array(rate*104);
const levels=[];

function rms(a) {
  let sum=0;
  for(const x of a) sum+=x*x;
  return Math.sqrt(sum/Math.max(1,a.length));
}
for(const line of dialogue) {
  const buffer=execFileSync("ffmpeg",["-v","error","-i",path.join("public/voiceovers",line.file),
    "-ac","1","-ar",String(rate),"-af","highpass=f=72","-f","f32le","-"],{maxBuffer:8000000});
  const audio=new Float32Array(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength));
  const energy=rms(audio);
  if(energy<.002 || Math.abs(audio.length/rate-line.dur)>.045) throw Error("Check stem "+line.file);
  // Measure only the dry voice for jaw motion. Keep pauses between words closed.
  const offset=Math.round(line.at*rate);
  for(let j=0;j<audio.length;j++) {
    const edge=Math.min(1,j/120,(audio.length-1-j)/120);
    voice[offset+j]=0.51*Math.tanh(audio[j]*.235/energy)*edge;
  }
}
for(let i=0;i<6240;i++){
  const x=i*800;
  const level=rms(voice.subarray(Math.max(0,x-400),x+1200));
  levels.push(+Math.min(1,Math.max(0,(level-.006)*7)).toFixed(3));
}
for(const line of dialogue) {
  const part=levels.slice(Math.round(line.at*60),Math.round((line.at+line.dur)*60));
  if(Math.max(...part)<.4) throw Error("No voice "+line.file);
}
fs.writeFileSync(path.join(dest,"levels.json"),JSON.stringify({levels}));
const mix=score(rate);
let duck=0;
for(let i=0;i<voice.length;i++) {
  const level=levels[Math.floor(i/800)];
  duck+=(level-duck)/(level>duck ? 1700 : 13700);
  const bed=.79-.21*duck;
  mix[2*i]=mix[2*i]*bed+voice[i];
  mix[2*i+1]=mix[2*i+1]*bed+voice[i];
}
fs.writeFileSync(path.join(dest,"mix.f32"),Buffer.from(mix.buffer));
