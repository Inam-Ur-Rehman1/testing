const {group,box,ball,rod,arc,loft,panel}=require('./stage.cjs');
const {sin,cos,PI}=Math,black=0x191829;
const {face}=require('./heads.cjs');
function actor(p,id,action){
 const {head,rot,eyes,mouth,smile,gaze,brow,hands,tilt,rise,breath,round}=action;
 const skin=id?0xad6641:0xc7825e,base=id?0xffb718:0x242739,trim=id?0xf6a517:0xe9373d;
 const chest=group(p,0,-.19+rise,0);chest.rotation.x=tilt;chest.scale.y=1+breath;
 require('./wardrobe.cjs').shirt(chest,id);
 const collar=[0,-.19+rise+.567*cos(tilt),.567*sin(tilt)];
 const nape=[head[0],head[1]-.093,head[2]-.014];
 rod(p,skin,collar,nape,.078);
 ball(p,skin,...nape,.078,.079,.078);
 const skull=group(p,...head);skull.rotation.set(rot[0]*.82,rot[1]*.84,rot[2],'YXZ');face(skull,id,eyes,mouth,smile,gaze,brow,round);
 for(let s of [-1,1]){
 const sh=[s*.246,-.19+rise+.487*cos(tilt),.487*sin(tilt)];
 let hand=hands[s===-1?0:1],el=[s*(.296+.066*tilt),Math.max(.068,sh[1]-.315),.122+.19*tilt+.16*hand[2]];
 const lift=Math.min(1,Math.max(0,(hand[1]-.12)/.17));
 el[1]+=.066*lift;el[2]+=.113*lift;
 el[0]+=(hand[0]-el[0])*.23;
 const upper=id?base:skin;
 require('./wardrobe.cjs').sleeve(p,id,s,sh,el,false);ball(p,upper,...sh,.069,.063,.069);if(id){for(let j of [-1,1])rod(p,0x332822,[sh[0]+s*.021,sh[1]+.084,sh[2]+j*.013],[sh[0]+s*.083,sh[1]+.018,sh[2]+j*.013],.007)}
 ball(p,upper,...el,.073,.073,.073);
 require('./wardrobe.cjs').sleeve(p,id,s,el,hand,true);
 let wrist=hand.map((v,k)=>v*.77+el[k]*.23),end=hand.map((v,k)=>v*.93+el[k]*.07);
 if(id||s===1){rod(p,id?0xe59a19:trim,wrist,end,.065);if(!id)box(p,black,wrist[0],wrist[1]+.048,wrist[2],.079,.046,.071)}
 ball(p,skin,...hand,.058,.046,.05);
 for(let j=0;j<4;j++)ball(p,skin,hand[0]+(j-1.5)*.021,hand[1]-.009+.003*Math.cos(j*2),hand[2]+.037,.014,.031-.002*j,.023);
 ball(p,skin,hand[0]-s*.033,hand[1]+.017,hand[2]+.046,.022,.018,.031).rotation.z=s*.58;
 let knee=[s*.151,-.242,.359-rise*.54];
 rod(p,black,[s*.11,-.268+rise,0],knee,.098);ball(p,black,...knee,.099,.1,.1);rod(p,black,knee,[s*.168,-.7,.306],.078);
 ball(p,0xf8eee2,s*.17,-.705,.365,.092,.075,.17);ball(p,trim,s*.17,-.742,.365,.095,.038,.176,true);for(let j=0;j<3;j++)box(p,0xb2b6b9,s*.17,-.646-.006*j,.397+.027*j,.106,.009,.014)
 }
}
module.exports={actor}
