const {cam}=require('./raster.cjs')
const {world:p,group,box,ball,rod,arc,ring,tag,shade,body,person,hinge,C,state,lamp,sin,cos,PI,tau,add,mix,ramp,clamp}=require('./geom.cjs')
const {bike,rider}=require('./racers.cjs')
function camera(x,y,z,h,yaw=0,pitch=.15){
 let d=h*2.005
 cam.position.set(x+sin(yaw)*d*cos(pitch),y+d*sin(pitch),z+cos(yaw)*d*cos(pitch))
 cam.lookAt(x,y,z)
}
const mod=(x,m)=>x-m*Math.floor(x/m),rand=i=>mod(19348*sin(i*41.353),1)
function street(t,v,rain){
 let rear=t>=26&&t<28
 for(let j=-4;j<4;j++){
   box(p,rain?0x1c3549:0x23384e,j*5+2.5,-.055,0,5.002,.106,9).flat=true
   for(let i of [-1,1]){
    let x=j*5+2.5-mod(v,5)
    box(p,C.white,x,0,i*2.89,5.002,.004,.063)
    box(p,rain?C.gold:0xb4cbd4,x,.002,i*1.93,2,.006,.053)
    if(rear||i<0){
     box(p,0x101e35,x,.38,i*3.27,5,.76,.05).flat=true
     for(let k=0;k<5;k++){
      let x0=x-2+k
      box(p,C.steel,x0,.395,i*3.22,.031,.79,.035)
      box(p,k%2?C.orange:C.steel,x0,.22,i*3.17,.47,.186,.02).rotation.z=.38
     }
     for(let y of [.05,.73,.83])box(p,C.steel,x,y,i*3.22,5,.037,.04)
    }
   }
 }
 for(let j=-4;j<=5;j++){
   let x=j*4-mod(v,4)
   for(let i of rear?[-1,1]:[-1]){
    rod(p,0x557790,[x,0,i*3.48],[x,3.79,i*3.48],.041)
    rod(p,C.steel,[x,3.79,i*3.48],[x,3.79,i*2.68],.037)
    box(p,C.shoe,x,3.73,i*2.65,.57,.22,.3)
    for(let n=-1;n<2;n++)lamp(p,x+.16*n,3.65,i*2.49,rain?0xffcd78:0xc2ffff,.076)
    if(!rain){
     for(let u=0;u<14;u++){
       let d=x+u*.29,f=rand(u*31+2),z=i*(3.9+.72*f)
       lamp(p,d,.79+rand(u*18+6)*.93+.054*sin(t*7+u),z,f>.7?0xffc867:f>.4?0xe2fcff:0x609bcb,.014+.019*f)
     }
    }
   }
   if(!rain){
    rod(p,0x9daabb,[x,2.43,-3.51],[x+4,2.43,-3.51],.009)
    for(let k=0;k<10;k++){
      let m=box(p,[C.orange,C.white,C.turq][k%3],x+.15+k*.4,2.37,-3.5,.195,.192,.011)
      m.rotation.z=.785;m.rotation.y=.35*sin(t*5+k)
    }
   }
 }
 for(let j=-7;j<=8;j++){
  let x=2.2*j-mod(v*.32,2.2),h=3.2+2.6*rand(j+4-Math.floor(v*.32/2.2))
  box(p,0x122640,x,h/2,-8,2.16,h,.96).flat=true
  for(let i=0;i<6;i++)for(let k=0;k<3;k++){
   let f=rand(i*21+k*15+j-Math.floor(v*.32/2.2))
   if(f>.44)box(p,f>.86?0x93775c:0x29597a,x-.6+k*.59,h-.36-i*.43,-7.49,.22,.121,.012).flat=true
  }
 }
 for(let i=0;i<90;i++){
  const x=mod(rand(i+73)*13-v,13)-6.5,z=rand(i+11)*6-3
  box(p,rain?0x55839c:0x394e62,x,.0001,z,.023+.22*rand(i+14),.001,.005).flat=true
 }
 if(t>31.6&&t<34.5){
  let x=.88+(33.2-t)*7.6
  for(let k=-15;k<=15;k++)for(let j=0;j<4;j++)box(p,(k+j)%2?0xfcffff:0x08122a,x-j*.21,.005,k*.21,.21,.006,.21).flat=true
  box(p,0xe64626,x-.318,1.5,-3,.46,3,.34)
  tag(p,'FINISH',x-.318,1.5,-2.8,1.33,.445,'#ef3923')
 }
}
function sprint(t){
 let rain=t>=21&&t<24,phase=-tau*(t<6?1.61*t:t<30?1.83*(t-24):10.98+1.94*(t-30))
 let dx=t<6?.19+.13*sin(t*4)+3.88*ramp(t,2,3.46):t<26?4:t<28?3.31-1.58*ramp(t,26,28):1.73*(1-ramp(t,28,30.16))+.101*sin(t*5)-1.35*ramp(t,31.9,33.58)
 let rear=t>=26&&t<28
 let sep=t<6?1.63*(1-ramp(t,3.2,3.5)):t>=26?1.63:0
 street(t,t<6?t*7.7:t<24?(t-24)*6:(t-24)*7.6,rain)
 rider(p,t,rain?'hood':'hero',0,sep/2,phase,{roll:.061*sin(-phase)})
 if(t<3.5||t>=26)rider(p,t,'rival',dx,-sep/2,phase+1.2,{roll:.054*cos(phase)})
 if(t<2.9)camera(.126+.51*ramp(t,2,2.9),1.014,0,4.66+.14*sin(t*1.5),-.25+.16*t,.55)
 else if(t<6){
   let k=ramp(t,3.05,5.94)
   camera(.08+.282*k,.87+.52*k,.815*(1-ramp(t,3.2,3.5)),3.75-2.24*k,.31+.14*k,.18-.16*k)
 }else if(t<26){
   let k=ramp(t,21,23.9),u=ramp(t,24,26)
   camera(.06+.163*k-.1*u,.88+.225*k,0,3.87-1.14*k+.78*u,.28-.4*k+.48*u,.12+.09*k)
 }else if(rear)camera(1.32,.883,0,5.07,-1.39+.083*(t-26),.31)
 else if(t<32.72)camera(.49*dx,.845,0,4.32+2.63*ramp(dx,.3,1.7),.24-.122*(t-28),.51+.13*sin(t*2))
 else camera(.43*dx,.711,0,5.97,-.053,.81)
}
function after(t){
 const u=clamp((t-34)*1.15),fall=ramp(t,34,34.91),rise=ramp(t,37.94,38.95),up=ramp(t,35.94,36.39)-ramp(t,36.97,37.54)
 street(t,76+3.42*(2*u-u*u),false)
 if(t<37.4){
  let g=group(p,1.29*fall+.23*ramp(t,34.91,35.36),.04*fall,.815-.7*fall);g.rotation.x=-1.54*fall
  bike(g,-tau*(1.94*4+10.98+1.94*(t-34)))
 }
 if(t<39){
  let down=fall-rise
  let g=group(p,-.16+.26*fall-.16*sin(PI*rise),1.04-.896*fall+.737*rise,.815-.36*fall)
  g.rotation.z=-1.03+2.60*fall-1.57*rise
  let S=[0,.48,0],skull=[.018,.739,0],legs=[],arms=[]
  for(let i=0;i<2;i++){
   let s=i?1:-1
   let a=-tau*(1.94*4+10.98)+PI*i
   let f=[.165*cos(a)+.12,.165*sin(a)-.64,s*.119]
   let x=f[0]*cos(1.03)-f[1]*sin(1.03),y=f[1]*cos(1.03)+f[0]*sin(1.03)
   let foot=mix(mix([x,y,f[2]],[-.034,-.807,s*.13],fall),[.093*s,-.813,.096*s],rise)
   if(fall===1){
    let a=g.rotation.z,dx=.808*(1-rise)+.106*s*rise+.064*sin(rise*PI),dy=.057-g.position.y
    foot=[dx*cos(a)+dy*sin(a),-dx*sin(a)+dy*cos(a),s*.119]
   }
   let wrist=mix(mix([.435,.568,s*.182],[i?up*.61+.027:0,.039+.36*up*i,s*.25],fall),[.183,-.055,s*.145],rise)
   if(i===0&&rise>0)wrist[0]-=.36*sin(PI*rise)
   legs.push([hinge([0,0,s*.061],foot,.416,1),foot]);arms.push([hinge([0,.48,s*.101],wrist,.307,1),wrist])
  }
  body(g,{role:'hero',t,hip:[0,0,0],shoulder:S,skull,legs,arms,bike:true,mood:t<36?'eyes':'happy',tilt:-.07})
  shade(p,g.position.x,.49,.511+.374*down,.233)
  camera(.02+.094*down,.856-.363*down,.562,4.48+.21*down-.42*rise,.13+.067*sin(t*1.77),.215+.015*down)
  for(let j=0;j<24;j++){
   let a=rand(j+185),b=sin(14*t+17*j)
   lamp(p,a*4-2,.9+.81*rand(j*7+1),-2.97,b>.33?0xfcffff:0x71a5d7,.022+.018*b)
  }
 }else if(t<41){
  let progress=ramp(t,38.98,41.2),x=.611-.955*progress
  for(let i of [0,1]){
    let a=x+.736*i,z=.07-.34*i
    person(p,t,i?'mom':'dad',a,z,-1,{walk:.68,phase:t*10+i,mood:'happy',turn:-.08})
    shade(p,a,z,.23,.143)
  }
  camera(.354,.982,0,3.93-.64*progress,-.08,.062)
 }else{
  let k=ramp(t,41,41.49)
  for(let i of [0,1]){
   let dir=i?-1:1,x=dir*(-.637+.441*k)
   person(p,t,i?'dad':'hero',x,i?-.11:.11,dir,{walk:.37*(1-k),hands:[[dir*.432,1.39,-.19],[dir*.431,1.17,.193]],mood:'happy',tilt:dir*.13})
   shade(p,x,0,.255,.176)
  }
  camera(0,1.144,0,3.34-.886*k,.099,.08)
 }
}
module.exports={sprint,after,camera,rand,mod}
