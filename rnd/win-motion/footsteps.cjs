// Render cue stems from the two runners' ground contacts, without an audio dependency.
const {contacts}=require('./stride.cjs')
const fs=require('node:fs')
const rate=48000, out=new Float32Array(4*rate)
const tap=fs.readFileSync(0)
const pcm=new Float32Array(tap.buffer,tap.byteOffset,tap.length/4)
const peak=pcm.reduce((a,b)=>Math.max(a,Math.abs(b)),0)
const start=Math.max(0,pcm.findIndex(v=>Math.abs(v)>.1*peak)-48)
for(const front of [true,false]){
  contacts(front).forEach((t,i)=>{
    const index=Math.round(t*rate)
    for(let j=0;j<rate*.115&&index+j<out.length;j++){
      const k=start+Math.round(j*(front?.82:1.13)*(1+.025*(i%2)))
      const s=j/rate, fade=Math.min(1,(.115-s)*80,s*900,(out.length-index-j)/300)
      const bass=Math.sin(2*Math.PI*(front?100:137)*s)*Math.exp(-s*50)
      out[index+j]+=fade*(front?.165:.075)*(.84*(pcm[k]||0)/peak+.6*bass)
    }
  })
}
process.stdout.write(Buffer.from(out.buffer))
