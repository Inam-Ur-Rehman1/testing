// Source coordinates are in the owner's 576 x 1024 plate.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');
const {once}=require('events');
const {scenes}=require('./locked.json');
const {mouth,starts}=require('./sync.json');
const {sin,cos,PI,exp}=Math;
const ink='#060113',rim='#ffda9d';
const width=Number(process.argv[2]||1080),scale=width/576;
const canvas=createCanvas(width,width*16/9),c=canvas.getContext('2d');
const path=(d,color=ink)=>{c.fillStyle=color;c.fill(new Path2D(d))};
function line(x,y,u,v,w,color=ink){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function glow(x,y,r,color,opacity){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color+'00');
 c.save();c.globalAlpha=opacity;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
const pulse=(x,w)=>exp(-x*x/(w*w));
function actor(b,t,i,f){
 c.save();
 if(b){c.translate(576,0);c.scale(-1,1)}
 const speaking=scenes[i].speaker===(b?'B':'A');
 const dt=t-scenes[i].start, left=scenes[i].duration_sec-dt;
 const turn=Math.max(0,Math.min(1,dt/.55,left/.55));
 const ease=turn*turn*(3-2*turn);
 const talk=speaking?ease:0;
 const nod=speaking?0:ease*(pulse(dt-1.4,.26)+.6*pulse(left-.7,.24));
 const syllable=starts[i].reduce((v,k,j)=>v+(j%4===1?pulse(f-k,14):0),0);
 const jaw=speaking?(mouth[f]+.5*(mouth[f-1]||0)+.5*(mouth[f+1]||0))/30:0;
 const breath=sin(t*2.1+b*2);
 const lean=.036*sin(t*.84+b*2)+.052*talk+.045*nod;
 // Fixed folded legs and pelvis. All upper joints inherit the spinal pivot.
 path('M155 578 Q146 545 166 540 L204 548 Q251 533 257 555 Q262 569 220 578Z',rim);
 path('M155 579 Q146 545 166 540 L204 549 Q251 535 256 556 Q261 570 220 579Z');
 c.translate(180,566);c.rotate(lean);c.scale(1,1+.016*breath);c.translate(-180,-566);
 path('M154 573 Q128 467 189 478 Q218 473 221 545 L206 565Z',rim);
 path('M154 574 Q128 467 188 478 Q216 473 218 545 L206 570Z');
 line(194,493,195,459,26);
 c.save();c.translate(195,471);
 c.rotate(.03*breath+.12*nod+talk*(.075*syllable-.04)-.11*pulse(t-84,3));
 c.translate(-195,-471);
 const hair=b?'M175 460 Q163 450 171 439 Q166 433 177 429 Q178 421 185 422 Q188 413 197 417 Q201 409 209 415 Q219 411 219 420 Q231 421 225 430 Q234 438 222 444':'M175 460 Q160 423 190 418 Q207 406 222 418 Q226 429 218 436';
 // Backlit profile, with a hinged lower lip and chin.
 const face=hair+' L228 450 L221 452 L222 459 L211 461 L'+(222-2*jaw)+' '+(462+7*jaw)+' L216 '+(477+4*jaw)+' L189 478Z';
 c.translate(2,-1);path(face,rim);c.translate(-2,1);path(face);
 if(jaw>.12)path('M211 461 L222 459 L222 '+(462+7*jaw)+'Z','#ffbd81');
 c.restore();
 // Upper arm and forearm rotate independently. Wrist follows the elbow.
 const lift=talk*(.58+.35*syllable+.14*sin(4*dt))+nod*.09;
 const ax=174,ay=501;
 const upper=.93-.26*lift+.05*breath;
 const ex=ax+48*cos(upper),ey=ay+48*sin(upper);
 const angle=(b?-1.60:-.20)+(b?1.16:-.70)*lift+.04*breath;
 const wx=ex+(b?48:45)*cos(angle),wy=ey+(b?48:45)*sin(angle);
 for(const border of [true,false]){
  const color=border?rim:ink;
  line(ax,ay,ex,ey,border?26:24,color);
  line(ex,ey,wx,wy,border?21:18,color);
  c.save();c.translate(wx,wy);c.rotate(angle+.23+.17*sin(dt*3)*talk);
  line(-3,0,9,0,border?19:17,color);
  const spread=.26+.45*lift;
  for(let n=-1;n<=2;n++)line(7,n*2,23-Math.abs(n)*3,n*(3+6*spread),border?6.5:5,color);
  line(3,-3,10,-12-3*lift,border?7:5,color);
  c.restore();
 }
 c.restore();
}
async function render(){
 const plate=await loadImage('06.jpg');
 const bg=createCanvas(width,canvas.height),g=bg.getContext('2d');
 g.scale(scale,scale);g.drawImage(plate,0,0);
 // Reconstruct the occluded tank from its own exposed horizontal band.
 g.drawImage(plate,160,400,256,6,160,407,256,171);
 g.drawImage(plate,100,407,40,120,140,407,20,120);
 g.drawImage(plate,124,527,16,51,124,527,36,51);
 g.drawImage(plate,437,407,20,118,416,407,20,118);
 g.drawImage(plate,438,525,14,53,416,525,36,53);
 g.fillStyle='#250d29aa';for(const y of [452,510])g.fillRect(160,y,256,3);
 g.fillStyle='#ffca87';g.fillRect(125,575,326,3);
 const frames=process.argv[3]?process.argv[3].split(',').map(Number):Array.from({length:7200},(_,i)=>i);
 for(const f of frames){
  const t=f/60,i=scenes.findLastIndex(s=>s.start<=t);
  c.drawImage(bg,0,0);c.save();c.scale(scale,scale);c.lineCap='round';
  for(let k=0;k<70;k++){
   const x=(k*137.51)%576,y=(k*73.12)%245;
   glow(x,y,2.4,'#eff4ff',.45+.43*sin(t*1.7+k));
  }
  for(let k=0;k<28;k++){
   const x=((k*127+4*t)%900)-160;
   c.save();c.translate(x,265+55*sin(k)+5*sin(t*.42+k));c.scale(1,.16);
   glow(0,0,136,'#ffb3b0',.12);c.restore();
  }
  glow(288,211,28,'#ff461e',.75*Math.pow(.5+.5*cos(t*3),6));
  for(let k=0;k<48;k++){
   const x=(k*97.37)%576;
   if(x<130||x>446)glow(x,780+(k*47)%107,3,'#ffd389',.5+.45*sin(k+t*.8));
  }
  for(let k=0;k<11;k++){
   c.save();c.translate((k*95+8*t)%880-150,904+85*sin(k+t*.1));c.scale(1,.32);
   glow(0,0,150,'#ce99b8',.15);c.restore();
  }
  const light=.74+.05*sin(16*t)+.04*sin(8*t)+.06*sin(2*t);
  glow(288,566,129,'#ffbb69',light);
  path('M277 577V550H299V577Z','#4c302e');
  line(281,551,288,542,2);line(288,542,295,551,2);
  c.fillStyle='#ffe6a8';c.fillRect(280,553,16,22);
  glow(288+sin(t*9),565,29,'#fff9bd',light);
  actor(0,t,i,f);actor(1,t,i,f);
  c.restore();
  if(!process.stdout.write(canvas.data()))await once(process.stdout,'drain');
 }
}
render().catch(e=>{console.error(e);process.exitCode=1});
