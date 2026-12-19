import React, {useMemo, useEffect} from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {Color, CanvasTexture, SRGBColorSpace} from "three";
import {SignatureActor, useSignatureCast} from "./SignatureActor";
import type {Body, V3} from "../../src/templates/race/ComfortClimb";
import {SHOTS, END_PROMPT, HEADER} from "../../src/templates/race/EgoTalentPlan";

const ease = (x:number) => {
  const u = Math.min(1,Math.max(0,x));
  return u*u*(3-2*u);
};
const block = (x:number,y:number,z:number,w:number,h:number,d:number,color:string) =>
  <mesh position={[x,-y,z]}><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={color}/></mesh>;

function Card({at,w,h,label,ink="#142537",paper="#fff5dc",tilt=0}:{
  at:V3; w:number; h:number; label:string; ink?:string; paper?:string; tilt?:number
}) {
  const map = useMemo(()=>{
    const canvas=document.createElement("canvas");
    canvas.width=512; canvas.height=Math.round(512*h/w);
    const c=canvas.getContext("2d")!;
    c.fillStyle=paper;c.fillRect(0,0,512,canvas.height);
    c.fillStyle=ink;c.textAlign="center";c.textBaseline="middle";
    c.font="900 "+Math.floor(canvas.height*.67)+"px DejaVu Sans";
    c.fillText(label,256,canvas.height*.53,456);
    const tx=new CanvasTexture(canvas);tx.colorSpace=SRGBColorSpace;
    return tx;
  },[w,h,label,ink,paper]);
  useEffect(()=>()=>map.dispose(),[map]);
  return <group position={[at[0],-at[1],at[2]]} rotation-x={tilt}>
    {block(0,0,-2,w,h,3,paper)}
    <mesh><planeGeometry args={[w,h]}/><meshBasicMaterial map={map}/></mesh>
  </group>;
}

// The desk edge is the local origin. Hands and held objects share the same targets.
function pupil(rest:number,stand:number,hand:V3,other:V3,face:number): Body {
  const y=-68+rest*39-stand*35;
  const z=rest*46;
  const hip=9-stand*32;
  return {head:[-12*rest,y-35+rest*27,z+9],neck:[0,y,z],
    shL:[18,y+6,z],shR:[-18,y+6,z],hip:[0,hip,0],
    hiL:[12,hip,0],hiR:[-12,hip,0],knL:[18,54,48-stand*38],knR:[-18,54,48-stand*38],
    ftL:[24,125,31],ftR:[-24,125,31],
    elL:[44,(y+hand[1])/2+17,34],elR:[-44,(y+other[1])/2+17,34],
    haL:hand,haR:other,face,trem:stand*.18,wet:0};
}

function Desk() {
  return <>
    {block(0,9,76,228,14,104,"#bb8053")}
    {block(0,36,116,214,38,9,"#664335")}
    {block(0,25,-4,95,12,60,"#436881")}
    {block(0,-18,-31,95,85,8,"#436881")}
    {[-1,1].map(s=><group key={s}>
      {block(98*s,68,108,9,117,10,"#52718a")}
      {block(36*s,77,-17,8,99,9,"#52718a")}
    </group>)}
  </>;
}

export function EgoTalent3D(){
  const f=useCurrentFrame(),t=f/60,cast=useSignatureCast();
  const shot=SHOTS.find(s=>f>=s.f0 && f<=s.f1)!;
  const ramp=(at:number,d=.4)=>ease((t-at)/d);
  const hold=(a:number,b:number)=>ramp(a)-ramp(b);
  const lift=hold(2.1,8.8), final=hold(35.1,40.6),crush=ramp(9.3);
  const rest=hold(29.8,30.8), stand=hold(32.6,34.5);
  const drill=Math.min(60,Math.max(0,(t-22.6)*60/4.85));
  const done=Math.floor(drill), wave=Math.sin(2*Math.PI*drill);
  const write=hold(15.9,22.1)+hold(22.6,27.4);
  const reach=hold(13.5,14.3)+hold(22,22.65);
  const page=hold(14.1,14.8)+hold(20,20.7);
  const carry=hold(31,32.65);
  const phase=drill-done, sweep=Math.sin(phase*Math.PI);
  const bookX=-121+94*ramp(31.3,.75),bookY=106-126*ramp(31.3,.75)-26*Math.sin(Math.PI*ramp(31.3,.75));
  const hand:V3=[30+write*(18+wave*10)+page*34,-8-12*write+rest*2-page*38,86+write*37-page*17];
  // The near edge stays between the fingers, including while the page turns.
  const slide=14*ease((t+.28)/2.36);
  const sheet:V3=[-52,-5-lift*50,101-slide];
  const result:V3=[-57,-4-final*70,137];
  const takeResult=ramp(34.65,.45);
  const pinch=1-ramp(9.68,.32);
  const other:V3=[-28-53*reach,-8-12*reach,84];
  for(const axis of [0,1,2] as const) {
    const edge=sheet[axis]+[25.5-15*crush,-3,0][axis];
    other[axis]+=pinch*(edge-other[axis]);
    const grip=result[axis]+[29,-3,0][axis];
    other[axis]+=takeResult*(grip-other[axis]);
  }
  if(carry>0){
    other[0]+=carry*(bookX+25-other[0]);
    other[1]+=carry*(bookY-other[1]);
    other[2]+=carry*(115-other[2]);
  }
  const ego=pupil(rest,stand,hand,other,.55-.67*hold(8.8,35));
  ego.head[1]+=3*Math.sin(t*3)+8*hold(2.45,4.2)+6*write;
  ego.head[0]+=9*hold(4.6,8.5)-8*final;
  const awake=hold(4.85,7.55);
  const talent=pupil(1-awake,0,[-18+61*awake,-9-20*awake,83],[16-39*awake,-10,78],-.22);
  talent.head[1]+=1.6*Math.sin(t*2);
  const warm=ramp(35.1,.5), red=ramp(9.9,.6)-warm;
  const wall="#"+new Color("#294563").lerp(new Color("#642339"),red).lerp(new Color("#c58246"),warm).getHexString();
  // Cut directly into each insert. A pan across the desks clips the other pupil.
  const push=Number(t>=2.1&&t<4.8), rival=Number(t>=4.8&&t<8), solo=Number(t>=8.8&&t<35.1);
  const close=hold(14.4,22.1),timer=hold(25,27.2),score=hold(27.5,29.4);
  const reveal=Number((t>=35.1&&t<37.1)||(t>=38.2&&t<39.4));
  const zoom=1+.69*push+.85*rival+.89*solo+1.04*close+.42*timer+.84*score+1.3*reveal;
  const cx=540-261*push+213*rival-249*solo+52*close+7*timer+42*score-286*reveal;
  const cy=960+182*push+274*rival+189*solo+17*(close+timer+score)+190*reveal-144*stand;
  const answer=t<16.3||t>22.6?"":t<16.94?"54":t<18.5?"54 ×":t<20.35?"56 ✓":"12";
  const question=t<14.6||t>29.8?"":t<20.15?"7 × 8":t<22.6?"√144":(2+done%8)+" × "+(3+done%7);
  const hud:React.CSSProperties={position:"absolute",width:"100%",textAlign:"center",fontFamily:"DejaVu Sans",fontWeight:900,color:"white",textShadow:"0 5px 12px #091120"};
  return <AbsoluteFill style={{background:"#111d31"}}>
    <ThreeCanvas width={1080} height={1920} flat camera={{position:[0,0,4000],fov:26.99,near:10,far:9000}} gl={{preserveDrawingBuffer:true,antialias:true}}>
      <ambientLight intensity={1.3}/>
      <directionalLight position={[-800,1200,1000]} intensity={2.1}/>
      <group scale={[zoom,zoom,1]} position={[-cx*zoom,cy*zoom,0]}>
        {block(540,920,-340,1900,2400,24,wall)}
        {block(510,714,-290,856,448,24,"#ba8b55")}
        {block(510,714,-270,826,418,24,"#122f36")}
        <Card at={[350,827,-252]} w={302} h={64} label={zoom>2.1?"":t<11.5?"ALGEBRA":t<32.8?"60 Q / 60 SEC":"TARGET   A++"} paper="#122f36" ink="#e2f3da"/>
        <group position={[812,-593,-237]}>
          <mesh><circleGeometry args={[48,48]}/><meshBasicMaterial color="#f5edd5"/></mesh>
          <group rotation-z={-t*.12}>{block(0,-13,2,5,28,2,"#273344")}</group>
          <group rotation-z={-t*.6}>{block(0,-18,4,3,38,2,"#ac3146")}</group>
        </group>
        {block(510,903,-240,860,14,66,"#ae784e")}
        {block(540,1780,-70,1900,640,100,"#15253a")}
        {Array.from({length:13},(_,i)=><group key={i}>{block(i*115-170,1770,-120,3,610,4,"#324258")}</group>)}
        <group position={[282,-1240,0]} scale={1.55}>
          <Desk/>
          <pointLight position={[-70,95,8]} color="#ff3025" intensity={9000+red*20000}/>
          {cast&&<SignatureActor rig={cast.hero} body={ego} t={t}/>}
          <Card at={[0,-161-stand*39,0]} w={88} h={26} label="EGO" paper="#a32835" ink="white"/>
          <Card at={sheet} w={51-30*crush} h={62-42*crush} label="C" tilt={-Math.PI/2*(1-lift)} ink="#c02036"/>
          <Card at={result} w={58} h={63} label="A++" tilt={-Math.PI/2*(1-final)} ink="#147551"/>
          <Card at={[-89,-18,107]} w={48} h={29} label={String(60-done).padStart(2,"0")} paper="#101c2d" ink="#ffb149"/>
          {block(86,-24,53,5,50,6,"#674631")}
          <Card at={[79,-51,64]} w={61} h={39} label={question} tilt={-Math.PI*Math.sin(Math.PI*page)*.46}/>
          <Card at={[37,-14,119]} w={54} h={32} label={answer} tilt={-.53} ink={t<18.5?"#b42230":"#10604c"}/>
          <Card at={[43,35,123]} w={72} h={30} label={t<22.6||t>30?"":done+"/60"}/>
          {block(hand[0]+2,hand[1]-9,hand[2],3,30,4,"#ffaf24")}
          {drill>0&&done<60&&block(79+25*phase,-4-(60-done)*.4*(1-phase)-done*.4*phase-18*sweep,102,21,1,23,"#fff1c6")}
          {[0,1].map(i=><group key={i}>
            {block(79+i*25,-1,102,24,3,26,"#304b61")}
            {block(79+i*25,-3-(i?done:60-done)*.2,102,21,.3+(i?done:60-done)*.4,23,"#fff1c6")}
          </group>)}
          {["#db504d","#e4ba50","#3b9d9a"].map((c,i)=><group key={c}>
            {block(bookX,bookY+13-i*13,113,64,12,37,c)}
          </group>)}
        </group>
        <group position={[730,-1345,0]} scale={1.48}>
          <Desk/>
          {cast&&<SignatureActor rig={cast.comfort} body={talent} t={t} rival asleep={awake<.35}/>}
          <Card at={[0,-116-45*awake,0]} w={118} h={25} label="TALENT" paper="#46536c" ink="white"/>
          <Card at={[74,-35,88]} w={58} h={66} label="A+" ink="#147551" tilt={-.19}/>
        </group>
      </group>
    </ThreeCanvas>
    <div style={{...hud,top:230,background:"#091120",padding:"12px 0",fontSize:70,lineHeight:1,color:"#fff3c4"}}>{t>=END_PROMPT.at?END_PROMPT.text:HEADER.join(" ")}</div>
    {shot.callout&&shot.n!==14&&<div style={{...hud,top:330,fontSize:40,background:"#091120ed",padding:"6px 0"}}>{shot.callout}</div>}
  </AbsoluteFill>;
}
