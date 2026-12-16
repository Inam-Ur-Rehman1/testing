const {world,cam,T,clamp}=require('./raster.cjs'),{actor}=require('./cast.cjs'),{box,ball,group,panel,rod,V}=require('./stage.cjs');
const {lines,shape}=require('./performance.json');
const {sin,cos,PI}=Math,ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,v)=>a.map((x,i)=>x+(b[i]-x)*v);
const ink=0x283654,wood=0xcd8758;
function room(t){
 // Close desk cuts place a corner of the full floor behind the camera.
 // A smaller coplanar tile keeps triangles in front of the near plane.
 if((t>=10.48&&t<11.46)||(t>=15.97&&t<17.09)||(t>=23.6&&t<24.78)||(t>=26.84&&t<27.45))
   box(world,0x2b4056,-.68,-.82,.74,3,.08,3.4);
 box(world,t>35?0x98705c:t>9.3?0x443551:0x547587,0,1,-2.12,14,8,.15);box(world,0x2b4056,0,-.82,2,15,.08,11);
 for(let i=-9;i<=9;i++){box(world,0x53697a,i*.52,-.773,0,.007,.003,5);box(world,0x375369,i*.52,-.215,-2,.51,1.11,.11)}
 box(world,wood,0,1.14,-1.98,3.6,1.82,.09);box(world,t>35?0x40574a:t>9.3?0x243344:0x214848,0,1.14,-1.919,3.52,1.74,.045);
 box(world,wood,0,.275,-1.866,3.79,.05,.14);
 for(let i=0;i<4;i++)box(world,0xd4dfd8,i*.08-.83,.313,-1.845,.059,.019,.019)
 for(let i=-1;i<=1;i+=2){
  box(world,0xe4bf91,i*2.56,1.32,-1.97,1.29,2.08,.07);
  for(let j=0;j<6;j++)box(world,0xfff1c8,i*2.56+(j%2-.5)*.61,2-(j>>1)*.66,-1.91,.57,.615,.045);
  for(let j=0;j<11;j++)box(world,0xe4b677,i*2.56,2.31-j*.056,-1.86,1.32,.034,.033)
  for(let j=0;j<5;j++)box(world,[0x7b3943,0x447882,0xeaba58][j%3],i*(1.23+.09*j),.46,-1.82,.08,.29+.045*sin(j),.11)
 }
 panel(world,0,1.74,-1.886,1.16,.256,'M A T H S',t>35?'#3e4f41':t>9.3?'#223042':'#20413f','#dbe7cb');
 panel(world,-1.09,1.41,-1.885,.68,.182,'a² + b² = c²','#214848','#a4c5b6');
 panel(world,-1.21,1.12,-1.885,.58,.156,'x = 2y + 1','#214848','#84aca1');
 const ck=group(world,1.375,1.64,-1.79);
 ball(ck,ink,0,0,0,.253,.253,.044);ball(ck,0xfff8e1,0,0,.015,.235,.235,.046);
 for(let i=0;i<12;i++)box(ck,ink,.2*sin(i*PI/6),.2*cos(i*PI/6),.06,.012,.03,.008).rotation.z=-i*PI/6
 for(let [l,u] of [[.13,2.2],[.19,t*.15+clamp((t-22.4)/5.1)*PI*2]])rod(ck,ink,[0,0,.069],[l*sin(u),l*cos(u),.069],.01)
}
function desk(p,id){
 box(p,0x865337,0,-.057,.38,1.24,.083,.653);box(p,0xe3a76f,0,-.012,.38,1.25,.024,.667);
 box(p,ink,0,-.224,.641,1.172,.253,.042);box(p,0x406176,0,-.339,0,.61,.08,.5);
 box(p,0x405771,0,.012,-.211,.64,.635,.077);
 for(let s of [-1,1])for(let z of [.123,.628]){rod(p,ink,[s*.545,-.761,z],[s*.545,-.06,z],.034);rod(p,ink,[s*.26,-.76,z-.327],[s*.26,-.37,z-.327],.025)}
 panel(p,0,-.216,.666,.79,.182,id?'TALENT':'EGO',id?'#f7c337':'#c32f38',id?'#292136':'#fff7df')
}
function grade(p,at,tilt,label){
 const g=group(p,...at);g.rotation.x=tilt;
 box(g,0xeee2ca,0,0,-.006,.348,.427,.011);
 panel(g,0,0,.001,.348,.427,label,'#fff6df',label==='C'?'#cf2d36':'#0e8065','paper')
}
function scene(f){
 world.clear();let t=f/60,ram=(x,d=.36)=>ease((t-x)/d),hold=(a,b,d)=>ram(a,d)-ram(b,d);
 room(t);
 let lift=hold(1.78,8.86,.46),end=ram(35.03,.52),awake=hold(4.73,9.16,.5)+ram(36.61,.37),fold=.76*hold(29.53,30.06,.37);
 let drill=clamp((t-22.51)/4.93)*60,k=Math.floor(drill),phase=drill-k;
 const shot=lines.find(v=>t>=v.start&&t<v.end);
 let E=-.68,A=.68;
 for(let id=0;id<2;id++){
 let p=group(world,id?A:E,0,0);desk(p,id);
 const asleep=id?1-awake:fold;
 const stand=id?0:hold(32.51,34.32,.55),talk=shot?.actor===id;
 const jaw=talk?(shape[f][0]*.57+shape[Math.max(0,f-2)][0]*.23+shape[Math.min(2429,f+2)][0]*.2):0;
 const look=id?-awake*.42:hold(-.4,1.39)+hold(3.13,10.16)+ram(36.68);
 const bend=id?0:hold(1.5,2.85)+.78*hold(13.8,27.32)+.7*hold(30.88,32.38);
 // Eyes lead the head on the challenge and the retest. Lift out of the slump on "practice".
 const challenge=hold(11.3,12.01,.24),resolve=hold(27.48,29.17,.22)+hold(30.07,30.69,.27);
 const focus=hold(12,12.57,.19)+hold(19.45,20.27,.25)+hold(27.1,27.52,.21);
 const recoil=id?hold(37,37.63,.18):hold(17.03,17.54,.13);
 let tilt=.03+asleep*.809+.14*bend, bob=.009*sin(t*3+id)+jaw*.022;
 let head=[.038*look+.014*sin(t*2),.669+.22*stand-.366*asleep-.057*bend+bob,.049+.407*asleep+.11*bend];
 head[1]+=.026*recoil+.028*resolve*(1-id);
 head[2]-=.057*recoil;
 let blink=Math.max(0,1-Math.abs(((t+.57*id)%2.37)-1.53)*11);
 let eyes=(1-asleep)*(1-blink)*(1-.27*bend);
 let surprise=id?ram(36.84):hold(2,3.15)+hold(17.14,18.42);
 let smile=id?awake-ram(36.71)*1.5:.9*end+.7*hold(9.28,11.31)-.75*hold(2.17,8.76);
 let rot=[.083+.46*asleep+.29*bend+.048*sin(t*4)-.068*surprise+.061*jaw,look*.56+sin(2*t+id)*.058,.036*sin(t*2.7)+asleep*.25+.084*smile];
 if(!id){
   rot[1]+=.32*focus-.16*hold(30.73,32.22)+.15*resolve;
   rot[0]+=.23*focus-.16*challenge-.14*resolve-.24*hold(24.61,25.28,.21);
   rot[2]+=.095*challenge-.11*resolve;
   smile+=.32*challenge+.52*hold(27.5,29.06,.24);
   surprise+=.55*challenge+.6*resolve;
 }else{
   rot[2]-=.17*recoil;
   rot[0]-=.16*recoil;
   smile-=.32*recoil;
 }
 let hands=[[-.21,.058,.415],[.23,.059,.371]];
 if(id){
 let show=hold(5.56,9.02)+ram(36.82)-.29*hold(37.28,38.21,.35);
 let a=[.21,.025+show*.283,.507];
 grade(p,a,-1.51+1.375*show,'A+');
 hands[1]=mix([-.17,.056,.36],[a[0]-.17,a[1]+.042-.181*show,a[2]+.025],awake);
 hands[0]=mix([.083,.061,.51],[-.249,.113+.105*hold(7.53,8.79),.423],awake);
 }else{
 let first=[-.195,.016+.281*lift,.43-.082*ram(-.2,1.92)],angle=-Math.PI/2+1.526*end;
 // The retest cuts to a cleared workspace. Lift the page about its near edge,
 // keeping the grips on the same two corners throughout the rotation.
 const retest=t>=35.02, pivot=.529;
 const result=[-.111,.025+.071*end+.214*cos(angle),pivot+.214*sin(angle)];
 const gripY=result[1]-.149*cos(angle)-.024*sin(angle);
 const gripZ=result[2]-.149*sin(angle)+.024*cos(angle);
 const crush=ram(9.01,.48);
 if(crush<1){let g=group(p,...first);g.scale.setScalar(1-.73*crush);grade(g,[0,0,0],-1.57+1.53*lift,'C')}
 if(crush>.45){for(let j=0;j<9;j++)ball(p,0xf6ddb7,-.205-.231*ram(9.55)+.034*sin(j*2.4),.05+.017*cos(j*1.25),.341+.031*cos(j*2.4),.038,.041,.042,true)}
 if(!retest)box(p,0xfff9d6,-.244,.008,.47,.342,.01,.42);
 else grade(p,result,angle,'A++');
 let grip=[first[0]-.167+.108*crush,first[1]+.046-.185*lift,first[2]+.033];
 hands[0]=mix(grip,[-.283,.063,.343],ram(9.38));
 if(retest)hands[0]=[result[0]-.162,gripY,gripZ];
 if(retest)hands[1]=[result[0]+.167,gripY,gripZ];
 if(!retest){
 let q=[.328,.248,.38];
 box(p,wood,q[0],.123,.279,.038,.251,.046);
 let card=group(p,...q);card.rotation.x=-.2;card.rotation.y=PI*2*ram(19.78,.5);
 box(card,ink,0,0,-.012,.434,.277,.024);
 let txt=t<11.4?'?':t<14.56?'A+':t<20.03?'7 × 8':t<22.4?'√144':t<27.52?(k%8+2)+' × '+(k%7+3):t<32.71?'60 / 60':t<35?'A++':'✓';
 panel(card,0,0,.003,.409,.248,txt,'#ffefd0',t<14.56?'#bc3538':'#182a3c',t>=12.12&&t<14.56?'strike'+Math.round(20*ram(12.12,.34)):'');

 let pad=group(p,.042,.059,.588);pad.rotation.x=-1.16;
 box(pad,0x27364b,0,0,-.01,.39,.233,.018);
 panel(pad,0,0,0,.367,.22,t<16.3?'':t<18.52?'54':t<22.42?'56 ✓':k+'/60','#fcf6de',t<18.52?'#c93337':'#13765a',t>=17.25&&t<18.52?'strike'+Math.round(20*ram(17.25,.38)):'');
 // The nib follows the same local coordinates as the ink, including the board tilt.

 const target=hold(11.8,12.56,.31),turn=hold(19.53,19.82,.22);
 const write=hold(15.63,19.39,.28);
 const strike=ram(17.25,.38),cross=ram(12.12,.34);
 const correcting=hold(17.09,17.74,.14);
 const onPad=mix([.07+.037*sin(t*15),.016*sin(t*26),.006],
                  [-.158+.309*strike,-.068+.138*strike,.006],correcting);
 const point=(surface,xyz)=>surface.localToWorld(V(...xyz)).sub(p.position).toArray();
 let tip=mix([.179,.019,.574],point(pad,onPad),write);
 tip=mix(tip,point(card,[-.177+.344*cross,-.077+.156*cross,.009]),target);
 tip=mix(tip,[.52,.25,.425],turn);
 const park=ram(20.33,.59),shaft=mix([.103,.116,.023],[.127,.037,.115],target);
 const offset=mix(shaft,[.133,0,0],park);
 tip=mix(tip,[.286,.015,.682],park);
 let gripPoint=tip.map((v,i)=>v+offset[i]);
 hands[1]=mix(gripPoint,[.544,.062,.375],ram(20.98,.39));
 const along=f=>tip.map((v,i)=>v+offset[i]*f);
 rod(p,0x282640,tip,along(.095),.006);
 rod(p,0xf7db9e,along(.095),along(.19),.009);
 rod(p,0xeeb331,along(.19),along(1.9),.012);
 rod(p,ink,along(1.9),along(2),.013);
 hands[0]=mix(hands[0],[-.205,.112,.523],hold(15.57,28.95));
 let tm=group(p,-.45,.105,.555);tm.rotation.x=-.22;
 box(tm,ink,0,0,0,.294,.179,.108);
 panel(tm,0,0,.056,.27,.146,':'+String(60-k).padStart(2,'0'),'#121b2c','#ffb644');
 for(let i=0;i<2;i++){
 let n=i?k:60-k;box(p,ink,.347+i*.169,.012,.551,.159,.024,.195);
 box(p,0xffeac2,.347+i*.169,.025+n*.00075,.551,.14,.002+n*.0015,.173)}
 // Approach and release the stack without jumping across the desk.
 const deal=hold(22.14,27.44,.37);
 let reach=[.397,k===60?.078:.168,.554];
 if(drill>0&&k<60){
 let x=.347+.169*phase,y=.034+(.09-.0015*k)*(1-phase)+.0015*k*phase+.11*sin(PI*phase);
 box(p,0xfffcdb,x,y,.551,.14,.005,.174);
 const reset=ease((phase-.68)/.32);
 reach=[x+.05-.169*reset,y+.045+.105*reset*(1-reset)+(.09-.003*k)*reset,.551]}
 hands[1]=mix(hands[1],reach,deal);
 const bk=ram(30.69,.76),op=ram(31.48,.53),bx=-.44+bk*.425,bz=.183+bk*.167;
 for(let i=0;i<3;i++){
 let x=i===2?bx:-.44,z=i===2?bz:.183,y=.03+.051*i-(i===2?.094*bk:0);
 box(p,[0xd45e48,0x22697b,0x3a546b][i],x,y,z,.288,.05,.235);box(p,0xede2c0,x,y,z+.006,.269,.031,.235)}
 let book=group(p,bx-.142,.157-.094*bk+.105*sin(PI*bk),bz);book.rotation.z=op*PI;
 box(book,0x965437,.142,0,0,.286,.01,.238);
 const inside=panel(book,.142,-.006,0,.276,.222,'','#fff3d5','#293553','book');
 inside.rotation.x=PI/2;
 panel(p,bx,.161-.094*bk+.105*sin(PI*bk),bz,.264,.217,'','#f4edd9','#293553','book').rotation.x=-PI/2;
 hands[0]=mix(hands[0],[bx-.142+.248*cos(op*PI),book.position.y+.049+.248*sin(op*PI),bz+.03],hold(30.37,32.33,.27));
 hands[1]=mix(hands[1],[.169,.132,.527],hold(29.22,30.45));
 }
 }
 actor(p,id,{head,rot,eyes,mouth:jaw,smile,gaze:look*.011,brow:surprise*.91+smile*.34-.46*bend,hands,tilt,rise:stand*.22,breath:.014*sin(t*3),round:talk?shape[f][1]:0})
 }
 camera(t,E,A);
}
module.exports={scene};
function camera(t,e,a){
 // Focus point, vertical aperture, azimuth, elevation. Slow dolly within each cut.
 let wide=[.052,.287,.13,5.18,0,.12];
 let shots=[
 [0,[e+.105,.557,.108,1.35,.25,.105]],[1.14,wide],
 [2.08,[e-.117,.474,.279,1.463,-.085,.133]],[3.35,[e,.645,.09,.96,.41,.05]],
 [4.62,[a,.394,.261,1.49,-.24,.146]],[5.96,[a+.114,.52,.25,1.48,.065,.08]],
 [7.49,[a,.651,.087,.99,-.32,.07]],[9.24,[e,.565,.087,1.09,.33,.016]],
 [10.48,[e-.436,.11,.54,.84,.085,.29]],[11.46,[e+.173,.463,.292,1.55,.08,.152]],[12.1,[e+.328,.25,.38,.964,-.23,.21]],[12.72,[e+.076,.63,.088,1.005,.25,.086]],
 [14.51,[e+.328,.246,.38,.978,-.235,.204]],[15.97,[e+.042,.062,.588,.869,.025,1.115]],
 [17.09,[e,.637,.155,.999,-.16,.176]],[17.78,[e+.042,.067,.588,.899,.088,1.203]],
 [20.03,[e+.328,.246,.38,1.018,-.24,.18]],[21.63,[e+.067,.615,.16,1.05,.19,.146]],[22.38,[e,.31,.287,2.268,.05,.425]],
 [23.6,[e+.238,.144,.541,1.59,.19,.79]],[24.78,[e,.64,.145,.984,-.21,.145]],
 [25.61,[e-.45,.109,.562,.781,.028,.22]],[26.84,[e+.4,.15,.503,1.104,.105,.79]],[27.45,[e+.328,.244,.38,1.012,-.23,.225]],
 [28.37,[e+.04,.635,.115,.966,.19,.09]],[29.19,[e,.403,.222,1.67,.13,.19]],[30.32,[e,.584,.118,1.21,.14,.161]],[30.85,[e-.183,.091,.325,1.275,-.05,1.21]],
 [32.49,[e+.132,.58,.286,1.851,.07,.09]],[35.02,[e-.06,.510,.288,1.52,-.125,.071]],
 [36.82,[a+.096,.498,.256,1.51,-.12,.105]],[38.29,[e,.649,.076,.924,.38,.041]],
 [39.44,wide]];
 let i=shots.findLastIndex(v=>t>=v[0]),[at,[x,y,z,h,az,el]]=shots[i],q=(t-at)/((shots[i+1]?.[0]||40.5)-at);
 let d=h*(1-.067*ease(q))/(2*Math.tan(cam.fov*PI/360));az+=.053*(q-.5);
 cam.position.set(x+d*cos(el)*sin(az),y+d*sin(el),z+d*cos(el)*cos(az));cam.lookAt(x,y,z)
}
