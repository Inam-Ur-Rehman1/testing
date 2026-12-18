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
  const {svg,p,len}=path(d);
  c.save(); c.strokeStyle=color; c.lineWidth=w;
  if(q<1){
    c.setLineDash([len*q,len+1]);
    const a=svg.getPointAtLength(len*q);
    pen=new DOMPoint(a.x,a.y).matrixTransform(c.getTransform());
  }
  c.stroke(p); c.restore();
}
function fill(d,color){c.fillStyle=color;c.fill(path(d).p)}
function local(x,y,s,r,fn){
  c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore();
}
function marker(x,y){
  local(x/2,y/2,1,-.72,()=>{
    c.shadowColor='#0003'; c.shadowBlur=14;c.shadowOffsetY=10;
    fill('M-2 0L-6 16L-13 32L-13 177Q0 184 13 177L13 32L6 16L2 0Z',ink);
    c.shadowColor='transparent';
    const g=c.createLinearGradient(-11,0,11,0);
    ['#aaa','#fff','#e6e6e3','#aaa'].forEach((a,i)=>g.addColorStop(i/3,a));
    fill('M-11 46H11V153H-11Z',g);
    fill('M-10 54H10V59H-10ZM-10 140H10V145H-10Z',ink);
    fill('M-8 20L-4 16L-6 39H-9Z','#797979');
  })
}
function wipe(start){
  let q=clamp((t-start)/.52);
  if(q<=0)return;
  const y=-100+q*1160,x=270+Math.sin(q*19)*126;
  c.save();c.globalCompositeOperation='destination-out';
  c.fillRect(0,0,540,Math.max(0,y));
  for(let i=0;i<54;i++){c.globalAlpha=.56;c.fillRect(i*10,y,10,15+9*Math.sin(i*77))}
  c.restore();pen=null;
  if(q<1)local(x,y,1,.12*Math.sin(q*17),()=>{
    c.shadowColor='#0004';c.shadowBlur=20;c.shadowOffsetY=10;
    c.fillStyle=ink;c.beginPath();c.roundRect(-77,-35,154,65,13);c.fill();
    c.shadowColor='transparent';c.fillStyle='#505254';c.beginPath();c.roundRect(-71,-31,142,49,10);c.fill();
    stroke('M-58 -22H52',0,0,2,'#909294')
  })
}
function frame(time){
  t=time;pen=null;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,540,960);
  c.lineCap=c.lineJoin='round';
  scene(t);
  if(pen)marker(pen.x,pen.y);
  c.save();c.globalCompositeOperation='destination-over';
  const bg=c.createRadialGradient(260,415,110,270,480,625);
  bg.addColorStop(0,'#fff');bg.addColorStop(1,'#e6e7e4');
  c.fillStyle=bg;c.fillRect(0,0,540,960);c.restore();
  return canvas.toDataURL('image/jpeg',.94).split(',')[1];
}
