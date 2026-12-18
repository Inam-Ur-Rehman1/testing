import React from 'react';
import {EditorialCartoonActor} from './EditorialCartoonActor';
import {EditorialSplitStage} from './EditorialSplitStage';
import {ease, pose} from './motion';
import {storyboard} from './applause';

const ink = '#191627';
const gold = '#ffda53';
const mint = '#75e7cd';

function Workshop({frame: f, left}: {frame: number; left: boolean}) {
  const late = f >= 600;
  const win = left && f >= 960;
  return <>
    <rect x="-400" width="800" height="1920" fill={win ? '#ffc777' : late && !left ? '#77778a' : '#c59778'}/>
    <rect x="-400" width="800" height="165" fill="#45394a"/>
    {[-300,-100,100,300].map(x => <g key={x}>
      <path d={`M${x} 0 v165 l100 -165`} stroke="#77616a" strokeWidth="19"/>
      <path d={`M${x} 180 v1090`} stroke="#342331" opacity=".18" strokeWidth="6"/>
    </g>)}
    <path d="M-400 165H400 M-400 1260H400" stroke="#59404a" strokeWidth="36"/>
    <rect x="-240" y="395" width="480" height="770" fill={win ? '#ffeda1' : late && !left ? '#a7abbc' : '#b7dde3'} stroke="#553b40" strokeWidth="22"/>
    <circle cx="-96" cy="560" r="100" fill="#fff9d7"/>
    <path d="M-240 843 L-60 613 L45 740 L141 669 L240 802 V1150 H-240Z" fill="#809ea1"/>
    <path d="M-240 930 l170 -148 106 88 204 -131 v416 h-480Z" fill="#557779"/>
    <path d="M-240 705H240 M-240 953H240 M-161 392V1150 M161 392V1150" stroke="#735455" strokeWidth="13"/>
    <rect x="-400" y="1280" width="800" height="640" fill={left ? '#bd895e' : '#97746b'}/>
    {[1300,1370,1470,1620,1850].map(y => <path key={y} d={`M-400 ${y} h800`} stroke="#78535a" strokeWidth="6"/>)}
    <path d="M-95 1280L-370 1920 M95 1280L370 1920" stroke="#78535a" strokeWidth="5"/>
    <ellipse cy="1407" rx="181" ry="34" fill={ink} opacity=".32"/>
  </>;
}

function Tower({f}: {f: number}) {
  return <g stroke={ink} strokeWidth="7" strokeLinejoin="round">
    <rect x="-170" y="1362" width="340" height="43" rx="8" fill="#b4b1b3"/>
    {[648,768,888].map((t,i) => {
      const p = ease(f,t-33,33);
      return <g key={t} opacity={p} transform={`translate(69 ${1244-i*119-270*(1-p)})`}>
        <rect x="-82" width="164" height="118" fill="#ffe9ae"/>
        <path d="M-81 4 H81 V26 H-81Z" fill="#dfa55b" stroke="none"/>
        <rect x="-93" y="-7" width="186" height="18" fill="#118981"/>
        {[-37,37].map(x => <g key={x}>
          <rect x={x-22} y="39" width="44" height={i===0 && x<0 ? 78 : 51} rx="4" fill="#384a64"/>
          <path d={`M${x-12} 68l23 -18`} stroke="#98dee0"/>
        </g>)}
      </g>;
    })}
    {f >= 916 && <g transform={`translate(69 ${1000 - 140*(1-ease(f,916,44))})`}>
      <path d="M-103 0 L0 -91 L103 0Z" fill="#ef5342"/>
      <circle cy="-31" r="16" fill={gold}/>
    </g>}
  </g>;
}

function Sign({f}: {f: number}) {
  const p = ease(f,35,37);
  const {likes} = storyboard(f);
  const dead = f >= 420;
  return <g transform={`translate(0 543) rotate(${dead ? 5 : 0}) scale(${.84 + .16*p + .06*(p-ease(f,72,10))})`}>
    <rect x="-168" y="-89" width="336" height="186" rx="21" fill={dead ? '#68616c' : '#da4050'} stroke={ink} strokeWidth="10"/>
    <text y="-9" fontSize="53" fill="white">BIG GOAL</text>
    <path d="M-63 34 C-90 6 -118 43 -63 74 C-8 43 -36 6 -63 34" fill={dead ? '#afa9aa' : gold}/>
    <text x="33" y="67" fontSize="56" fill="white">{[0,12,80,406,999][likes]}</text>
    {[180,208,236,264].map((t,i) => {
      const a = ease(f,t,35);
      return f >= t && a < 1 && <g key={t} transform={`translate(${(i%2 ? 1 : -1)*101} ${-76-a*80})`} opacity={1-a}>
        <circle r={25+46*a} stroke="white" strokeWidth="6" fill="none"/>
        <path d="M0 -10 C-32 -45 -60 5 0 36 C60 5 32 -45 0 -10" fill={gold} stroke={ink} strokeWidth="5"/>
      </g>;
    })}
  </g>;
}

function Lane({f, left}: {f: number; left: boolean}) {
  const {day} = storyboard(f);
  const wide = ease(f,568,32);
  const drop = ease(f,454,31);
  const cycle = f % 240;
  const motion = pose(cycle,false);
  const work = left ? ease(f,240,60) : 0;
  const lift = left ? 0 : ease(f,32,40) - ease(f,131,37);
  const reach = 109 - work*34;
  const height = 237 - 319*lift + work*26;
  const scale = .91 - wide*.41;
  const center = left ? -91*wide : 0;
  const focus = [72,330,485,648,768,888,960].find(t => f>=t && f<t+18);
  const pulse = focus ? 1-ease(f,focus,18) : 0;
  const crank = Math.sin(f*.15);
  return <>
    <Workshop frame={f} left={left}/>
    {!left && <Sign f={f}/>}
    {left && f < 568 && <g transform={`translate(0 545) scale(${.88+.12*ease(f,12,35)})`}>
      <rect x="-165" y="-113" width="330" height="226" fill="#285788" stroke={ink} strokeWidth="9"/>
      <path d="M-141 -90 H141 V90 H-141Z M-69 74 V-41 L0 -91 L69 -41 V74Z M-69 -41H69 M-69 0H69 M-69 39H69 M0 -41V74" stroke="#b6f5ff" strokeWidth="5" fill="none"/>
      {[-145,145].map(x => <circle key={x} cx={x} cy="-91" r="10" fill={gold}/>)}
    </g>}
    <g transform={`translate(0 ${pulse*5}) translate(0 1080) scale(${1+.035*pulse}) translate(0 -1080)`}>
      <g transform={`translate(${center} 1404) scale(${scale}) translate(0 -1404)`}>
        <EditorialCartoonActor frame={cycle} outfit={left?'hoodie':'sweater'} branded={left}
          expression={left ? 'calm' : f>=960 ? 'shock' : f>=420 ? 'worried' : 'calm'}
          grip={{x:reach,y:height}}/>
        {f<568 && (left || f>=168) && <g transform={`translate(${reach} ${motion.y+height})`}>
          <g transform={`translate(${left ? 0 : -95*drop} ${left ? 0 : 300*drop}) rotate(${left ? 37 - work*(11+crank*18) : 18+72*drop})`}>
            <path d="M-11 54V-49 L-32 -68V-105 L-8 -84H8L32 -105V-68L11 -49V54Z" fill="#cce1e2" stroke={ink} strokeWidth="7"/>
            <circle r="20" fill={left ? '#f8bd82' : '#e99967'} opacity={left ? 1 : 1-drop} stroke={ink} strokeWidth="6"/>
          </g>
        </g>}
      </g>
      {f<568 ? <g stroke={ink} strokeWidth="9">
        <path d="M-142 1250V1411H-97V1250 M142 1250V1411H97V1250" fill="#614136"/>
        <rect x="-173" y="1203" width="346" height="61" rx="6" fill="#e7a154"/>
        <path d="M-130 1202V1153H130V1202Z" fill="#89919b"/>
        {[-96,96].map(x => <circle key={x} cx={x} cy="1178" r="12" fill={left && f>=330 ? gold : '#d4dde1'} strokeWidth="4"/>)}
      </g> : left ? <Tower f={f}/> : <rect x="-170" y="1362" width="340" height="43" rx="8" fill="#b4b1b3" stroke={ink} strokeWidth="7"/>}
    </g>
    {left && pulse>0 && f>=648 && <g transform={`translate(69 ${f>=960 ? 967 : 1303-119*(storyboard(f).floors-1)})`}>
      <circle r={60+104*(1-pulse)} stroke={gold} opacity={pulse} strokeWidth="14" fill="none"/>
    </g>}
    <rect x="-162" y="236" width="324" height="108" rx="19" fill={left?mint:'#ff846c'} stroke={ink} strokeWidth="9"/>
    <text fontSize="47" fill={ink} y="310">{!left && f>=510 ? 'QUIT DAY 3' : 'DAY '+day}</text>
  </>;
}

export function ApplauseTrap({frame}: {frame: number}) {
  const {caption,start} = storyboard(frame);
  const words = caption.split(' ');
  return <svg width="1080" height="1920" fontFamily="DejaVu Sans, sans-serif" fontWeight="900" textAnchor="middle">
    <EditorialSplitStage left={<Lane f={frame} left/>} right={<Lane f={frame} left={false}/>}/>
    <text x="490" y={1570+12*(1-ease(frame,start,8))} stroke={ink} strokeWidth="17" strokeLinejoin="round" paintOrder="stroke" fontSize="67">
      {words.map((word,i) => <tspan key={i} fill={i===Math.min(words.length-1,Math.floor((frame-start)/18)) ? gold : 'white'}>{i?' ':''}{word}</tspan>)}
    </text>
  </svg>;
}
