// Integrate stride from distance travelled. Contact, shadow, and sound use the same phase.
const stride = 4.1;
const speed = 1.68 * stride;
const mod = (x,n) => ((x % n) + n) % n;
function runner(t,front) {
  const s = Math.max(0, Math.min(1, (t - 1.15) / 2.27));
  const push = s*s*(3-2*s);
  const displacement = (front ? 178 : -214)*push;
  const scale = 947/(front ? 5.4 : 6.52);
  const cycles = (front ? .02 : .34)+(speed*t+displacement/scale)/stride;
  return {cycles, push, x:(front ? 158 : 354)+displacement, scale};
}
function contacts(front,duration=4) {
  const at = t => runner(t,front).cycles;
  const times=[];
  for(let n=Math.ceil(2*at(0));n<2*at(duration);n++) {
    let lo=0,hi=duration;
    for(let k=0;k<32;k++){
      const mid=(lo+hi)/2;
      if(at(mid)<n/2) lo=mid; else hi=mid;
    }
    times.push((lo+hi)/2);
  }
  return times;
}
function trackSpeed(y) {
  const scale=y=>947/(5.4+1.12*(830-y)/(830-516));
  return speed*scale(y);
}
module.exports={runner,contacts,trackSpeed,stride,mod};
