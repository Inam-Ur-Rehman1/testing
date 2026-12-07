import React from "react";
import type { VideoSpec } from "../../types";
import { C, clock, Person, StoryStage, Text } from "../stories/StoryStage";
import { CHAMBER, floodState, span } from "../stories/story";

// A stationary cutaway room. Water comes from a visible inlet and leaves through a visible drain.
// The one handle fragment stays on the floor; no spare tool, teleported repair, or percentage HUD.
export const RisingFloodChamber: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const t = clock(), s = floodState(t), panicked = t >= 4.2, rage = t < 9, thaw = span(t, 17.5, 18.3);
  const calmX = 735, floor = 1220, working = t >= 9 && t < 16.6;
  const a = s.valveAngle * Math.PI / 180, handX = 700 + Math.cos(a) * 35, handY = 1000 + Math.sin(a) * 35;
  const callout = t >= 4.2 && t < 5.6 ? "PANIC WASTES AIR" : t >= 9 && t < 10.4 ? "HANDLE SNAPS" : t >= 13.4 && t < 14.6 ? "GRIP SLIPS" : t >= 16.6 && t < 17.7 ? "DRAIN OPENS" : undefined;
  return <StoryStage t={t} hook="WHO KEEPS CALM?" live={s.unlocked ? "EVERYONE IS SAFE" : "WATER KEEPS RISING"} stamp="CALM MAKES ROOM." callout={callout} music={video.story?.music ?? "race-track-6.mp3"}>
    <rect x={100} y={430} width={780} height={850} fill="#263d50"/>
    {/* Wall panels, bolts and visible pipes make the single vertical chamber legible immediately. */}
    {Array.from({ length: 7 }, (_, i) => <g key={i}><rect x={135} y={485 + i * 104} width={710} height={95} rx={5} fill={i % 2 ? "#293f50" : "#304a5e"} stroke="#7494a8" strokeWidth={2}/>{[150, 830].map((x) => <circle key={x} cx={x} cy={502 + i * 104} r={4} fill="#a0b7c5"/>)}</g>)}
    {Array.from({ length: 22 }, (_, i) => <path key={`rib${i}`} d={`M ${145 + i * 32} 485 V 1230`} stroke="#547588" strokeWidth={4}/>)}
    <path d="M 145 480 H 190 V 660" stroke="#101e2d" strokeWidth={38} fill="none"/><path d="M 145 480 H 190 V 660" stroke="#7d9aab" strokeWidth={22} fill="none"/>
    <path d={`M 190 660 v ${s.inletClosed ? 0 : s.surface - 660}`} stroke="#68c4ed" strokeWidth={17} opacity={0.8}/>
    <path d="M 315 870 V 550 H 600 V 965 H 700" fill="none" stroke="#d0a951" strokeWidth={6}/>
    <rect x={173} y={524} width={34} height={19} rx={3} fill={s.inletClosed ? C.gold : C.red}/>
    {/* Hatch slides into the existing side pocket. Linkage to the valve and drain is visible from frame 0. */}
    <rect x={315} y={870} width={170} height={365} rx={10} fill="#1b3041" stroke="#526e83" strokeWidth={4}/>
    <rect x={145} y={870} width={170} height={365} rx={10} fill="#07151c" stroke="#93aebf" strokeWidth={8}/>
    <g transform={`translate(${s.hatchOpen * 160} 0)`}><rect x={150} y={875} width={160} height={355} rx={7} fill="#4c6577" stroke="#b1c2cd" strokeWidth={4}/><path d="M 175 910 h 110 M 175 940 h 110 M 175 970 h 110" stroke="#283d4c" strokeWidth={6}/><rect x={210} y={1070} width={44} height={15} rx={5} fill={C.gold}/></g>
    <Text x={230} y={795} size={29} color={C.gold}>HATCH</Text>
    <path d="M 700 1035 V 1205 H 790" fill="none" stroke="#d0a951" strokeWidth={8}/>
    <rect x={755} y={1190} width={65} height={40} rx={5} fill="#07151c" stroke="#96b3c4" strokeWidth={5}/>
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${762 + i * 14} 1195 v 30`} stroke="#7f9aab" strokeWidth={5}/>)}
    <path d="M 130 1240 H 850" stroke="#b7c8d4" strokeWidth={8}/>
    <Text x={230} y={880} size={25} color={C.red}>PANIC</Text><Text x={610} y={880} size={25} color={C.violet}>RAGE</Text>
    <Text x={480} y={880} size={25} color={C.slate}>DOUBT</Text><Text x={743} y={865} size={25} color={C.cyan}>DISCIPLINE</Text>
    <Person x={235} floor={floor} color={C.red} lean={panicked ? 20 : Math.sin(t * 16) * 12} crouch={panicked ? 40 : 0} arms={panicked ? [[205, 1065], [265, 1055]] : [[190, 900 + Math.sin(t * 18) * 35], [290, 910 - Math.sin(t * 18) * 35]]}/>
    <Person x={610} floor={floor} color={C.violet} lean={rage ? 25 : 8} crouch={rage ? 0 : 25} arms={rage ? [[665, 1000], [652, 1000]] : [[585, 1080], [650, 1100]]}/>
    <Person x={480} floor={floor} color={C.slate} lean={thaw * -10} arms={[[450, 1090], [520, 1090]]}/>
    <Person x={calmX} floor={floor} color={C.cyan} badge lean={s.slipping ? -16 : -10} crouch={s.slipping ? 25 : 0}
      arms={working && !s.slipping ? [[handX, handY], [700, 1000]] : s.slipping ? [[785, 1040], [780, 1110]] : [[720, 1100], [790, 1090]]}/>
    {/* Fixed T-handle, oversized grips. The left piece fractures at its rusted neck, not the whole mechanism. */}
    <circle cx={700} cy={1000} r={27} fill="#526779" stroke={C.gold} strokeWidth={6}/>
    <g transform={`rotate(${s.valveAngle} 700 1000)`}><path d="M 700 1000 h 36" stroke={C.gold} strokeWidth={15} strokeLinecap="round"/>{!s.broken && <path d="M 700 1000 h -36" stroke={C.gold} strokeWidth={15} strokeLinecap="round"/>}<circle cx={700} cy={1000} r={7} fill="#0b1825"/>
      <path d="M 684 991 l -5 8 6 7" stroke={C.red} strokeWidth={3} fill="none"/></g>
    {s.broken && <path d={`M ${s.fragment[0] - 18} ${s.fragment[1]} h 36`} stroke={C.gold} strokeWidth={15} strokeLinecap="round"/>}
    {/* Surface itself is the timer. Increasing visible fill is backed by the volume ledger in story.ts. */}
    <path d={`M ${CHAMBER.left} ${s.surface} Q 310 ${s.surface + 8 * Math.sin(t * 5)} 490 ${s.surface} T ${CHAMBER.right} ${s.surface} V 1240 H 130 Z`} fill="#318bb7" opacity={0.54}/>
    <path d={`M 130 ${s.surface} Q 310 ${s.surface + 8 * Math.sin(t * 5)} 490 ${s.surface} T 850 ${s.surface}`} fill="none" stroke="#9ce7fa" strokeWidth={5}/>
    {s.draining && <><path d="M 780 1210 q 35 12 55 36" fill="none" stroke={C.cyan} strokeWidth={9}/><path d="M 580 1190 Q 680 1185 780 1210" fill="none" stroke={C.cyan} strokeWidth={4} strokeDasharray="14 12" strokeDashoffset={-t * 60}/></>}
    {/* Warm open hatch + a shared exit gesture: all four have a safe way out; no offscreen elimination. */}
    {s.unlocked && <><path d="M 150 880 L 130 1230 H 650 L 310 880 Z" fill={C.gold} opacity={0.12}/><path d="M 720 1080 Q 650 980 580 905" fill="none" stroke={C.cyan} strokeWidth={10} strokeLinecap="round"/><Text x={490} y={555} size={34} color={C.gold}>EXIT UNLOCKED</Text></>}
  </StoryStage>;
};
