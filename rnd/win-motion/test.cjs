const assert=require('node:assert/strict');
const {runner,contacts,trackSpeed,mod}=require('./stride.cjs');
const {pose}=require('./preview.cjs');
for (const front of [false,true]){
  const strikes=contacts(front);
  let slip=0, extension=0
  for(const t of strikes) {
    const {cycles,scale}=runner(t,front);
    const which=Math.round(cycles*2)%2===0?1:0;
    const world=s=>pose(s,front).legs[which][2][0]*scale+runner(s,front).x+trackSpeed(front?830:516)*s;
    for(let i=0;i<=5;i++)slip=Math.max(slip,Math.abs(world(t+i*.01)-world(t)))
    const foot=pose(t,front).legs[which][2];assert.ok(foot[1]<.064)
  }
  for(let i=0;i<240;i++){
    const a=pose(i/60,front);
    for(let [hip,knee,foot,angle] of a.legs){
      for(let offset of [-.059,.16]) assert.ok(foot[1]+offset*Math.sin(angle)-.063*Math.cos(angle)>-1e-6)
      extension=Math.max(extension, Math.hypot(foot[0]-hip[0],foot[1]-hip[1]));
      for(let p of [hip,knee,foot,a.head,...a.arms.flat()]){
        const [x,y]=a.project(p);assert.ok(x>10&&x<530&&y>215&&y<880,x+' '+y)
      }
    }
  }
  console.log(front?'near':'far',{strikes:strikes.length,slip,extension})
  assert.ok(slip<.001)
  assert.ok(extension<=.95)
  assert.equal(strikes.length,13)
}
