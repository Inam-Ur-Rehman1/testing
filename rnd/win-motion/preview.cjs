// Two-runner motion study. 3D joints in metres projected onto the track.
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas'),fs=require('node:fs')
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/urw-base35/NimbusSansNarrow-BoldOblique.otf','Sprint')
const w=Number(process.argv[2]||540),h=w*16/9,c=createCanvas(w,h),g=c.getContext('2d'),S=w/540
const {sin,cos,PI,sqrt,exp}=Math, tau=2*PI
let seed=48,rand=()=>((seed=seed*16807%2147483647)/2147483647)
let motes=Array.from({length:180},()=>[rand(),rand(),rand(),rand()])
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),lerp=(a,b,u)=>a+(b-a)*u
const {runner,trackSpeed,stride,mod}=require('./stride.cjs')
function gradient(x,y,X,Y,...cols){let m=g.createLinearGradient(x,y,X,Y);cols.forEach((s,i)=>m.addColorStop(i/(cols.length-1),s));return m}
function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
function disk(x,y,r,color,ry=r){g.beginPath();g.ellipse(x,y,r,ry,0,0,tau);g.fillStyle=color;g.fill()}
function line(x,y,X,Y,color,width=1){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function poly(p,col){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=col;g.fill()}
function halo(x,y,r,rgb,a,scale=1){g.save();g.translate(x,y);g.scale(1,scale);let v=g.createRadialGradient(0,0,0,0,0,r);v.addColorStop(0,'rgba('+rgb+','+a+')');v.addColorStop(1,'rgba('+rgb+',0)');box(-r,-r,2*r,2*r,v);g.restore()}
function stadium(t){
 box(0,0,540,960,gradient(0,0,0,960,'#060a15','#101a30','#294264','#121e34','#060912'))
 halo(320,393,385,'66,137,204',.45)
 for(let side of [-1,1]){
   let x=270+side*235,y=202
   poly([[x-46,y],[x+45,y],[x-side*75+175,697],[x-side*75-175,697]],gradient(0,290,0,668,'#d7f5ff30','#8fdcff00'))
   g.save();g.translate(x,y);g.rotate(side*.2);box(-52,-26,104,54,'#152031')
   for(let row=0;row<3;row++)for(let i=-3;i<=3;i++)box(i*14-5,row*15-18,10,9,'#e1f9ff')
   halo(0,0,104,'118,213,255',.68,.89);g.restore()
 }
 for(let i=0;i<4;i++){
   let y=243+i*38
   box(0,y,540,39,'#0b1424');box(0,y,540,2,'#6c96b8')
   for(let j=0;j<180;j++){let [a,b,z,v]=motes[(j+i*31)%180],x=mod(a*610-t*(79+i*23),610)-40
    if(z>.54)line(x,y+4+30*b,x+z*6,y+4+30*b,v>.75?'#ffc468aa':v>.36?'#77bcdf85':'#ddebffc0',.7+1.6*z)}
 }
 box(0,391,540,54,'#0e192b')
 for(let j=0;j<12;j++){let x=mod(j*69-330*t,828)-74
    poly([[x,399],[x+44,399],[x+31,422],[x-13,422]],j%3===0?'#ffae41':'#304865')}
 box(0,430,540,3,'#abecff');halo(265,430,490,'25,157,250',.36,.08)
 box(0,439,540,530,gradient(0,439,0,960,'#223950','#14273b','#060f1f','#050811'))
 for(let [y,h] of [[452,2],[555,3],[691,4],[880,7]]){
   box(0,y,540,h,'#a5c4d0a1')
   let x=mod(30-t*(trackSpeed(y)),825)-105
   poly([[x,y+4],[x+17,y+4],[x+6,y+32],[x-11,y+32]],'#c6e2e585')
 }
 for(let [a,b,z,v] of motes)box(mod(a*660-t*(trackSpeed(447+506*b)),660)-110,447+506*b,90*z,.35+v,'#95cbf522')
 for(let [a,b,z,v] of motes.slice(0,53))disk(mod(670*a-t*105*z,670)-65,240+390*b-23*sin(t+a*7),.3+v*1.1,'#ffe7bc88')
}
function type(t){
 g.save();g.translate(27,-25);g.scale(.90,.9);g.textAlign='center';g.font='63px Sprint';g.fillStyle='#f4fbff';g.fillText('I NEED TO',267,143)
 g.font='italic 900 144px Sprint';g.fillStyle='#090f1e';g.fillText('WIN',270,262)
 g.font='144px Sprint';g.fillStyle=gradient(0,151,0,260,'#ffec93','#ffb525','#ff7520');g.fillText('WIN',267,257)
 for(let i=0;i<3;i++)for(let s of [-1,1]){let x=270+s*(122+6*i),y=201+i*10;box(x+(s<0?-39:0),y,39,3,gradient(x,y,x+s*40,y,'#ffb439','#f4841300'))}
 g.restore()
}
const near={y:830,z:0,c:'#ff9c17',hi:'#ffdf65',rgb:'255,118,18',low:'#c94705'}
const far={y:516,z:1.12,c:'#07dfec',hi:'#9cfcff',rgb:'0,217,255',low:'#007cb0'}
function pose(t,front){
 const a=front?near:far, {push,x,cycles}=runner(t,front)
 const phase=mod(cycles,1),lean=(front?.43:.34)+.08*sin(push*PI)
 const lift=.056*cos(4*PI*(phase-.202)),hip=[0,.88+lift,a.z],shoulder=[.455*sin(lean),hip[1]+.455*cos(lean),a.z]
 const head=[shoulder[0]+.107,shoulder[1]+.261,a.z],legs=[],arms=[]
 for(let sign of [-1,1]){
   let u=mod(phase+(sign===1?0:.5),1),z=a.z+sign*.082
   // Stance, toe-off, heel recovery, forward drive, pre-contact.
   let knots=[[0,.237,.066,0],[.075,-.071,.066,0],[.161,-.416,.121,-.35],[.232,-.634,.36,-.94],[.331,-.59,.626,-1.15],[.45,-.388,.642,-1.29],[.59,-.094,.492,-1.03],[.735,.319,.42,-.67],[.833,.529,.28,-.31],[.921,.491,.137,.02],[1,.237,.066,0]]
   let j=knots.findIndex(k=>k[0]>u)-1,p=knots[j],q=knots[j+1],v=(u-p[0])/(q[0]-p[0])
   function val(i){let prev=knots[j-1]||knots[9],next=knots[j+2]||knots[1]
    return lerp(p[i],q[i],ease(v))+.5*v*(1-v)*((1-v)*(q[i]-prev[i])-v*(next[i]-p[i]))}
   // Keep the sole planted against lane markings until toe-off.
   const ankleX=.237-stride*(u>.9?u-1:u)
   const lock=1-ease((u-.11)/.084)+ease((u-.937)/.063)
   const angle=val(3)*(1-ease((u-.94)/.06))
   const ground=.063*cos(angle)+Math.max(-.16*sin(angle),.059*sin(angle))
   const heel=Math.max(ground,lerp(val(2),.063,lock))
   let foot=[lerp(val(1),ankleX,lock),heel,z],dx=foot[0],dy=foot[1]-hip[1],dist=Math.hypot(dx,dy),k=sqrt(Math.max(.0004,.475**2-dist**2/4))/dist
   legs.push([hip,[dx*.5-dy*k,hip[1]+dy*.5+dx*k,z],foot,angle])
   let swing=sin(tau*(u-.018)),s=[shoulder[0]+swing*.036,shoulder[1],a.z+sign*.087]
   let elbow=[s[0]+.326*sin(.04+swing*1.19),s[1]-.326*cos(.04+swing*1.19),s[2]],th=1.36+swing*1.05
   let hand=[elbow[0]+.323*sin(th),elbow[1]-.323*cos(th),s[2]+.024*sign]
   arms.push([s,elbow,hand])
 }
 const project=([X,Y,Z])=>{let d=5.4+Z,sc=947/d;return [270+((x-270)*(5.4+a.z)/947+X)*sc,434+(a.y-434)*(5.4+a.z)/d-Y*sc,sc]}
 return {a,project,hip,shoulder,head,legs,arms,x}
}
function athlete(t,front,shadow=false){
 const {a,project:P,hip,shoulder,head,legs,arms,x}=pose(t,front),sc=P(hip)[2],y=a.y
 if(shadow){
  halo(x,y,sc*.84,'0,0,0',.93,.105);halo(x,y+3,sc*.67,a.rgb,.23,.05)
  for(let leg of legs){
   let [u,v]=P(leg[2]),power=clamp(1-(leg[2][1]-.063)*4)
   halo(u+sc*.04,P([0,0,leg[2][2]])[1],sc*.24,'0,0,0',power*.8,.17)
   for(let i=0;i<10;i++){let b=motes[i],f=mod(runner(t,front).cycles+(leg===legs[1]?0:.5)-.15,1)*4
    if(f<1){let ex=x-sc*(.38+f*(.49+b[0])),ey=y-sc*(f*(1-f)*b[1]*.58)
     g.globalAlpha=(1-f)*.93;line(ex,ey,ex+3+b[2]*7,ey-2,a.hi,1+b[3]);g.globalAlpha=1}}
  }
  return
 }
 let [sx,sy]=P(shoulder),[hx,hy]=P(head),[bx,by]=P(hip)
 halo(hx-10,hy,sc*.54,a.rgb,.15)
 g.lineCap='round';g.lineJoin='round'
 function limb(U,V,r,back=false,col=false){
  let [x,y]=P(U),[X,Y]=P(V),d=Math.hypot(X-x,Y-y)||1,r0=r*sc,n=(Y-y)/d*r0/2,m=(x-X)/d*r0/2
  let grad=gradient(x-n,y-m,x+n,y+m,...(col?[a.low,a.c,a.hi]:back?['#47439e','#839eb3','#acc8d2']:['#91abc0','#e2eff5','#ffffff']))
  line(x,y,X,Y,'#071023',r0+sc*.025);line(x,y,X,Y,grad,r0)
 }
 function leg(i){let [b,n,p,ang]=legs[i];limb(b,n,.074,!i);limb(n,p,.068,!i)
   let [u,v]=P(p);g.save();g.translate(u,v);g.rotate(-ang);g.scale(sc,sc)
   g.beginPath();g.roundRect(-.059,-.043,.219,.106,.044);g.fillStyle=i?'#f6fcff':'#9cbbd0';g.strokeStyle='#0a172a';g.lineWidth=.022;g.stroke();g.fill()
   line(-.037,.042,.135,.042,a.c,.035);line(.018,-.022,.048,.002,a.low,.016);g.restore()
 }
 function arm(i){let [s,e,p]=arms[i];limb(s,e,.063,!i);limb(e,p,.061,!i)
  let [u,v]=P(p),f=i?'#fff':'#b4ccdb'
  disk(u,v,.046*sc,f)
  limb(e.map((val,j)=>lerp(val,p[j],.67)),e.map((val,j)=>lerp(val,p[j],.78)),.077,!i,true)
 }
 leg(0);arm(0);leg(1);limb(hip,shoulder,.095);limb(shoulder,head,.069)
 // Headband tails follow acceleration and ripple in the stride.
 for(let k=0;k<2;k++){
   let tail=[],len=.37+.13*k
   for(let j=0;j<=14;j++){let f=j/14;tail.push([hx-sc*(.14+len*f),hy+sc*(-.03+f*(k?.085:-.032)+.034*sin(18*t-6*f+k)*f)])}
   let edge=tail.map(([x,y],j)=>[x,y+sc*(.046-.022*j/14)]).reverse()
   poly(tail.concat(edge),k?a.c:a.low)
 }
 let r=.177*sc,grad=g.createRadialGradient(hx+r*.34,hy-r*.6,0,hx,hy,r)
 grad.addColorStop(0,'white');grad.addColorStop(.62,'#f2fcff');grad.addColorStop(.87,'#d3e2ef');grad.addColorStop(1,'#90acbf')
 disk(hx,hy,r+sc*.013,'#071327');disk(hx,hy,r,grad)
 g.save();g.translate(hx,hy);g.rotate(.145+.03*sin(12*t));g.beginPath();g.arc(0,0,r,0,tau);g.clip()
 box(-r,-r*.53,r*2,r*.347,gradient(-r,0,r,0,a.low,a.c,a.hi))
 box(-r,-r*.225,r*2,r*.052,a.low)
 line(r*.47,.006*r,r*.884,.12*r,'#111e2e',.115*r)
 disk(r*.73,.195*r,.068*r,'#102337',.119*r)
 g.restore()
 arm(1)
}
function draw(t){
 g.setTransform(S,0,0,S,0,0);g.lineCap='butt'
 stadium(t);athlete(t,false,true);athlete(t,true,true);athlete(t,false);athlete(t,true)
 let vignette=g.createRadialGradient(270,501,226,270,500,560)
 vignette.addColorStop(0,'#050b1800');vignette.addColorStop(1,'#01051799');box(0,0,540,960,vignette)
 type(t)
}
async function run(){
 if(process.argv[3]==='movie'){
  for(let i=0;i<240;i++){draw(i/60);if(!process.stdout.write(c.data()))await new Promise(r=>process.stdout.once('drain',r))}
 }else{for(let k of process.argv.slice(3)){draw(+k);fs.writeFileSync('/tmp/win-'+k+'.png',c.toBuffer('image/png'))}}
}
if(require.main===module)run()
module.exports={pose}
