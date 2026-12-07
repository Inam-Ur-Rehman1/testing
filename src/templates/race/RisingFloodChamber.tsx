import React from "react";
import type { VideoSpec } from "../../types";
import { C, clock, Person, StoryStage, Text } from "../stories/StoryStage";
import { CHAMBER, chamberState, storyActor, storyOptions, span } from "../stories/story";

// A stationary cutaway room. Water comes from a visible inlet and leaves through a visible drain.
// The one handle fragment stays on the floor; no spare tool, teleported repair, or percentage HUD.
export const RisingFloodChamber: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const options = storyOptions(video.story), medium = options.medium ?? "water", mechanism = options.mechanism ?? "valve";
  const fluid = medium !== "closing-walls", sand = medium === "sand";
  const panic = storyActor(options,"panic","PANIC",1), anger = storyActor(options,"rage","RAGE",2), doubt = storyActor(options,"doubt","DOUBT",3), calm = storyActor(options,"calm","DISCIPLINE",0);
  const t = clock(), s = chamberState(t, medium), panicked = t >= 4.2, rage = t < 9, thaw = span(t, 17.5, 18.3);
  const calmX = 735, floor = 1220, working = t >= 9 && t < 16.6;
  const a = (mechanism === "hatch" ? s.valveAngle * 0.65 : s.valveAngle) * Math.PI / 180, handX = 700 + Math.cos(a) * 35, handY = 1000 + Math.sin(a) * 35;
  const pileSlope = Math.min(32, (CHAMBER.floor-s.surface)/2);
  const surfacePath = sand ? `M 130 ${s.surface-pileSlope} L 850 ${s.surface+pileSlope}` : `M 130 ${s.surface} Q 310 ${s.surface + Math.min(8, (CHAMBER.floor-s.surface)/2) * Math.sin(t * 5)} 490 ${s.surface} T 850 ${s.surface}`;
  const fillColor = sand ? "#b99153" : "#318bb7", lineColor = sand ? "#f2d29a" : "#9ce7fa";
  const lowering = span(t,16.6,18.3), leverAngle = mechanism === "hatch" ? s.valveAngle * 0.65 : s.valveAngle;
  const callout = t >= 4.2 && t < 5.6 ? "PANIC LOSES TIME" : t >= 9 && t < 10.4 ? "HANDLE SNAPS" : t >= 13.4 && t < 14.6 ? "GRIP SLIPS" : t >= 16.6 && t < 17.7 ? medium === "closing-walls" ? "PRESS RELEASES" : "DRAIN OPENS" : undefined;
  return <StoryStage t={t} hook="WHO KEEPS CALM?" live={s.unlocked ? "EVERYONE IS SAFE" : sand ? "SAND KEEPS RISING" : fluid ? "WATER KEEPS RISING" : "WALLS KEEP CLOSING"} stamp="CALM MAKES ROOM." callout={callout} music={video.story?.music ?? "race-track-6.mp3"} backdrop={options.backdrop === false ? undefined : "flood-chamber-bg.png"}>
    <rect x={100} y={430} width={780} height={850} fill="#263d50" fillOpacity={0.55}/>
    {/* Wall panels, bolts and visible pipes make the single vertical chamber legible immediately. */}
    {Array.from({ length: 7 }, (_, i) => <g key={i}><rect x={135} y={485 + i * 104} width={710} height={95} rx={5} fill={i % 2 ? "#293f50" : "#304a5e"} fillOpacity={0.65} stroke="#7494a8" strokeWidth={2}/>{[150, 830].map((x) => <circle key={x} cx={x} cy={502 + i * 104} r={4} fill="#a0b7c5"/>)}</g>)}
    {Array.from({ length: 22 }, (_, i) => <path key={`rib${i}`} d={`M ${145 + i * 32} 485 V 1230`} stroke="#547588" strokeWidth={4}/>)}
    <path d="M 145 480 H 190 V 660" stroke="#101e2d" strokeWidth={38} fill="none"/><path d="M 145 480 H 190 V 660" stroke="#7d9aab" strokeWidth={22} fill="none"/>
    {fluid && <path d={`M 190 660 v ${s.inletClosed ? 0 : s.surface - 660}`} stroke={sand ? "#d4ad70" : "#68c4ed"} strokeDasharray={sand ? "6 10" : undefined} strokeDashoffset={sand ? -t*100 : 0} strokeWidth={17} opacity={0.8}/>}
    <path d="M 315 870 V 550 H 600 V 965 H 700" fill="none" stroke="#d0a951" strokeWidth={6}/>
    <rect x={173} y={524} width={34} height={19} rx={3} fill={s.inletClosed ? C.gold : C.red}/>
    {/* Hatch slides into the existing side pocket. Linkage to the valve and drain is visible from frame 0. */}
    <rect x={315} y={870} width={170} height={365} rx={10} fill="#1b3041" stroke="#526e83" strokeWidth={4}/>
    <rect x={145} y={870} width={170} height={365} rx={10} fill="#07151c" stroke="#93aebf" strokeWidth={8}/>
    <g transform={`translate(${mechanism === "ladder" ? 0 : s.hatchOpen * 160} 0)`}><rect x={150} y={875} width={160} height={355} rx={7} fill="#4c6577" stroke="#b1c2cd" strokeWidth={4}/><path d="M 175 910 h 110 M 175 940 h 110 M 175 970 h 110" stroke="#283d4c" strokeWidth={6}/><rect x={210} y={1070} width={44} height={15} rx={5} fill={C.gold}/></g>
    <Text x={mechanism === "ladder" ? 410 : 230} y={mechanism === "ladder" ? 700 : 795} size={29} color={C.gold}>{mechanism === "ladder" ? "ROOF EXIT" : "HATCH"}</Text>
    {/* A rigid two-section ladder folds at its hinge; every rung/rail exists at frame 0. */}
    {mechanism === "ladder" && <g stroke="#d2e3eb" strokeWidth={8} fill="none">
      <rect x={355} y={478} width={115} height={42} fill="#07151c"/><rect x={355+lowering*115} y={478} width={115} height={20} fill="#526779"/>
      <g transform={`translate(375 520) rotate(${-88*(1-lowering)})`}>
        <path d="M 0 0 V 350 M 70 0 V 350"/>{[35,90,145,200,255,310].map(y=><path key={y} d={`M 0 ${y} H 70`}/>)}
        <g transform={`translate(0 350) rotate(${174*(1-lowering)})`}><path d="M 0 0 V 350 M 70 0 V 350"/>{[35,90,145,200,255,310].map(y=><path key={y} d={`M 0 ${y} H 70`}/>)}</g>
      </g><path d="M 445 520 H 600 V 965 H 700" stroke={C.gold} strokeWidth={4}/>
    </g>}
    <path d="M 700 1035 V 1205 H 790" fill="none" stroke="#d0a951" strokeWidth={8}/>
    <rect x={755} y={1190} width={65} height={40} rx={5} fill="#07151c" stroke="#96b3c4" strokeWidth={5}/>
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${762 + i * 14} 1195 v 30`} stroke="#7f9aab" strokeWidth={5}/>)}
    <path d="M 130 1240 H 850" stroke="#b7c8d4" strokeWidth={8}/>
    <Text x={230} y={880} size={25} color={panic.color}>{panic.name}</Text><Text x={600} y={880} size={25} color={anger.color}>{anger.name}</Text>
    <Text x={460} y={820} size={25} color={doubt.color}>{doubt.name}</Text><Text x={743} y={830} size={25} color={calm.color}>{calm.name}</Text>
    <Person x={235} floor={floor} color={panic.color} lean={panicked ? 20 : Math.sin(t * 16) * 12} crouch={panicked ? 40 : 0} arms={panicked ? [[205, 1065], [265, 1055]] : [[190, 900 + Math.sin(t * 18) * 35], [290, 910 - Math.sin(t * 18) * 35]]}/>
    <Person x={610} floor={floor} color={anger.color} lean={rage ? 25 : 8} crouch={rage ? 0 : 25} arms={rage ? [[665, 1000], [652, 1000]] : [[585, 1080], [650, 1100]]}/>
    <Person x={480} floor={floor} color={doubt.color} lean={thaw * -10} arms={[[450, 1090], [520, 1090]]}/>
    <Person x={calmX} floor={floor} color={calm.color} badge lean={s.slipping ? -16 : -10} crouch={s.slipping ? 25 : 0}
      arms={working && !s.slipping ? [[handX, handY], [700, 1000]] : s.slipping ? [[785, 1040], [780, 1110]] : [[720, 1100], [790, 1090]]}/>
    {/* Fixed T-handle, oversized grips. The left piece fractures at its rusted neck, not the whole mechanism. */}
    {mechanism === "hatch" && <><path d="M 650 1030 L 710 970" stroke="#94a3b8" strokeWidth={8}/><Text x={705} y={745} size={23}>PULL LATCH</Text></>}
    {mechanism === "ladder" && <><circle cx={700} cy={1000} r={48} fill="none" stroke="#94a3b8" strokeWidth={5}/><Text x={705} y={745} size={23}>LOWER LADDER</Text></>}
    <circle cx={700} cy={1000} r={27} fill="#526779" stroke={C.gold} strokeWidth={6}/>
    <g transform={`rotate(${leverAngle} 700 1000)`}><path d="M 700 1000 h 36" stroke={C.gold} strokeWidth={15} strokeLinecap="round"/>{!s.broken && <path d="M 700 1000 h -36" stroke={C.gold} strokeWidth={15} strokeLinecap="round"/>}<circle cx={700} cy={1000} r={7} fill="#0b1825"/>
      <path d="M 684 991 l -5 8 6 7" stroke={C.red} strokeWidth={3} fill="none"/></g>
    {s.broken && <path d={`M ${s.fragment[0] - 18} ${s.fragment[1]} h 36`} stroke={C.gold} strokeWidth={15} strokeLinecap="round"/>}
    {/* Surface itself is the timer. Increasing visible fill is backed by the volume ledger in story.ts. */}
    {fluid && <><path d={`${surfacePath} V 1240 H 130 Z`} fill={fillColor} opacity={sand ? 0.88 : 0.54}/>
    <path d={surfacePath} fill="none" stroke={lineColor} strokeWidth={5}/>{sand && s.stored > 0 && Array.from({length:75},(_,i)=><circle key={i} cx={145+(i*83)%690} cy={s.surface+4+(i*19)%Math.max(1,1230-s.surface)} r={2} fill="#f2d29a"/>)}</>}
    {fluid && s.draining && <><path d="M 780 1210 q 35 12 55 36" fill="none" stroke={lineColor} strokeWidth={9}/><path d="M 580 1190 Q 680 1185 780 1210" fill="none" stroke={lineColor} strokeWidth={4} strokeDasharray="14 12" strokeDashoffset={-t * 60}/></>}
    {!fluid && <g stroke="#9daebd" strokeWidth={5}>
      {/* Ceiling and side plates slide into pre-existing pockets, retaining their dimensions. */}
      <path d="M 145 480 V 880 M 835 480 V 880" stroke="#d0a951" strokeWidth={9}/>
      {mechanism !== "ladder" && <g transform={`translate(0 ${s.ceilingY-480})`}><rect x={150} y={455} width={680} height={40} fill="#526779"/>{Array.from({length:16},(_,i)=><path key={i} d={`M ${155+i*42} 490 l 20 -28`} stroke="#d0a951"/>)}</g>}
      <rect x={110+s.wallOffset} y={900} width={30} height={330} fill="#526779"/>
      <rect x={840-s.wallOffset} y={900} width={30} height={330} fill="#526779"/>
      <path d="M 700 1000 V 600 H 820 V 480" fill="none" stroke={C.gold}/>
    </g>}
    {/* Warm open hatch + a shared exit gesture: all four have a safe way out; no offscreen elimination. */}
    {s.unlocked && <><path d="M 150 880 L 130 1230 H 650 L 310 880 Z" fill={C.gold} opacity={0.12}/><path d="M 720 1080 Q 650 980 580 905" fill="none" stroke={C.cyan} strokeWidth={10} strokeLinecap="round"/><Text x={490} y={555} size={34} color={C.gold}>{mechanism === "ladder" ? "LADDER READY" : "EXIT UNLOCKED"}</Text></>}
  </StoryStage>;
};
