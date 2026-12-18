import React from 'react';
import {Composition, registerRoot, useCurrentFrame} from 'remotion';
import {EditorialCartoonActor} from './EditorialCartoonActor';
import {EditorialSplitStage} from './EditorialSplitStage';
import {ease, pose} from './motion';

const ink = '#16131c';
function Study({frame}: {frame: number}) {
  return <>
    <rect x="-300" width="500" height="1920" fill="#ae6d4e"/>
    {Array.from({length: 7}, (_, i) => <rect key={i} x={i * 80 - 300} width="74" height="1920" fill="#8f5442"/>)}
    <svg x="-260" y="414" width="415" height="687">
      <rect width="415" height="687" fill="#ffde9a"/>
      <circle cx="310" cy="115" r="77" fill="#fff7ce"/>
      {[0,1,2].map(i => <path key={i} transform={`translate(${i*416 - frame*1.4} 0)`}
        fill="#bd9265" d="M0 300 L150 122 L214 206 L250 177 L416 300 V690 H0Z"/>)}
      {Array.from({length: 24}, (_, i) => <path key={i} transform={`translate(${i*64 - frame*4} ${250 + i%3*41})`}
        fill="#636b50" d="M0 0 L65 220 H30 L76 360 H-76 L-30 220 H-65Z"/>)}
    </svg>
    <rect x="-260" y="414" width="415" height="687" rx="22" fill="none" stroke="#563337" strokeWidth="28"/>
    <path d="M-196 414 V1100 M-270 485 H155" stroke="#563337" strokeWidth="18"/>
    <path d="M-300 1280 H200 V1920 H-300Z" fill="#bf8862"/>
    <path d="M-300 1270 H200" stroke="#563337" strokeWidth="26"/>
    <path d="M-300 1360 L200 1304 V1487 L-300 1680" fill="#ffcc81" opacity=".6"/>
  </>;
}

function Market({frame}: {frame: number}) {
  const drop = ease(frame, 32, 13);
  return <>
    <rect x="-200" width="600" height="1920" fill="#466278"/>
    <rect x="-200" y="1280" width="600" height="640" fill="#8096a2"/>
    {Array.from({length: 7}, (_, i) => <g key={i}>
      <rect x="-200" y={393 + 129*i} width="600" height="7" fill="#314156"/>
      <path stroke="#526779" strokeWidth="5" d={`M${i*91-200} 1280 l${i*95-275} 640`}/>
    </g>)}
    <rect x="-167" y="409" width="506" height="665" rx="19" fill="#1b293d" stroke="#101423" strokeWidth="16"/>
    {Array.from({length: 10}, (_, i) => <path key={i} d={`M-151 ${458 + 60*i} H318 M${i*47-136} 440 V1042`} stroke="#37475b" strokeWidth="3"/>)}
    <path d={`M-133 585 L-79 523 L-43 551 L6 468 L48 ${517+60*drop} L114 ${459+154*drop}`}
      stroke={drop > .5 ? '#ff6562' : '#56d9ac'} strokeWidth="17" strokeLinejoin="round" fill="none"/>
    {Array.from({length: 6}, (_, i) => <g key={i} transform={`translate(185 ${485 + i*93})`}>
      <rect width="110" height="14" fill={i%3 ? '#da6965' : '#54ad9d'}/>
      <rect y="29" width="71" height="10" fill="#8296ac"/>
    </g>)}
  </>;
}

function Demo() {
  const frame = useCurrentFrame();
  const {slam} = pose(frame, true);
  return <svg width="1080" height="1920" fontFamily="DejaVu Sans, sans-serif" fontWeight="900" textAnchor="middle">
    <EditorialSplitStage left={<>
      <Study frame={frame}/>
      <ellipse cy="1404" rx="151" ry="24" fill={ink} opacity=".3"/>
      <EditorialCartoonActor frame={frame} outfit="vest"/>
    </>} right={<>
      <Market frame={frame}/>
      <ellipse cy="1404" rx="151" ry="24" fill={ink} opacity=".3"/>
      {frame >= 126 && frame < 184 && [-1,1].map(side => {
        const t = (frame - 126) / 58;
        return <g key={side} transform={`translate(${side*(113+39*t)} ${1150 - 1300*t + 1590*t*t}) rotate(${side*260*t})`}>
          <rect x="-26" y="-37" width="52" height="74" stroke={ink} strokeWidth="4" fill="#fffbe5"/>
          <path d="M-17 -17 H16 M-17 -5 H16 M-17 7 H8" stroke="#747582" strokeWidth="4"/>
        </g>;
      })}
      <EditorialCartoonActor frame={frame} outfit="navy" stressed/>
      <g transform={`translate(0 ${slam * 6})`}>
        <path d="M-179 1183 H325 V1240 H-179Z M-156 1240 V1450 H-115 V1240Z M116 1240 V1450 H157 V1240Z"
          fill="#688496" stroke={ink} strokeWidth="10"/>
        <path d="M-85 1175 L-105 1056 Q-107 1034 -89 1034 H81 Q104 1034 100 1056 L85 1175Z" fill="#becbd2" stroke={ink} strokeWidth="9"/>
        <text y="1128" fontSize="54" fill="#213144">CF</text>
      </g>
    </>}/>
    {['CALM','STRESSED'].map((s,i) => <g key={s} transform={`translate(${295+i*390} 290)`}>
      <rect x="-168" y="-59" width="336" height="118" rx="16" fill={i ? '#ff7867' : '#71e1bd'} stroke={ink} strokeWidth="9"/>
      <text fontSize="53" y="19" fill={ink}>{s}</text>
    </g>)}
    <text x="490" y="1580" strokeWidth="16" stroke={ink} strokeLinejoin="round" paintOrder="stroke" fontSize="65" fill="white">
      {['Same news.', 'Two reactions.'][Number(frame >= 112)].split(' ').map((word, i) =>
        <tspan key={word} fill={i === Number(frame >= (frame < 112 ? 42 : 154)) ? '#ffdc41' : 'white'}>{i ? ' ' : ''}{word}</tspan>)}
    </text>
  </svg>;
}
const Root = () => <Composition id="EditorialContrast" component={Demo} durationInFrames={240} width={1080} height={1920} fps={60}/>;
registerRoot(Root);
