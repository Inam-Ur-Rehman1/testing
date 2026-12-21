import React from "react";
import {Composition, registerRoot, useCurrentFrame} from "remotion";
import {sans} from "../../../src/fonts";
import {Room} from "./Room";
import {captions, fps, frames, pose} from "./performance";

function Figure({left, amplitude}: {left: boolean; amplitude: number}) {
  const frame = useCurrentFrame();
  const p = pose(frame, left, amplitude);
  const color = left ? "#303034" : "#09090b";
  const height = left ? 0 : -18;
  const y = height + 2.8*p.breath + 12*p.down - 4*p.relief;
  const x = p.lean;
  const palmX = 96 + p.reach * 88;
  const palmY = 934 + y - 143 * p.reach;
  const eyeY = left ? -7 : -12;
  const shine = p.drop * 2.5;
  const mouth = p.open * 17;
  const curve = left ? 52+13*p.relief : 66+8*p.relief;

  return <g transform={left ? "translate(299 0)" : "translate(776 0) scale(-1 1)"}>
    <ellipse cx="0" cy="1117" rx="104" ry="10" opacity=".47"/>
    <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <path strokeWidth="34" d="M-71 1104H-46L-37 1018L0 936L45 1016L56 1104H84"/>
      <path strokeWidth="48" d={`M0 938 Q${x-8} 834 ${x} ${712+y}`}/>
      <path strokeWidth="26" d={`M${x} ${775+y} Q-85 ${805+y} -70 ${939+y*0.5}`}/>
      <path strokeWidth="26"
        d={`M${x} ${775+y} Q52 ${805+y} 70 ${870+y-27*p.reach} L${palmX} ${palmY}`}/>
      <g transform={`translate(${palmX} ${palmY}) rotate(${70-82*p.reach})`}>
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

const Root = () => <Composition id="UnderTheLamp" component={Film}
  width={1080} height={1920} fps={fps} durationInFrames={frames}
  defaultProps={{levels: Array<number>(frames).fill(0)}}/>;
registerRoot(Root);
