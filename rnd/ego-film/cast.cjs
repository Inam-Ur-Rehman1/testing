const {group,box,ball,rod,arc,loft,panel}=require('./stage.cjs');
const {sin,cos,PI}=Math,black=0x191829;
const {face}=require('./heads.cjs');
function actor(p,id,action){
 const {head,rot,eyes,mouth,smile,gaze,brow,hands,tilt,rise,breath,round}=action;
 const skin=id?0xad6641:0xc7825e,base=id?0xffb718:0x242739,trim=id?0xf6a517:0xe9373d;
 const chest=group(p,0,-.19+rise,0);chest.rotation.x=tilt;chest.scale.y=1+breath;
 require('./wardrobe.cjs').shirt(chest,id);
 rod(p,skin,[0,-.19+rise+ .54*cos(tilt),.54*sin(tilt)],head,.086);
 const skull=group(p,...head);skull.rotation.set(rot[0]*.82,rot[1]*.84,rot[2],'YXZ');face(skull,id,eyes,mouth,smile,gaze,brow,round);
 for(let s of [-1,1]){
 const sh=[s*.246,-.19+rise+.487*cos(tilt),.487*sin(tilt)];
 let hand=hands[s===-1?0:1],el=[s*(.296+.066*tilt),Math.max(.068,sh[1]-.315),.122+.19*tilt+.16*hand[2]];
 if(hand[1]>.23){el[1]+=.066;el[2]+=.113}
 const upper=id?base:skin;
 require('./wardrobe.cjs').sleeve(p,id,s,sh,el,false);ball(p,upper,...sh,.086,.085,.084);if(id){for(let j of [-1,1])rod(p,0x332822,[sh[0]+s*.021,sh[1]+.084,sh[2]+j*.013],[sh[0]+s*.083,sh[1]+.018,sh[2]+j*.013],.007)}
 ball(p,upper,...el,.08,.079,.078);
 require('./wardrobe.cjs').sleeve(p,id,s,el,hand,true);
 let wrist=hand.map((v,k)=>v*.77+el[k]*.23),end=hand.map((v,k)=>v*.93+el[k]*.07);
 if(id||s===1){rod(p,id?0xe59a19:trim,wrist,end,.065);if(!id)box(p,black,wrist[0],wrist[1]+.048,wrist[2],.079,.046,.071)}
 ball(p,skin,...hand,.061,.049,.06);
 for(let j=0;j<4;j++)ball(p,skin,hand[0]+(j-1.5)*.021,hand[1]-.005,hand[2]+.04,.014,.032,.026,true);
 ball(p,skin,hand[0]-s*.04,hand[1]+.025,hand[2]+.04,.024,.022,.036,true);
 let knee=[s*.151,-.242,.359-rise*.54];
 rod(p,black,[s*.11,-.268+rise,0],knee,.098);ball(p,black,...knee,.099,.1,.1);rod(p,black,knee,[s*.168,-.7,.306],.078);
 ball(p,0xf8eee2,s*.17,-.705,.365,.092,.075,.17);ball(p,trim,s*.17,-.742,.365,.095,.038,.176,true);for(let j=0;j<3;j++)box(p,0xb2b6b9,s*.17,-.646-.006*j,.397+.027*j,.106,.009,.014)
 }
}
module.exports={actor}
