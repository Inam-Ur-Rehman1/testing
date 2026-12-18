const clamp=x=>Math.min(1,Math.max(0,x));
function ease(time,start,duration){
 const u=clamp((time-start)/duration)
 return u*u*(3-2*u)
}
function camera(time,moves){
 let x=0,y=0
 for(const [start,duration,dx,dy] of moves){
   const u=ease(time,start,duration)
   x+=dx*u;y+=dy*u
 }
 return {x,y}
}
export function createBoard(canvas){
canvas.width=1080; canvas.height=1920;
const c=canvas.getContext('2d'), ink='#202226';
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
// Single-line hand lettering on a 6 by 10 grid.
const letters={
 A:'M0 10L3 0L6 10M1 7L5 6.7',B:'M0 10V0C7 -1 7 4 0 5C8 4 8 11 0 10',
 C:'M6 1C-2 -4 -2 14 6 9',D:'M0 10V0C8 0 8 10 0 10',E:'M6 0L0 .2V10L6 9.8M0 5H4',
 G:'M6 1C-2 -4 -2 14 6 9V5H3',H:'M0 0L.2 10M6 0V10M0 5L6 4.8',
 I:'M1 0H5M3 0V10M1 10H5',K:'M0 0V10M6 0L0 6L6 10',L:'M0 0V10L6 9.7',
 M:'M0 10V0L3 6L6 0V10',N:'M0 10V0L6 10V0',O:'M3 0C-1 0 -1 10 3 10C7 10 7 0 3 0',
 P:'M0 10V0C8 -1 8 6 0 6',R:'M0 10V0C8 -1 8 6 0 6L6 10',
 S:'M6 1C2 -2 -3 2 3 5S5 12 0 9',T:'M0 .3L6 0M3 0V10',U:'M0 0V7C0 11 6 11 6 7V0',
 W:'M0 0L1 10L3 5L5 10L6 0',Y:'M0 0L3 5L6 0M3 5V10',
 '2':'M0 2C1 -3 10 0 0 10H6','?':'M0 2C1 -2 8 0 5 4L3 6V7M3 10V10.1',
 '.':'M2 10V10.2'
};
function words(str,y,width,start,dur,x=270){
  const s=width/(8*str.length-2);
  [...str].forEach((a,i)=>{
    if(a===' ')return;
    local(x-width/2+i*8*s,y+Math.sin(i*9)*1.6,s,.045*Math.cos(i*7),
      ()=>stroke(letters[a],start+dur*i/str.length,dur/str.length,1.04))
  })
}
function tick(x,y,start,s=1,duration=.19){
  local(x,y,s,0,()=>stroke('M-24 0Q-13 9 -7 21Q9 -6 28 -26',start,duration,8))
}

Object.assign(letters,{
 F:'M0 10V0H6M0 5H4',V:'M0 0L3 10L6 0',Z:'M0 0H6L0 10H6',
 '0':'M3 0C-1 0 -1 10 3 10C7 10 7 0 3 0M1 8L5 2',
 '1':'M0 3L3 0V10M0 10H6','3':'M0 1Q6 -2 5 2Q5 5 2 5Q7 5 5 9Q3 11 0 9',
 '9':'M0 10Q6 10 5 2C4 -2 -1 0 0 4Q2 7 5 4',
 '%':'M0 10L6 0M1 1a1 1 0 1 0 .01 0M5 8a1 1 0 1 0 .01 0'
})
const tools={stroke,fill,words,local,tick,wipe,ease,camera,c}
return function paint(time,draw){
  t=time;pen=null;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,540,960);
  c.lineCap=c.lineJoin='round';
  draw(tools,time)
  if(pen)marker(pen.x,pen.y);
  else if(draw.travel){
    const lifted=draw.travel(time);
    if(lifted)marker(...lifted);
  }
  c.save();c.globalCompositeOperation='destination-over';
  const bg=c.createRadialGradient(260,415,110,270,480,625);
  bg.addColorStop(0,'#fff');bg.addColorStop(1,'#e6e7e4');
  c.fillStyle=bg;c.fillRect(0,0,540,960);c.restore();
  return pen ? [pen.x,pen.y] : null
}
}
