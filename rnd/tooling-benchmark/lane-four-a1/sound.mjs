import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";

const rate=48000;
const {seconds}=JSON.parse(fs.readFileSync(new URL("timeline.json",import.meta.url)));
const dialogue=JSON.parse(fs.readFileSync(new URL("dialogue.json",import.meta.url)));
const dest=process.argv[2];
const voice=new Float32Array(rate*seconds);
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
  // Measure the dry speech envelope for gentle music ducking.
  const offset=Math.round(line.at*rate);
  for(let j=0;j<audio.length;j++) {
    const edge=Math.min(1,j/120,(audio.length-1-j)/120);
    voice[offset+j]=0.51*Math.tanh(audio[j]*.235/energy)*edge;
  }
}
for(let i=0;i<seconds*60;i++){
  const x=i*800;
  const level=rms(voice.subarray(Math.max(0,x-400),x+1200));
  levels.push(+Math.min(1,Math.max(0,(level-.006)*7)).toFixed(3));
}
for(const line of dialogue) {
  const part=levels.slice(Math.round(line.at*60),Math.round((line.at+line.dur)*60));
  if(Math.max(...part)<.4) throw Error("No voice "+line.file);
}
fs.writeFileSync(path.join(dest,"levels.json"),JSON.stringify({levels}));
const mix=music();
let duck=0;
for(let i=0;i<voice.length;i++) {
  const level=levels[Math.floor(i/800)];
  duck+=(level-duck)/(level>duck ? 1700 : 13700);
  const bed=.79-.21*duck;
  mix[2*i]=mix[2*i]*bed+voice[i];
  mix[2*i+1]=mix[2*i+1]*bed+voice[i];
}
// Original quiet intake and ceramic contact, both fixed to the gesture.
function foley(at, seconds, contact) {
  let seed=17691, low=0, slow=0;
  for(let i=0;i<seconds*rate;i++) {
    const t=i/rate, u=t/seconds;
    seed=seed*16807%2147483647;
    low+=.43*(2*seed/2147483647-1-low);
    slow+=.07*(low-slow);
    const z=contact
      ? .017*Math.exp(-46*t)*(Math.sin(2*Math.PI*868*t)+.49*Math.sin(2*Math.PI*1447*t)+low)
      : .046*(low-slow)*Math.sin(Math.PI*u)**1.5*(.76+.24*Math.sin(65*t));
    const k=2*(Math.round(at*rate)+i);
    mix[k]+=z*.85;
    mix[k+1]+=z;
  }
}
for(const {sip} of dialogue){
  if(!sip)continue;
  foley(sip.sound,.34,false);
  foley(sip.return,.14,true);
}
fs.writeFileSync(path.join(dest,"mix.f32"),Buffer.from(mix.buffer));

function music(){
  const src=process.env.OFFICIAL;
  if(!src || !execFileSync("sha256sum",[src],{encoding:"utf8"}).startsWith("436b3bed4173cb373cba2fe07624cbda9b2b1a64c8a0cd35a6b3a543567bb730 ")) throw Error("Supply verified official MP3 via OFFICIAL");
  const buf=execFileSync("ffmpeg",["-v","error","-i",src,"-i",src,"-filter_complex",
    "[0:a][1:a]acrossfade=d=4,aresample=48000,atrim=end_sample="+voice.length+",afade=in:d=2,afade=out:st="+(seconds-4)+":d=4",
    "-ar","48000","-ac","2","-f","f32le","-"],{maxBuffer:64000000});
  const music=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4);
  if(music.length!==voice.length*2) throw Error("Music duration");
  const gain=.026/rms(music);
  for(let j=0;j<music.length;j++) music[j]*=gain;
  return music;
}
