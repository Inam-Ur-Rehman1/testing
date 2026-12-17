const {group,box,ball,rod,arc,ring,tag,shade,limb,body,helmet,hinge,C,state,sin,cos,PI,tau,add,mix,ramp}=require('./geom.cjs')
function wheel(p,x,r,angle,col,motor=false){
 const g=group(p,x,r,0);g.rotation.z=angle
 ring(g,0x090f19,0,0,0,r*.934,r*(motor?.154:.069))
 ring(g,col,0,0,0,r*.847,.011)
 ring(g,C.steel,0,0,0,r*.884,.005)
 for(let i=0;i<7;i++){
   let a=i*PI/7,u=[.853*r*cos(a),.853*r*sin(a),0];rod(g,motor?C.steel:0x8299b0,u,u.map(v=>-v),motor?.011:.003)
 }
 ball(g,C.steel,0,0,0,.044,.044,.076,true)
 rod(g,C.white,[0,-r*.88,0],[.075,-r*.867,0],.008)
 return g
}
function pedal(i,a){return [.165*cos(a+PI*i),.326+.165*sin(a+PI*i),i?.123:-.123]}
function bike(p,a=0,rival=false,broken=false,gift=false){
 const c=rival?C.white:0xff541b,d=rival?C.turq:C.orange
 const h=[.44,.815,0],b=[0,.326,0],f=[.545,.334,0],r=[-.54,.334,0],s=[-.166,.875,0]
 wheel(p,-.54,.334,a*2.34,d)
 let front=wheel(p,.545,.334,a*2.34,d)
 if(broken){front.position.set(.69,.038,.34);front.rotation.x=PI/2}
 for(let i of [-1,1]){
   let j=add(r,0,0,.055*i)
   rod(p,c,s,j,.013);rod(p,c,b,j,.015);rod(p,c,h,add(f,0,0,i*.055),.021)
   arc(p,C.ink,[[.47,.947,i*.17],[.571,.95,i*.18],[.604,.861,i*.179],[.57,.793,i*.17],[.45,.78,i*.17]],.017)
 }
 rod(p,c,h,b,.034);rod(p,c,h,s,.028);rod(p,c,b,s,.026)
 rod(p,d,mix(h,b,.25),mix(h,b,.45),.036)
 rod(p,C.ink,s,[-.195,.958,0],.02);rod(p,C.ink,h,[.42,.953,0],.018)
 rod(p,C.ink,[.42,.946,0],[.47,.947,0],.018)
 rod(p,C.ink,[.47,.947,-.187],[.47,.947,.187],.019)
 ball(p,0x101c30,-.167,.957,0,.134,.032,.077)
 ring(p,C.steel,0,.326,.067,.09,.012)
 for(let i of [0,1]){
   let q=pedal(i,a);rod(p,C.shoe,[0,.326,q[2]*.6],[q[0],q[1],q[2]*.6],.016)
   box(p,C.ink,...q,.128,.025,.103)
   let y=i?.089:-.089;rod(p,C.ink,[0,.326+y,.064],[-.54,.334+y*.44,.059],.005)
 }
 if(!gift&&!broken)tag(p,rival?'104':'261',.228,.748,.085,.294,.178,rival?'#0be8f5':'#ffb633','#071326')
 if(gift){
   for(let i of [-1,1]){
    let m=ring(p,0xe91032,.49+i*.075,1,.17,.061,.021);m.scale.y*=.64;m.rotation.z=i*.49
    rod(p,0xff1635,[.49,.973,.19],[.49+i*.077,.786,.22],.023)
   }
   ball(p,0xfa2449,.49,.97,.21,.049,.046,.046)
 }
}
function rider(p,t,role,x,z,a,{roll=0,fall=0,hop=0}={}){
 const rival=role==='rival',rain=role==='hood',press=ramp(t,31.7,33.2),v=sin(2*a)
 const g=group(p,x,hop,z);g.rotation.x=roll
 const hip=[-.165+.029*press,1.051+.019*v+.095*press,0],S=add(hip,.435+.045*press,.281-.044*press+.019*v)
 const skull=add(S,.151,.212+.009*v)
 let legs=[],arms=[]
 for(let i of [0,1]){
   let side=i?1:-1,foot=add(pedal(i,a),-.041,.066),j=add(hip,0,0,.064*side)
   legs.push([hinge(j,foot,.442,1),foot])
   let w=[.562,.958,.18*side]
   arms.push([hinge(add(S,0,0,side*.1),w,.29,-1),w])
 }
 body(g,{t,role,hip,shoulder:S,skull,legs,arms,bike:true,mood:'focus',hat:rival||t<2,tilt:-.09+.025*v,wind:1})
 bike(g,a,rival);shade(p,x,z,.983,.213)
 if(t>=2&&t<3&&!rival){
   let d=t-2,m=group(g,skull[0]-d*2.93,skull[1]+1.82*d-4*d*d,.14*d);m.rotation.z=d*8;helmet(m,false)
 }
 return g
}
function moto(p){
 for(let x of [-.62,.62])wheel(p,x,.294,0,C.steel,true)
 rod(p,C.ink,[-.62,.3,0],[.03,.34,0],.068)
 box(p,C.steel,0,.456,0,.463,.315,.334)
 for(let y=0;y<4;y++)box(p,C.ink,.079,.377+.046*y,0,.286,.018,.359)
 rod(p,C.steel,[.62,.3,0],[.35,1.04,0],.042)
 ball(p,0x0ab057,.143,.766,0,.342,.195,.176)
 ball(p,0x0b874e,-.383,.69,0,.361,.123,.165)
 box(p,C.ink,-.327,.816,0,.665,.108,.369)
 rod(p,C.steel,[-.814,.312,.204],[-.02,.263,.204],.053)
 ball(p,C.gold,.522,.898,0,.108,.108,.108)
 rod(p,C.ink,[.356,1.026,-.23],[.356,1.026,.23],.022)
}
module.exports={bike,rider,moto}
