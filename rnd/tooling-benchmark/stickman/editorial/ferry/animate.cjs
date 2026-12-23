// Profile rig from Contact. World units are 576 x 1024.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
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
 c.rotate(.03*breath+.12*nod+talk*(.075*syllable-.04)-.11*pulse(t-83,3));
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
function band(top,bottom,colors){
 const g=c.createLinearGradient(0,top,0,bottom);
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
 c.fillStyle=g;c.fillRect(0,top,576,bottom-top);
}
function disc(x,y,r,fill){
 c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
}
const noise=i=>Math.abs(sin(i*917.14)*817.9)%1;
function harbour(t){
 band(0,465,['#070d28','#21315a','#57678c','#cf8592','#ffd29a']);
 for(let i=1;i<96;i++)disc(noise(i)*576,noise(i+313)*264,.3+noise(i+93),'rgba(250,246,220,'+(.4+.32*sin(t+i))+')');
 glow(344,243,167,'#ffdeb2',.45);
 disc(344,243,47,'#fff0c9');
 for(let i=0;i<27;i++){
  c.save();c.translate(((i*97+t*4)%930)-170,182+130*noise(i+8));c.scale(1,.11);
  glow(0,0,160,'#f3b6ae',.33);c.restore();
 }
 for(let k=0;k<3;k++){
  const x=((t*10+k*29)%730)-60,y=288+12*sin(t*.6+k)+k*9;
  const tip=5*sin(6*t+k);
  line(x-9,y+tip,x,y+3,1.6,'#382841');line(x,y+3,x+8,y+tip,1.6,'#382841');
 }
 path('M0 279L72 315L118 310L223 362L321 373L426 316L482 321L576 260V460H0Z','#956780');
 path('M0 334Q115 340 219 411L397 367L480 355L576 320V465H0Z','#593f62');
 for(let j=0;j<62;j++){
  const x=j*10,y=432-47*noise(j);
  c.fillStyle='#393453';c.fillRect(x,y,13,465-y);
  disc(x+4,y+6,1.4,'#ffc486');glow(x+4,y+6,8,'#ffb472',.45+.2*sin(t+j));
 }
 // Across the channel, the light sweeps out over the empty crossing.
 path('M457 427L465 311H480L489 427Z M459 319H486V310H459Z M458 302L473 288L487 302Z','#292342');
 disc(473,306,6,'#ffe7a6');
 const beam=350*sin(.47*t);
 path('M473 306l'+beam+' -34v66Z','#fff1b322');
 glow(473,306,34,'#ffdb92',.9-.6*Math.abs(beam/350));
 band(452,1024,['#ffbc92','#926585','#474c76','#172943','#080e29']);
 for(let j=1;j<490;j++){
  const d=noise(j),y=453+570*d;
  const x=(noise(j+500)*700+9*sin(t*1.7+j))%700-60;
  const reflection=Math.abs(x-344)<(21+80*d)*noise(j+100);
  line(x,y,x+3+noise(j+99)*(12+55*d),y,.7+2*d,
   reflection?'#ffdda498':j%2?'#120d303b':'#fff0d32b');
 }
 // Timber piles and their broken reflections.
 for(const x of [77,499]){
  for(let i=0;i<37;i++){
   const y=783+i*7,dx=8*sin(t*2+i)+i*.38*sin(t+i);
   line(x-11+dx,y,x+11+dx,y,6,'#100b2377');
  }
  line(x,565,x,780,26);line(x+10,592,x+10,771,2,'#e88c63');
  line(x,699,288,588,17);
  for(let j=0;j<4;j++)line(x-14,607+j*5,x+14,605+j*5,4,'#584055');
 }
 for(let k=0;k<2;k++){
  const x=63+450*k;
  line(x,572,x,445,9);disc(x,445,6,ink);
  c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.moveTo(x,464);
  c.quadraticCurveTo(x+(k?39:-39),526,k?600:-24,465);c.stroke();
 }
 c.fillStyle=ink;c.fillRect(0,578,576,22);line(0,578,576,578,2,rim);
 for(let j=0;j<46;j++){
  const y=605+j*7,x=287+(5+j)*sin(j*6.85+t*.9);
  line(x-9,y,x+10,y,2,'#ffc97d55');
 }
 const flame=.83+.04*sin(15*t)+.05*sin(t*6);
 glow(288,560,119,'#ffd498',flame);
 path('M277 577V550H299V577Z');line(280,550,288,541,2);line(288,541,296,550,2);
 c.fillStyle='#ffe5a0';c.fillRect(280,553,16,22);glow(288,565,38,'#fff7c8',flame);
 // A folded ticket drifts with the current, surfacing on the last line.
 c.save();c.translate(-49+3.41*t,866+5*sin(t*2));c.rotate(.07*sin(t*2+.8));
 path('M-38 -13L0 1L39 -14L24 7H-23Z','#edb482');
 path('M-18 -6L1 -29L21 -6L0 1Z','#fff1cd');path('M1 -29L21 -6L0 1Z','#d39172');
 line(-38,10,37,10,2,'#ffda9977');c.restore();
}
async function render(){
 const frames=process.argv[3]?process.argv[3].split(',').map(Number):Array.from({length:7200},(_,i)=>i);
 for(const f of frames){
  const t=f/60,i=scenes.findLastIndex(s=>s.start<=t);
  c.save();c.scale(scale,scale);c.lineCap='round';harbour(t);
  actor(0,t,i,f);actor(1,t,i,f);c.restore();
  if(!process.stdout.write(canvas.data()))await once(process.stdout,'drain');
 }
}
render().catch(e=>{console.error(e);process.exitCode=1});
