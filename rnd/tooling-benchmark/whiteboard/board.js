// Coordinates in half-resolution portrait units. Absolute times allow random access.
const canvas = document.createElement('canvas');
canvas.width=1080; canvas.height=1920;
const c=canvas.getContext('2d'), ink='#202226';
const clamp=x=>Math.min(1,Math.max(0,x));
const cache=new Map();
function path(d){
  if(!cache.has(d)){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','path');
    svg.setAttribute('d',d);
    cache.set(d,{svg,p:new Path2D(d),len:svg.getTotalLength()});
  }
  return cache.get(d);
}
let pen, t;
function stroke(d,start,duration,w=5,color=ink){
  const q=duration?clamp((t-start)/duration):Number(t>=start);
  if(!q)return;
  // Canvas restarts dashed lines at each move. Advance the tip on one subpath at a time.
  if(q<1 && d.indexOf('M',1)>0){
    const parts=d.split(/(?=M)/);
    const total=parts.reduce((sum,part)=>sum+path(part).len,0);
    let offset=0;
    for(const part of parts){
      const fraction=path(part).len/total;
      stroke(part,start+duration*offset,duration*fraction,w,color);
      offset+=fraction;
    }
    return;
  }
  const {svg,p,len}=path(d);
  c.save(); c.strokeStyle=color; c.lineWidth=w;
  if(q<1 && len*q>.15){
    c.setLineDash([len*q,len+1]);
    const a=svg.getPointAtLength(len*q);
    pen=new DOMPoint(a.x,a.y).matrixTransform(c.getTransform());
  }
  if(q===1 || len*q>.15)c.stroke(p); c.restore();
}
function fill(d,color){c.fillStyle=color;c.fill(path(d).p)}
function local(x,y,s,r,fn){
  c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore();
}
function marker(x,y){
  local(x/2,y/2,1,-.95,()=>{
    function box(x,y,w,h,r,color){
      c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
    }
    function gloss(stops){
      const g=c.createLinearGradient(-15,0,15,0);
      stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
      return g
    }
    const black=gloss(['#131417','#44474b','#1c1e21','#070809']);
    const white=gloss(['#858789','#fff','#f9f9f7','#9c9ea0']);
    fill('M-3 0L3 -1L5 15H-5Z','#151619');
    fill('M-6 11H6L14 37H-14Z',black);
    c.shadowColor='#0003';c.shadowBlur=9;c.shadowOffsetY=7;
    box(-15,31,30,168,6,black);
    c.shadowColor='transparent';
    box(-14,44,28,118,2,white);
    box(-14,49,28,4,0,ink);
    box(-14,153,28,4,0,ink);
    box(-9,168,5,26,2,'#67696b');
    c.save();c.rotate(Math.PI/2);c.fillStyle=ink;c.font='bold 13px sans-serif';
    c.fillText('DRY ERASE',65,5);c.restore();
    // Lightly outlined grip, leaving the nib visible.
    c.lineWidth=2;c.strokeStyle='#52555a';
    for(const d of [
      'M14 47Q38 45 47 74L83 117L295 720L170 720L52 158L19 125Q9 118 14 103Z',
      'M-15 46Q-39 30 -42 60Q-42 76 -22 102L-15 109Z',
      'M47 119Q15 114 -1 85Q-17 57 1 54Q10 52 22 72L48 87']){
      fill(d,'#faf9f6');c.stroke(path(d).p)
    }
    stroke('M0 62Q7 60 13 74Q4 81 -2 68M29 86L25 92',0,0,1.4,'#aaa6a0')
  })
}
function wipe(start,seconds=.52){
  const q=clamp((t-start)/seconds);
  if(q<=0)return;
  pen=null;
  const row=Math.min(2,Math.floor(3*q)),dir=row===1?-1:1;
  const f=(3*q-row),x=270+dir*(f-.5)*710,y=234+row*250;
  c.save();c.globalCompositeOperation='destination-out';
  c.fillRect(0,0,540,109+250*row);
  const origin=dir===1?-100:640;
  c.fillRect(origin,y-125,x-origin,250);
  for(let i=0;i<50;i++){
    c.globalAlpha=.4;c.fillRect(x,y-125+i*5,dir*(8+6*Math.sin(i*13)),5)
  }
  c.restore();
  if(q<1)local(x,y,1,.035*dir,()=>{
    c.shadowColor='#0005';c.shadowBlur=16;c.shadowOffsetY=10;
    for(const [w,h,r,color] of [[110,269,16,'#202124'],[104,257,14,'#55585a'],[90,238,11,'#292c30'],[72,221,9,'#45484b']]){
      c.fillStyle=color;c.beginPath();c.roundRect(-w/2,-h/2,w,h,r);c.fill();
      c.shadowColor='transparent'
    }
    for(let j=-4;j<=4;j++)stroke('M-24 '+j*13+'h48',0,0,4,'#303236');
    for(let i=0;i<48;i++){
      c.fillStyle='#47474722';c.beginPath();
      c.arc(-dir*(60+i*2),110*Math.sin(i*37),1+i%3,0,2*Math.PI);c.fill()
    }
  })
}
function frame(time){
  t=time;pen=null;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,540,960);
  c.lineCap=c.lineJoin='round';
  // Finish the last drawing before frame 1152, then hold for 48 frames.
  if (time >= 16.25) t = 16.25 + (time - 16.25) * (19.54 - 16.25) / (19.195 - 16.25);
  scene(t);
  t = time;
  if(pen)marker(pen.x,pen.y);
  c.save();c.globalCompositeOperation='destination-over';
  const bg=c.createRadialGradient(260,415,110,270,480,625);
  bg.addColorStop(0,'#fff');bg.addColorStop(1,'#e6e7e4');
  c.fillStyle=bg;c.fillRect(0,0,540,960);c.restore();
  return canvas.toDataURL('image/jpeg',.94).split(',')[1];
}
