const {world:p,group,box,ball,rod,arc,ring,tag,shade,person,C,state,lamp,sin,cos,PI,tau,add,mix,ramp}=require('./geom.cjs')
const {bike,moto}=require('./racers.cjs')
const {camera,rand}=require('./road.cjs')
const wood=0x8f5234,gold=0xffcd6e
function room(kitchen=false){
 for(let i=-5;i<=11;i++)box(p,i%2?0x975936:0x85522f,0,-.05,i*.47,9,.096,.467)
 box(p,0x89523b,0,1.5,-1.93,8,4,.22)
 for(let i=-3;i<=3;i++){
  box(p,0x573a30,i,.96,-1.72,.097,3.93,.084)
  for(let j=0;j<4;j++)box(p,j%2?0x5c3529:0x6d4031,i,j*.174+.09,-1.705,.96,.164,.067)
 }
 box(p,0xb57b45,0,.745,-1.65,8,.092,.116)
 rod(p,C.ink,[0,2.281,-.44],[0,4,-.44],.018)
 lamp(p,0,2.194,-.44,0xffd487,.101)
 ball(p,0x763519,0,2.344,-.44,.294,.134,.294)
 ball(p,gold,0,2.254,-.44,.248,.025,.248).flat=true
 if(kitchen){
  ball(p,0x56281e,.542,1.822,-1.556,.285,.285,.052)
  ball(p,0xffedbe,.542,1.822,-1.501,.239,.239,.023)
  for(let j=0;j<12;j++)ball(p,C.ink,.542+.192*sin(j*PI/6),1.822+.192*cos(j*PI/6),-1.479,.011,.012,.012,true)
  rod(p,C.ink,[.542,1.822,-1.455],[.542,2.002,-1.455],.015)
  rod(p,C.ink,[.542,1.822,-1.455],[.422,1.772,-1.455],.019)
 }else{
  for(let j=0;j<2;j++){
   let y=1.24+.64*j
   box(p,wood,-1.143,y,-1.562,1.33,.087,.38)
   for(let i=0;i<4;i++){
    let g=group(p,-1.55+i*.28,y+.138,-1.546)
    box(g,[C.shoe,C.mom,0xcb8535,C.blue][i],0,0,0,.159,.212,.181)
    box(g,0xffe3ab,0,.014,0,.165,.063,.192)
   }
  }
  ring(p,C.ink,1.154,1.61,-1.568,.391,.041)
  ring(p,C.steel,1.154,1.61,-1.568,.337,.012)
 }
}
function figure(t,role,x,z,d,o){
 shade(p,x,z,.296,.173)
 return person(p,t,role,x,z,d,o)
}
function garage(t){
 room()
 const k=ramp(t,7.84,8.38),ask=ramp(t,6,6.8)-ramp(t,7.26,7.93),push=(t-6)/3
 let m=group(p,-.633,0,.491);m.scale.setScalar(.552);m.rotation.z=.027
 bike(m,0,false,true);shade(p,-.687,.521,.54,.245)
 figure(t,'child',-.285,-.063,1,{mood:'sad',tilt:.115-.146*k+.148*ask,lean:.044+.04*ask,hands:[[.372,1.05,-.143],[-.306+.401*k-.112*ask,.795-.12*k+.197*ask,.18]]})
 figure(t,'dad',.505-.135*k,-.062,-1,{hip:.86-.466*k,tilt:-.206+.172*k+.111*ask,lean:-.11,
 feet:[[-.312,.06,-.15],[.246+.055*k,.062,.149]],knees:k>.8?[[-.414,.447,-.138],[.032,.07,.129]]:undefined,
 hands:[[-.14-.416*k,.817+.093*k,-.134],[-.042-.513*k,.787+.135*k,.115]],mood:k>.6?'happy':'sad'})
 camera(-.017+.079*k,.856-.094*k,0,4.18-1.22*k-.31*push,-.166+.205*k+.102*push,.151)
}
function wallet(t){
 state.cast.push("dad") // Hands only, then the camera follows the coin.
 room()
 const k=ramp(t,9.04,9.54),u=Math.max(0,t-9.7),h=Math.max(.083,.966-4.9*u*u)+.121*Math.abs(sin(Math.max(0,u-.425)*15))*Math.max(0,1-(u-.425)*2)
 let g=group(p,0,1.187,0);g.rotation.z=-.157+.235*k
 for(let s of [-1,1]){
  let a=group(g);a.rotation.y=-s*(1-k)*1.31
  box(a,0x562515,s*.167,0,0,.332,.394,.069)
  box(a,0x9e4b22,s*.162,-.044,.039,.309,.247,.031)
  for(let i=0;i<8;i++)box(a,0xfac787,s*(.021+i*.039),-.142,.057,.02,.006,.01)
  rod(a,C.dad,[s*.9,.32,-.121],[s*.389,.035,0],.118)
  ball(a,C.white,s*.357,.027,0,.095,.085,.112)
  ball(a,C.white,s*.301,.009,.08,.088,.041,.05)
 }
 let coin=group(p,.067*u,h,0);coin.rotation.y=9*u
 ball(coin,0xffc343,0,0,0,.079,.079,.016)
 ring(coin,0xffe982,0,0,.011,.066,.004)
 shade(p,.067*u,0,.126,.058)
 camera(0,1.138-.803*ramp(t,9.74,10.262),0,1.766-.49*ramp(t,10,10.991),.063,.186)
}
function sale(t){
 room()
 const u=ramp(t,11.08,11.65),x=.285+2.44*ramp(t,11.74,13.37),a=.111-.311*u-.369*ramp(t,11.66,12.25)
 let g=group(p,x,0,0)
 moto(g);shade(p,x,0,.954,.25)
 figure(t,'buyer',x-.216,-.033,1,{hip:.925,hands:[[.587,1.037,-.238],mix([a-x+.231,1.123,.222],[.57,1.037,.219],ramp(t,11.645,11.885))],feet:[[.285,.326,-.235],[.258,.298,.245]],lean:.134})
 figure(t,'dad',-.831,.124,1,{hands:[[.227,.853,-.15],[a+.724,1.113,.157]],mood:'sad',tilt:-.128})
 let cash=group(p,a,1.17,.371);cash.rotation.z=.246
 for(let i=0;i<3;i++){
  let n=group(cash);n.rotation.z=i*.19
  box(n,0x98e783,0,0,i*.013,.265,.117,.012);ball(n,0x19723d,0,0,i*.013+.008,.045,.047,.004)
 }
 camera(-.012,.917,0,4.55-.666*ramp(t,12.27,13),-.118,.134)
}
function gift(t){
 room()
 const k=ramp(t,13.47,14),x=.666-.54*k
 let g=group(p,.031,0,.24);g.scale.setScalar(.858);bike(g,0,false,false,true)
 shade(p,0,.249,.756,.211)
 const jump=Math.max(0,1-((t-13.362)/.292)**2)
 figure(t,'child',x,-.05,-1,{y:jump*.282,lean:-.146*k,tilt:.153*k,hands:[[-.414,1.587-.61*k,.431*k-.113*(1-k)],[.364-.751*k,1.735-.71*k,.158+.454*k]],mood:'happy'})
 figure(t,'dad',-.557,-.214,1,{lean:.157,tilt:-.143+.048*sin(t*6),mood:'happy',hands:[[.025,.797,-.15],[.275+.287*k,.921+.26*k+.012*sin(t*17),.174]]})
 camera(0,.914,0,4.014-.306*k-.207*(t-13),.161-.08*(t-13),.145)
}
function dinner(t){
 room(true)
 const u=ramp(t,15.06,15.95),x=.249-u*.526,y=.974-u*.254,v=ramp(t,15.96,16.65)
 for(let s of [-1,1])box(p,0x543324,s*.434,.337,.095,.083,.674,.431)
 box(p,0xbc784a,0,.638,.133,1.12,.104,.63)
 box(p,wood,-.543,.34,-.119,.469,.071,.413)
 box(p,wood,-.765,.496,-.174,.096,.935,.34)
 figure(t,'child',-.532,-.104,1,{hip:.614,scale:.77,lean:.081,tilt:.14+.181*v,feet:[[.39,.083,-.063],[.446,.083,.051]],hands:[[.411,.934,.161],[.364,.907,.348]]})
 figure(t,'mom',.613,-.086,-1,{lean:-.148+.107*v,tilt:-.14+.085*sin(7*t)*v,mood:v>.38?'happy':'calm',
 hands:[mix([x-.111,y,.142],[-.128,.833,-.041],v),mix([x-.369,y,.409],[-.147,1.045+.05*sin(t*6),.124],v)]})
 ball(p,C.white,x,y,.227,.239,.048,.189);ball(p,0xffc471,x,y+.059,.227,.171,.066,.156)
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
   let z=((t*1.2+i/6)%1)
   ball(p,0xffeeca,x-.089+j*.082+.023*sin(z*7+t*6),y+.13+z*.231,.227,.009*(1-z),.024*(1-z),.008,true)
 }
 camera(-.018,.914,0,3.62-.211*v-.099*(t-15),.137-.042*(t-15),.125)
}
function hall(t){
 room(true)
 let peek=t>=19&&t<20
 if(peek){
  figure(t,'child',.163,.024,-1,{mood:'sad',hands:[[-.25,1.31,.263],[-.24,1.072,.277]]})
  box(p,0x382631,-.747,.823,.304,1.447,2.74,.041)
  let x=.716+.282*ramp(t,19,19.48)
  box(p,wood,x,1,.351,1.368,2.473,.063)
  box(p,0x452327,x-.592,1,.396,.042,2.416,.041)
  ball(p,gold,x-.571,.795,.49,.063,.063,.071)
  camera(.121,1.022,0,1.55-.28*(t-19),.018,.064)
 }else{
  let v=ramp(t,18.01,18.63)
  for(let dir of [1,-1])figure(t,dir===1?'dad':'mom',dir*(-.38+.137*v),dir*.11,dir,{tilt:-dir*(.171+.074*v+.022*sin(t*5)),mood:'eyes',lean:.016*dir,hands:[[.405*dir,1.26,-.224],[.459*dir,1.149,.148]]})
  if(t>=20)for(let d of [-1,1])box(p,0x291b24,d*1.14,1,1.758,1.327,3,.164)
  camera(0,1.116,0,t>=20?3.398-.306*(t-20):3.224-.24*v-.142*(t-18),.033,.123)
 }
}
module.exports=t=>t<9?garage(t):t<11?wallet(t):t<13?sale(t):t<15?gift(t):t<18?dinner(t):hall(t)
