const {T,world}=require('./raster.cjs'),{createCanvas}=require('@napi-rs/canvas');
const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,20,14),small=new T.SphereGeometry(1,10,7),plane=new T.PlaneGeometry(1,1),tube=new T.CylinderGeometry(1,1,1,14),cache=new Map();
function group(p,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function mesh(p,g,c,x,y,z,w=1,h=1,d=1){let o=new T.Mesh(g,material);o.col=c;o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o}
const material=new T.MeshBasicMaterial();
function box(p,c,x,y,z,w,h,d){return mesh(p,cube,c,x,y,z,w,h,d)}
function ball(p,c,x,y,z,w,h,d,low=false){return mesh(p,low?small:orb,c,x,y,z,w,h,d)}
function rod(p,c,a,b,r){let u=V(...a),v=V(...b),m=u.clone().lerp(v,.5),o=mesh(p,tube,c,m.x,m.y,m.z,r,u.distanceTo(v),r);o.quaternion.setFromUnitVectors(up,v.sub(u).normalize());return o}
function arc(p,c,points,r){for(let i=1;i<points.length;i++){rod(p,c,points[i-1],points[i],r);if(i+1<points.length)ball(p,c,...points[i],r,r,r,true)}}
const {sin,cos,PI,sqrt,hypot}=Math,tau=2*PI,clamp=u=>Math.min(1,Math.max(0,u)),E=u=>(u=clamp(u),u*u*(3-2*u)),ramp=(t,a,b)=>E((t-a)/(b-a)),mix=(a,b,u)=>a.map((n,i)=>n+(b[i]-n)*u),add=(a,x,y,z=0)=>[a[0]+x,a[1]+y,a[2]+z];
const C={white:0xe7f3ff,ink:0x0c1429,shoe:0x192942,orange:0xff9324,turq:0x00deed,red:0xf6421a,blue:0x2c6992,steel:0x91b5c7,gold:0xffcb56,dad:0x8698a4,mom:0xb45357,hood:0x33476b};
const hoops={};
function ring(p,c,x,y,z,r,d){let k=Math.round(r/d*10);let g=hoops[k]??=new T.TorusGeometry(1,d/r,6,44);return mesh(p,g,c,x,y,z,r,r,r)}
function tag(p,txt,x,y,z,w,h,col='#152338',fg='#fff7d8'){
 let key=txt+col+fg+w,hp=cache.get(key)
 if(!hp){const b=createCanvas(360,Math.round(360*h/w)),ctx=b.getContext('2d');ctx.fillStyle=col;ctx.fillRect(0,0,b.width,b.height);ctx.font='bold '+Math.round(.78*b.height)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;ctx.fillText(txt,180,b.height*.48,342);hp=ctx.getImageData(0,0,b.width,b.height);cache.set(key,hp)}
 let m=mesh(p,plane,0xffffff,x,y,z,w,h,1);m.tex=hp;return m
}
function shade(p,x,z,rx,rz){for(let i=0;i<3;i++)ball(p,[0x202435,0x111728,0x080e1e][i],x,.001+i*.001,z,rx*(1-i*.21),.004,rz*(1-i*.2),true).flat=true}
function hinge(a,b,len,sign){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy)||.01,k=sign*sqrt(Math.max(.0002,len*len-(d*d+(a[2]-b[2])**2)*.25))/d
 return add(mix(a,b,.5),-dy*k,dx*k)
}
function limb(p,a,b,col,d=.041){rod(p,col,a,b,d);ball(p,col,...b,d,d,d,true)}
const state={cast:[],lights:[],contacts:[]}
function lamp(p,x,y,z,color,size){let m=ball(p,color,x,y,z,size,size,size,true);m.flat=true;state.lights.push([m,size,color])}
function helmet(p,rival){
 const c=rival?C.turq:C.orange
 ball(p,C.ink,0,.089,0,.241,.153,.226);ball(p,c,0,.107,0,.234,.142,.219)
 for(let i=-1;i<=1;i++)ball(p,C.ink,-.01,.242-.022*i*i,i*.115,.129,.013,.029,true)
 box(p,C.ink,.179,.07,0,.197,.032,.38)
}
function head(p,at,role,dir,tilt,t,hatted=false,mood='focus',wind=0){
 let a=group(p,...at);a.rotation.z=tilt
 let hero=role==='hero'||role==='child'||role==='hood',rival=role==='rival',col=hero?C.orange:C.turq
 ball(a,C.white,0,0,0,.201,.207,.196)
 let blink=(t*1.19+at[0]*.3)%2.8;let close=mood==='eyes'||(blink>.61&&blink<.716)
 let face=group(a);face.rotation.y=dir*.61
 for(let i of [-1,1]){
   ball(face,C.ink,i*.073,-.016,.182,.015,close?.006:.036,.012,true)
   if(mood==='focus'||mood==='sad')rod(face,C.ink,[i*.033,.021,.197],[i*.111,mood==='focus'?.059:.002,.16],.011)
 }
 if(mood==='happy'||mood==='sad')arc(face,C.ink,[[-.05,-.071,.178],[0,mood==='happy'?-.096:-.052,.184],[.05,-.071,.178]],.008)
 if(hero||rival){
   ball(a,col,0,.086,0,.201,.05,.198)
   for(let i of [0,1]){let q=[-.18*dir,.083,0];for(let k=1;k<5;k++){const next=[-dir*(.18+k*(.036+.037*wind)),.08-k*.026*(1-wind)+(.012+i*.009)*sin(t*15-k*.9+i)-i*.025,.04*i];rod(a,col,q,next,.014);q=next}}
   if(hatted)helmet(a,rival)
   if(role==='hood')ball(a,C.hood,-.069,.012,-.034,.211,.227,.211)
 }else if(role==='dad'||role==='buyer'){
   const hat=role==='dad'?0x435c7d:0x49375a;ball(a,hat,0,.101,0,.204,.129,.2);ball(a,hat,dir*.13,.063,.035,.168,.026,.18)
 }else if(role==='mom'){
   ball(a,0x502b35,-dir*.046,.114,-.038,.201,.126,.198)
   ball(a,0x422334,-dir*.163,.218,-.07,.11,.11,.112)
 }
 return a
}
function body(p,o){
 let {role,t,hip,shoulder:S,skull,legs,arms,dir=1,mood='focus',tilt=0,hat=false,wind=0}=o
 state.cast.push(role)
 const c=({rival:C.turq,hero:0xcd632c,hood:C.hood,dad:C.dad,mom:C.mom,child:C.orange,buyer:0x59604a})[role]
 const accent=role==='rival'?C.turq:role==='dad'?C.steel:role==='mom'?0xffe2a2:C.orange
 const riding=!!o.bike
 for(let i=0;i<2;i++){
  let [k,foot]=legs[i],joint=add(hip,0,0,i?.063:-.063)
  limb(p,joint,k,riding||role==='dad'?C.shoe:C.white,.051);limb(p,k,foot,role==='dad'?C.dad:C.white,.039)
  let shoe=add(foot,dir*.041,-.011)
  ball(p,C.shoe,...shoe,.102,.048,.06);box(p,accent,shoe[0],shoe[1]-.031,shoe[2],.175,.019,.114)
  let [el,wrist]=arms[i],arm=add(S,0,0,i?.101:-.101)
  limb(p,arm,el,c,.046);limb(p,el,wrist,C.white,.035);rod(p,accent,mix(el,wrist,.74),mix(el,wrist,.9),.042)
  ball(p,riding?C.ink:C.white,...wrist,.055,.061,.055)
 }
 limb(p,hip,S,c,.114);ball(p,C.ink,...hip,.113,.107,.121)
 rod(p,accent,mix(hip,S,.63),mix(hip,S,.72),.119)
 if(role==='hero')for(let u of [.24,.42,.83])ball(p,0x9b452a,...add(mix(hip,S,u),-.026,0,.11),.025,.014,.008,true)
 if(role==='mom'){box(p,0xffdfae,...add(hip,0,.017,.085),.272,.39,.073);box(p,0xffbc76,...add(hip,0,.006,.129),.195,.091,.018)}
 limb(p,S,skull,C.white,.045);head(p,skull,role,dir,tilt,t,hat,mood,wind)
}
function person(p,t,role,x,z,dir,o={}){
 let m=group(p,x,o.y||0,z),s=o.scale||(role==='child'?.68:role==='mom'?.94:1)
 m.scale.setScalar(s);m.rotation.y=o.turn||0;m.rotation.z=o.rotate||0
 let step=o.walk||0,phase=o.phase??t*10,H=[0,o.hip??.86,0],lean=o.lean||0,S=add(H,lean,.466-.58*lean*lean+.006*sin(t*5)),skull=add(S,dir*.033+lean*.25,.263)
 let legs=[],arms=[]
 for(let i=0;i<2;i++){
   let side=i?1:-1,u=phase+i*PI,f=o.feet?.[i]||[dir*(side*.1+step*.235*sin(u)),.056+step*.125*Math.max(0,cos(u)),side*.092]
   legs.push([o.knees?.[i]||hinge(add(H,0,0,side*.063),f,.418,dir),f])
   let a=add(S,0,0,side*.1),w=o.hands?.[i]||add(a,dir*(.064+side*.105-.27*step*sin(u)),-.559+.029*sin(t*4+i),side*.045)
   arms.push([o.elbows?.[i]||hinge(a,w,.303,-dir),w])
 }
 body(m,{t,role,hip:H,shoulder:S,skull,legs,arms,dir,mood:o.mood||'calm',tilt:o.tilt||0,hat:false})
 return m
}
module.exports={T,world,V,add,mix,E,ramp,clamp,group,mesh,box,ball,rod,arc,ring,tag,shade,limb,body,head,helmet,person,hinge,C,state,lamp,sin,cos,PI,tau}
