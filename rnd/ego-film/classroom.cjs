const {world,cam,T,clamp}=require('./raster.cjs'),{actor}=require('./cast.cjs'),{box,ball,group,panel,rod,V}=require('./stage.cjs');
const {lines,shape}=require('./performance.json');
const {sin,cos,PI}=Math,ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,v)=>a.map((x,i)=>x+(b[i]-x)*v);
const ink=0x283654,wood=0xcd8758;
function room(t){
 // Close desk cuts place a corner of the full floor behind the camera.
 // A smaller coplanar tile keeps triangles in front of the near plane.
 if((t>=10.48&&t<11.46)||(t>=15.97&&t<17.09)||(t>=23.6&&t<24.78))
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
 let lift=hold(1.78,8.86,.46),end=ram(35.03,.52),study=hold(11.3,34.68),awake=hold(4.73,9.16,.5)+ram(36.61,.37),fold=hold(29.53,30.47,.44);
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
 let tilt=.03+asleep*.809+.14*bend, bob=.009*sin(t*3+id)+jaw*.022;
 let head=[.038*look+.014*sin(t*2),.669+.22*stand-.366*asleep-.057*bend+bob,.049+.407*asleep+.11*bend];
 let blink=Math.max(0,1-Math.abs(((t+.57*id)%2.37)-1.53)*11);
 let eyes=(1-asleep)*(1-blink)*(1-.27*bend);
 let surprise=id?ram(36.84):hold(2,3.15)+hold(17.14,18.42);
 let smile=id?awake-ram(36.71)*1.5:.9*end+.7*hold(9.28,11.31)-.75*hold(2.17,8.76);
 let rot=[.083+.46*asleep+.29*bend+.048*sin(t*4)-.068*surprise+.061*jaw,look*.56+sin(2*t+id)*.058,.036*sin(t*2.7)+asleep*.25+.084*smile];
 let hands=[[-.21,.058,.415],[.23,.059,.371]];
 if(id){
 let show=hold(5.56,9.02)+ram(36.82);
 let a=[.21,.103+show*.205,.507];
 grade(p,a,-1.13+.995*show,'A+');
 hands[1]=mix([-.17,.056,.36],[a[0]-.17,a[1]-.139*show,a[2]+.021],awake);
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
 let q=[.328,.218,.38];
 box(p,wood,q[0],.123,.279,.038,.251,.046);
 let card=group(p,...q);card.rotation.x=-.2-1.22*Math.sin(PI*hold(19.78,20.15,.37));
 box(card,ink,0,0,-.012,.434,.277,.024);
 let txt=t<11.4?'?':t<14.56?'A+':t<20.15?'7 × 8':t<22.4?'√144':t<27.52?(k%8+2)+' × '+(k%7+3):t<32.71?'60 / 60':t<35?'A++':'✓';
 panel(card,0,0,.003,.409,.248,txt,'#ffefd0',t<14.56?'#bc3538':'#182a3c',t>12.32&&t<14.56?'wrong':'');
 let pad=group(p,retest ? .268 : .042,.059,retest ? .642 : .588);pad.rotation.x=-1.16;
 box(pad,0x27364b,0,0,-.01,.39,.233,.018);
 panel(pad,0,0,0,.367,.22,t<16.3?'':t<18.52?'54':t<22.42?'56 ✓':k+'/60','#fcf6de',t<18.52?'#c93337':'#13765a',t>=17.42&&t<18.52?'wrong':'');
 let write=hold(15.65,27.37,.29),mark=hold(11.94,12.48),tap=hold(19.51,19.86,.19);
 hands[1]=mix(hands[1],[.252+.041*sin(15*t),.23+.017*sin(t*27),.557],write);
 hands[1]=mix(hands[1],[.518,.123,.385],hold(20.11,22.17,.22));hands[1]=mix(hands[1],[.46+.093*sin(t*5),.325,.436],mark+tap);
 if(t<34.6)rod(p,0xeeb331,[hands[1][0]-.099,hands[1][1]-.121,hands[1][2]+.012],[hands[1][0]+.091,hands[1][1]+.131,hands[1][2]],.012);
 else box(p,0xf3b331,.398,.023,.59,.235,.023,.018);
 let tm=group(p,-.45,.105,.555);tm.rotation.x=-.22;
 box(tm,ink,0,0,0,.294,.179,.108);
 panel(tm,0,0,.056,.27,.146,':'+String(60-k).padStart(2,'0'),'#121b2c','#ffb644');
 for(let i=0;i<2;i++){
 let n=i?k:60-k;box(p,ink,.347+i*.169,.012,.551,.159,.024,.195);
 box(p,0xffeac2,.347+i*.169,.025+n*.00075,.551,.14,.002+n*.0015,.173)}
 if(drill>0&&k<60){
 let x=.347+.169*phase,y=.034+(.09-.0015*k)*(1-phase)+.0015*k*phase+.11*sin(PI*phase);
 box(p,0xfffcdb,x,y,.551,.14,.005,.174);
 hands[0]=[x-.068,y+.036,.527]}
 const bk=retest?0:ram(30.69,.76),op=retest?0:ram(31.48,.53),bx=-.44+bk*.337,bz=.183+bk*.171;
 for(let i=0;i<3;i++){
 let x=i===2?bx:-.44,z=i===2?bz:.183,y=.03+.051*i-(i===2?.094*bk:0);
 box(p,[0xd45e48,0x22697b,0x3a546b][i],x,y,z,.288,.05,.235);box(p,0xede2c0,x,y,z+.006,.269,.031,.235)}
 let book=group(p,bx-.142,.157-.094*bk,bz);book.rotation.z=op*PI;
 box(book,0x965437,.142,0,0,.286,.01,.238);
 panel(p,bx,.161-.094*bk,bz,.264,.217,'','#f4edd9','#293553','book').rotation.x=-PI/2;
 if(t>30.44&&t<34.66)hands[0]=mix(hands[0],[bx-.142+.24*cos(op*PI),.206-.094*bk+.24*sin(op*PI),bz+.05],hold(30.44,32.35,.26));
 if(t>27.4&&t<29.55)hands[1]=mix(hands[1],[.546,.092,.385],hold(27.4,29.17));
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
 [10.48,[e-.342,.068,.317,1.245,.21,.631]],[11.46,[e+.19,.411,.292,1.47,.13,.203]],
 [14.51,[e+.328,.246,.38,.978,.06,.204]],[15.97,[e+.042,.062,.588,.869,.025,1.115]],
 [17.09,[e,.637,.155,.999,-.16,.176]],[17.78,[e+.042,.067,.588,.899,.088,1.203]],
 [20.03,[e+.328,.246,.38,1.061,-.054,.17]],[22.38,[e,.31,.287,2.268,.05,.425]],
 [23.6,[e+.238,.144,.541,1.59,.19,.79]],[24.78,[e,.64,.145,.984,-.21,.145]],
 [25.61,[e-.433,.129,.586,.791,-.09,.26]],[27.45,[e+.328,.244,.38,1.032,.11,.225]],
 [29.19,[e,.43,.222,1.674,.36,.19]],[30.7,[e-.183,.091,.325,1.275,-.05,1.21]],
 [32.49,[e+.132,.58,.286,1.851,.07,.09]],[35.02,[e-.06,.510,.288,1.52,-.125,.071]],
 [36.82,[a+.096,.498,.256,1.51,-.12,.105]],[38.29,[e,.649,.076,.924,.38,.041]],
 [39.44,wide]];
 let i=shots.findLastIndex(v=>t>=v[0]),[at,[x,y,z,h,az,el]]=shots[i],q=(t-at)/((shots[i+1]?.[0]||40.5)-at);
 let d=h*(1-.067*ease(q))/(2*Math.tan(cam.fov*PI/360));az+=.053*(q-.5);
 cam.position.set(x+d*cos(el)*sin(az),y+d*sin(el),z+d*cos(el)*cos(az));cam.lookAt(x,y,z)
}
