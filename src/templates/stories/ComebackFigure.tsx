import React from "react";
import {C} from "./StoryStage";
import type {ComebackPose} from "./comebackPose";
export const ComebackFigure:React.FC<{pose:ComebackPose;color:string;badge?:boolean;vest?:boolean;mood?:"sad"|"laugh"|"calm"}> = ({pose:p,color,badge,vest,mood="calm"}) => <g stroke={color} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round">
 <path d={`M ${p.hip} L ${p.shoulder} L ${p.head}`}/>
 {p.knees.map((k,i)=><path key={i} d={`M ${p.hip} L ${k} L ${p.feet[i]}`}/>)}
 {p.hands.map((h,i)=><path key={i} d={`M ${p.shoulder} Q ${(p.shoulder[0]+h[0])/2+(i?16:-16)},${(p.shoulder[1]+h[1])/2+25} ${h}`}/>)}
 {vest&&<path d={`M ${p.shoulder[0]-14} ${p.shoulder[1]+8} L ${p.hip[0]-20} ${p.hip[1]-8} M ${p.shoulder[0]+14} ${p.shoulder[1]+8} L ${p.hip[0]+20} ${p.hip[1]-8}`} stroke={C.gold} strokeWidth={8}/>}
 <circle cx={p.head[0]} cy={p.head[1]} r={27} fill="#111c2c"/>
 {badge&&<path d={`M ${p.head[0]-25} ${p.head[1]-4} h 50`} stroke={C.gold} strokeWidth={7}/>}
 <path d={mood==="sad"?`M ${p.head[0]-9} ${p.head[1]+13} q 9 -9 18 0`:mood==="laugh"?`M ${p.head[0]-10} ${p.head[1]+6} q 10 18 20 0`:`M ${p.head[0]-8} ${p.head[1]+10} h 16`} strokeWidth={3}/>
</g>;
