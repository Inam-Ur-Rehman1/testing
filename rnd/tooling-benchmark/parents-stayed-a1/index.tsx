import React from "react";
import {Composition, registerRoot, useCurrentFrame} from "remotion";
import {sans} from "../../../src/fonts";
import {Room, Desk} from "./Room";
import {captions, fps, frames, pose} from "./performance";

import dialogue from "./dialogue.json";
const sip = dialogue.find(c => c.sip)?.sip!;
function mug(frame:number) {
  const t = frame / fps;
  const ease=(a:number,b:number)=>{
    const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const lift=ease(sip.start+.28,sip.sound)*(1-ease(sip.sound+.37,sip.return));
  const grip=ease(sip.start,sip.start+.28)*(1-ease(sip.return,sip.return+.31));
  const lean=pose(frame,false,0);
  const angle=lean.tilt*Math.PI/180;
  const lipX=lean.lean+8+28*Math.cos(angle)-65*Math.sin(angle);
  const lipY=615+2.8*lean.breath+12*lean.down-4*lean.relief+28*Math.sin(angle)+65*Math.cos(angle);
  const x=132+(lipX+28-132)*lift;
  const y=823+(lipY-7-823)*lift;
  const tilt=-20*ease(sip.sound-.09,sip.sound+.14)*(1-ease(sip.sound+.29,sip.sound+.47));
  return {x,y,tilt,grip};
}

function Cup() {
  const {x,y,tilt,grip}=mug(useCurrentFrame());
  return <g transform={`translate(808 0) scale(-1 1) translate(${x} ${y}) rotate(${tilt})`}>
    <path d="M-22 13C-55 4 -54 45 -22 39" stroke="#d9b688" strokeWidth="8" fill="none"/>
    <path d="M-27 0L-23 52Q0 60 23 52L27 0Z" fill="#e6d0ac" stroke="#70472e" strokeWidth="3"/>
    <ellipse rx="27" ry="6" stroke="#fae6bc" strokeWidth="4" fill="#69513b"/>
    <g opacity={grip} strokeLinecap="round" fill="none">
      <path d="M-42 31 Q-41 20 -32 21 L-24 24" stroke="#c09564" strokeWidth="22"/>
      <path d="M-42 31 Q-41 20 -32 21 L-24 24" stroke="#121114" strokeWidth="16"/>
    </g>
  </g>;
}

function Figure({left, amplitude}: {left: boolean; amplitude: number}) {
  const frame = useCurrentFrame();
  const p = pose(frame, left, amplitude);
  const color = left ? "#303034" : "#09090b";
  const height = left ? 0 : -18;
  const y = height + 2.8*p.breath + 12*p.down - 4*p.relief;
  const x = p.lean;
  const cup = mug(frame);
  const grip = left ? 0 : cup.grip;
  const palmX = (96 + p.reach * 88)*(1-grip) + (cup.x-40)*grip;
  const palmY = (934 + y - 143 * p.reach)*(1-grip)+(cup.y+30)*grip;
  const eyeY = left ? -7 : -12;
  const shine = p.drop * 2.5;
  const mouth = p.open * 17;
  const curve = left ? 52+13*p.relief : 66+8*p.relief;

  return <g transform={left ? "translate(272 0)" : "translate(808 0) scale(-1 1)"}>
    <ellipse cx="0" cy="1117" rx="104" ry="10" opacity=".47"/>
    <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <path strokeWidth="34" d="M0 908L55 938L66 1098H93M0 908L108 932L126 1098H159"/>
      <path strokeWidth="48" d={`M0 908 Q${x-8} 834 ${x} ${712+y}`}/>
      <path strokeWidth="26" d={`M${x} ${775+y} Q-85 ${805+y} -70 ${939+y*0.5}`}/>
      <path strokeWidth="26"
        d={`M${x} ${775+y} Q52 ${805+y} 70 ${870+y-27*p.reach} L${palmX} ${palmY}`}/>
      <g transform={`translate(${palmX} ${palmY}) rotate(${(70-82*p.reach)*(1-grip)})`}>
        <path strokeWidth="20" d="M-3 0 Q15 9 36 0"/>
        <path strokeWidth="11" d="M6 0 L13 -13"/>
      </g>
    </g>
    <g transform={`translate(${x+8} ${633+y}) rotate(${p.tilt})`}>
      <circle r="125" fill={color} stroke={left ? "#242326" : "#070709"} strokeWidth="4"/>
      <path d="M-81 -94 A124 124 0 0 1 121 -26" fill="none" stroke="#ffda99" opacity=".49" strokeWidth="3.5"/>
      {[-19, 62].map((cx, i) => {
        const rx = i ? 28 : 34;
        const id = (left ? "a" : "b") + i;
        const lid = left ? -40 + p.down * 9 : -10;
        return <g key={id} transform={`translate(${cx} ${eyeY})`}>
          <clipPath id={id}><ellipse rx={rx} ry="41"/></clipPath>
          <g transform={`scale(1 ${1-p.blink*0.99})`}>
            <g clipPath={`url(#${id})`}>
              <rect x="-36" y={lid} width="72" height="88" fill="#fff6e5"/>
              <ellipse cx={9+p.glance} cy={7+14*p.down} rx="15" ry="23" fill="#17151a"/>
              <circle cx={13+p.glance} cy={1+14*p.down} r="4.8" fill="white"/>
              <rect x="-36" y={lid-40} width="72" height="40" fill={color}/>
            </g>
          </g>
          {left && <path d={`M-32 ${-58-8*p.down} q28 ${i ? 11 : -14} 53 ${i ? 12 : -10}`}
            fill="none" stroke="#141417" strokeWidth="7" strokeLinecap="round"/>}
          <path d={`M${-rx} 2q${rx} 9 ${rx*2} 0`} fill="none" opacity={p.blink}
            stroke="#e1daca" strokeWidth="4"/>
        </g>;
      })}
      <path d={`M${6+5*p.round} 65 Q28 ${curve} ${50-5*p.round} 65 Q28 ${curve+mouth*2} ${6+5*p.round} 65Z`}
        stroke="#dfd3bd" strokeWidth={2.8} strokeLinejoin="round" fill="#100f12"/>
      {p.drop > 0 && <g opacity={Math.min(1,shine*4,(1-p.drop)*6)}>
        <path d={`M-34 29 Q-40 ${29+39*p.drop} -44 ${29+79*p.drop}`} fill="none"
          stroke="#afd4dc" strokeWidth="4" opacity=".55"/>
        <g transform={`translate(${-34-10*p.drop} ${29+79*p.drop})`}>
          <path fill="#99cee0" d="M0 -15Q-14 1 -5 9A8 8 0 0 0 7 0Z"/>
          <circle r="3" cx="2" cy="2" fill="white"/>
        </g>
      </g>}
    </g>
  </g>;
}

function Film({levels}: {levels: number[]}) {
  const frame = useCurrentFrame();
  const t = frame / fps;
  const page = captions.find(c => t >= c.at && t < c.until);
  return <>
    <Room/>
    <svg width="1080" height="1920" style={{position:"absolute"}}>
      {Array.from({length: 21}, (_, i) => <circle key={i}
        cx={540 + (i%2 ? -1 : 1)*(i*73%280) + 10*Math.sin(t*.33+i)}
        cy={395+((i*149 + t*(2+i%5))%565)} r={1+i%3*.51}
        fill="#f3dfb5" opacity={.16+.14*Math.sin(t*.67+i)}/>)}
      <Figure left amplitude={levels[frame]}/>
      <Figure left={false} amplitude={levels[frame]}/>
      <Desk/>
      <Drawing time={t}/>
      <Cup/>
    </svg>
    {page && <div style={{position:"absolute", top:1310 - page.rows.length * 37,
      left:100, width:780, color:"#aaa8a6", fontFamily:sans, fontSize:page.size, fontWeight:800,
      lineHeight:"74px", textShadow:"0px 3px 6px #050508", textAlign:"center", whiteSpace:"nowrap"}}>
      {page.rows.map((row,i) => <div key={i}>
        {row.map((w,j) => <span key={j} style={{color:t < w.from ? "#9f9e9d" : t < w.to ? "#fff" : "#e3dfdc"}}>
          {j ? " " : ""}{w.word}
        </span>)}
      </div>)}
    </div>}
  </>;
}

const Root = () => <Composition id="ParentsStayed" component={Film}
  width={1080} height={1920} fps={fps} durationInFrames={frames}
  defaultProps={{levels: Array<number>(frames).fill(0)}}/>;
registerRoot(Root);

function Drawing({time}:{time:number}) {
  const u=Math.min(1, Math.max(0,(time-dialogue[12].at-1.1)/1.2));
  const split=u*u*(3-2*u);
  return <g transform="translate(524 874) skewX(-12) scale(1 .65)">
    {[-1,1].map(side=><g key={side} transform={`translate(${side*17*split} 0) rotate(${side*6*split}) scale(${side} 1)`}>
      <path d="M0 -33H76V34H0L3 24L-2 11L2 -2L-3 -17Z" fill="#fff0c9" stroke="#b99160" strokeWidth="1.4"/>
      <path d="M13 6L47 -20L65 -6M59 -10V18H13V6" stroke={side<0?"#b85945":"#416884"} strokeWidth="3" fill="none"/>
      <path d="M4 25L66 24" stroke="#638556" strokeWidth="3"/>
      <path d="M23 4H31V12H23Z" fill="#e5a637"/>
    </g>)}
  </g>;
}
