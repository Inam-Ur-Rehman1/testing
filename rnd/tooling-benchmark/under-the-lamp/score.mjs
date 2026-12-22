// Original felt-key miniature in D minor. The same four notes return in F major at the answer.
export function score(rate) {
  const n = rate * 98;
  const out = new Float32Array(n * 2);
  function play(at, note, gain, pan, pad = false) {
    const start = Math.round(rate * at);
    const w = 2 * Math.PI * 440 * 2 ** ((note-69) / 12);
    const length = pad ? 5.9 : 6.6;
    const stop = Math.min(n, start + Math.floor(length * rate));
    for (let i=start; i<stop; i++) {
      const t = (i-start)/rate;
      const a = w*t;
      let z;
      if (pad) {
        const swell = Math.sin(Math.PI * t / length) ** 2;
        z = swell*(Math.sin(a) + 0.42*Math.sin(a*1.002) + 0.19*Math.sin(2*a));
      } else {
        const decay = Math.exp(-t*1.09);
        const partials = Math.sin(a) + 0.35*Math.sin(a*1.0017)
          + decay*(0.49*Math.sin(a*2.001) + 0.16*Math.sin(a*3.006))
          + 0.14*Math.exp(-16*t)*Math.sin(a*5.03);
        z = Math.min(1,t/.009) * decay * partials;
      }
      z *= gain * Math.min(1, (length-t)*5);
      out[2*i] += z*(1-pan);
      out[2*i+1] += z*(1+pan);
    }
  }

  const harmony = [
    [38,53,57,64], [34,50,57,65], [41,48,57,67], [36,52,55,62],
    [38,53,57,64], [34,50,57,65], [31,50,58,65], [33,52,55,61],
  ];
  // At 60 bpm leave the first beat empty under each difficult answer.
  for (let bar=0; bar<25; bar++) {
    const [bass,low,mid,high] = bar>=22 ? [41,48,57,65] : harmony[bar%8];
    const t = bar*4;
    play(t,bass,0.034,-0.08);
    play(t+.11,mid,0.018,0.26,true);
    play(t,low,0.022,-0.24,true);
    if ([7,8,21,22,23,24].includes(bar)) continue;
    play(t+0.58,low,0.018,-.19);
    play(t+1.1,high,0.021,.18);
    if (bar%3!==2 && bar!==24) play(t+2.69,mid,0.014,.09);
    if (bar%4===1) play(t+3.29,high+2,0.011,.2);
  }
  play(31.21,69,.014,.2);
  play(89.32,69,.016,.2);
  play(92.10,67,.013,-.16);
  play(94.06,65,.016,.06);
  for (let i=0; i<n; i++) {
    const t=i/rate;
    const gain=(1+0.47*Math.min(1,Math.max(0,(t-68)/22)))*Math.min(1,(98-t)/1.65);
    out[2*i] *= gain;
    out[2*i+1] *= gain;
  }
  return out;
}
