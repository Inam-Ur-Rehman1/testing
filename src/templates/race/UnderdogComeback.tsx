import React from "react";
import type { VideoSpec } from "../../types";
import { C, clock, StoryStage, Text } from "../stories/StoryStage";
import { CAREERS, storyActor, storyOptions } from "../stories/story";

import {textWidth} from "../viral/textfit";
import {comebackPoses} from "../stories/comebackPose";
import {ComebackFigure} from "../stories/ComebackFigure";

// Original observatory technician story: rejected apprentice repairs the team's failed beacon.
// Cold apprenticeship montage is an explicit DAY 1 -> DAY 365 time cut, not a race.
export const UnderdogComeback: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const options = storyOptions(video.story), setting = options.setting ?? "observatory", career = CAREERS[setting];
  const hero = storyActor(options,"hero","PERSISTENCE",0), red = storyActor(options,"mockerA","EGO",1), violet = storyActor(options,"mockerB","COMFORT",2);
  const t=clock(), p=comebackPoses(t), {training,returned,repaired}=p;
  const plugX=p.connector[0],plugY=p.connector[1];
  const live=`DAY ${p.day}`;
  const nameSize=(name:string)=>Math.min(25,174/Math.max(1,textWidth(name,1,0)));
  const callout = t < 2.1 ? "NOT SELECTED" : t >= 4.2 && t < 5.5 ? "STILL PRACTICING" : t >= 9 && t < 10.3 ? "NO AUDIENCE" : t >= 13.4 && t < 14.6 ? "GET BACK UP" : returned && t < 17.8 ? "THEY NEED HELP" : undefined;
  return <StoryStage t={t} hook="WHO WOULD YOU CHOOSE?" live={live} stamp="STILL SHOWED UP." callout={callout} music={video.story?.music ?? "race-track-5.mp3"} backdrop={options.backdrop === false ? undefined : "underdog-rain-bg.png"}
    atmosphere={<g>
      <defs><linearGradient id="comebackWallFade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1300"><stop offset="0.25" stopColor="black"/><stop offset="0.45" stopColor="white"/><stop offset="0.9" stopColor="white"/><stop offset="1" stopColor="black"/></linearGradient><mask id="comebackWallMask" maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}><rect width={1080} height={1920} fill="url(#comebackWallFade)"/></mask></defs>
      {/* Full-frame architecture and rain: no bounded stage fill or square backdrop panel. */}
      {Array.from({length:34},(_,i)=><path key={i} d={`M ${i*34} 0 V 1230`} stroke="#3b5269" strokeWidth={3} opacity={0.55} mask="url(#comebackWallMask)"/>)}
      <path d="M 0 1145 H 1080 M 0 1160 H 1080 M 0 1230 H 1080" stroke="#50677b" strokeWidth={4}/>
      {Array.from({length:52},(_,i)=>{const x=(i*71)%1080,y=(i*113+t*260)%1920;return <path key={`rain${i}`} d={`M ${x} ${y} l -12 31`} stroke="#8bb7d4" strokeWidth={2} opacity={training?0.4:0.18}/>;})}
      {repaired&&<ellipse cx={490} cy={1030} rx={400} ry={540} fill="url(#storyLight)"/>}
    </g>}>
    {/* Same recognisable observatory dome and low-voltage test bench through all time cuts. */}
    {setting === "observatory" && <><path d="M 120 745 A 370 280 0 0 1 860 745 Z" fill="#273d55" stroke="#7595af" strokeWidth={5}/>
    {[190, 290, 390, 490, 590, 690, 790].map((x) => <path key={x} d={`M ${x} 480 V 745 M 120 ${760 + (x % 80)} H 860`} stroke="#42617d" strokeWidth={3}/>)}
    <path d="M 150 710 L 300 555 L 510 615 L 660 485" fill="none" stroke="#9db3c8" strokeWidth={10}/>
    <rect x={625} y={478} width={170} height={62} rx={15} fill="#667f96" transform="rotate(-20 625 478)"/></>}
    {setting === "radio-station" && <g stroke="#8ba6bc" fill="none" strokeWidth={7}><path d="M 180 835 L 490 485 L 800 835 M 490 485 V 455"/>{Array.from({length:10},(_,i)=>{const y=515+i*32,w=(y-485)/350*310;return <g key={i} stroke="#617e96" strokeWidth={4}><path d={`M ${490-w} ${y} H ${490+w}`}/>{i>0&&<path d={`M ${490-w} ${y} L ${490+(y-517)/350*310} ${y-32} M ${490+w} ${y} L ${490-(y-517)/350*310} ${y-32}`}/>}</g>;})}<path d="M 455 500 Q 410 550 455 600 M 525 500 Q 570 550 525 600" stroke={repaired ? C.gold : C.red}/><rect x={150} y={600} width={180} height={120} rx={8}/><path d="M 175 665 h 30 l 15 -25 20 50 20 -25 h 40"/></g>}
    {setting === "greenhouse" && <g stroke="#8ba6bc" fill="none" strokeWidth={6}><path d="M 140 740 V 580 L 490 465 L 840 580 V 740 M 490 465 V 740 M 140 580 H 840"/>{[220,300,380,460,540,620,700,780].map(x=><g key={x} stroke="#597689" strokeWidth={3}><path d={`M ${x} 580 V 740 M ${x-55} 600 l 40 54`}/></g>)}{[240,400,560,720].map(x=><g key={x}><path d={`M ${x} 735 V 625 m 0 55 q -65 -70 -70 -25 m 70 0 q 60 -75 70 -20`} stroke={repaired ? "#6ee7b7" : "#83956c"}/><rect x={x-45} y={715} width={90} height={35} fill="#52677a"/></g>)}</g>}
    {setting === "radio-station" && <circle cx={490} cy={485} r={11} fill={repaired ? C.gold : "#667f96"}/>}
    <Text x={490} y={466} size={26}>{career.label}</Text>
    <circle cx={490} cy={840} r={330} fill={repaired ? "url(#storyLight)" : "#101c2b"} opacity={repaired ? 1 : 0.35}/>
    <rect x={580} y={930} width={120} height={205} rx={12} fill="#0f1e2f" stroke="#8ba6bc" strokeWidth={6}/>
    <rect x={595} y={956} width={90} height={45} rx={5} fill={repaired ? "#236749" : "#572734"}/>
    <path d="M 602 978 h 15 l 10 -12 10 24 10 -12 h 30" fill="none" stroke={repaired ? C.cyan : C.red} strokeWidth={5}/>
    <circle cx={640} cy={1036} r={19} fill={repaired ? C.gold : "#06111c"} stroke={C.gold} strokeWidth={5}/>
    <Text x={640} y={1109} size={25}>12 V</Text>
    {/* Permanent supported workbench gives the practice a physical workspace from frame 0. */}
    <g stroke="#617e96" strokeWidth={5} fill="none">
      <path d="M 150 1080 H 520 M 170 1080 V 1230 M 505 1080 V 1230 M 170 1135 H 505 M 170 1230 L 505 1135 M 505 1230 L 170 1135"/>
      <rect x={175} y={1090} width={325} height={40} rx={4} fill="#1c3040"/>
      {[205,290,375,460].map(x=><path key={x} d={`M ${x} 1096 V 1124 m -13 -13 h 26`}/>)}
    </g>
    {/* The single tethered cable remains attached to the bench, including during the slip. */}
    <path d={`M 660 1135 C 620 1250 430 1240 ${plugX} ${plugY}`} fill="none" stroke={C.gold} strokeWidth={10}/>
    <rect x={plugX - 14} y={plugY - 9} width={28} height={18} rx={4} fill={C.gold}/>
    {repaired && setting === "observatory" && <><path d="M 710 478 L 620 1150 L 850 1150 Z" fill={C.gold} opacity={0.14}/><circle cx={757} cy={490} r={23} fill={C.gold}/></>}
    {/* Permanent raised observation deck and chairs: no floating mockers or spawned relaxation props. */}
    <path d="M 550 890 H 850 M 570 890 V 1230 M 835 890 V 1230" fill="none" stroke="#8ba6bc" strokeWidth={9}/>
    {[615, 775].map((x) => <path key={x} d={`M ${x - 38} 733 V 810 H ${x + 35} M ${x - 30} 810 V 885 M ${x + 28} 810 V 885`} fill="none" stroke="#506b82" strokeWidth={7}/>)}
    <ComebackFigure pose={p.red} color={red.color} mood={returned ? repaired?"laugh":"sad" : p.day===1?"laugh":"calm"}/>
    <ComebackFigure pose={p.violet} color={violet.color} mood={p.day===1?"laugh":"calm"}/>
    {p.phones.map((at,i)=><g key={i}><rect x={at[0]-13} y={at[1]-22} width={26} height={44} rx={4} fill="#101827" stroke={i?violet.color:red.color} strokeWidth={3}/><rect x={at[0]-8} y={at[1]-16} width={16} height={29} rx={2} fill={training?(i?violet.color:red.color):"#334155"} opacity={training?0.85:0.5}/></g>)}
    <ComebackFigure pose={p.hero} color={hero.color} badge vest={returned} mood={t<4.2?"sad":"calm"}/>
    {/* Labels sit above each head, not on the console or over another character. */}
    <Text x={returned?470:training?300:260} y={returned?900:training?925:820} size={nameSize(hero.name)} color={hero.color}>{hero.name}</Text>
    <Text x={returned?230:605} y={returned?900:training?580:540} size={nameSize(red.name)} color={red.color}>{red.name}</Text>
    <Text x={returned?790:775} y={returned?900:training?615:575} size={nameSize(violet.name)} color={violet.color}>{violet.name}</Text>
    {!training && !returned && <><rect x={175} y={850} width={195} height={90} rx={8} fill="#131e2a" stroke={C.red} strokeWidth={4}/><path d="M 192 865 l 49 53 m 0 -53 l -49 53" stroke={C.red} strokeWidth={10}/><Text x={302} y={906} size={27}>CREW</Text></>}
    {training&&<ellipse cx={340} cy={1232} rx={110} ry={12} fill="#64839b" opacity={0.45}/>}
    {returned && <Text x={490} y={625} size={32} color={repaired ? C.gold : C.red}>{repaired ? career.role : career.failure}</Text>}
  </StoryStage>;
};
