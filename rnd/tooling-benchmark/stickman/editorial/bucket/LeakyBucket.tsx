import React from 'react';
import {EditorialCartoonActor} from '../EditorialCartoonActor';
import {EditorialSplitStage} from '../EditorialSplitStage';
import {Camera} from '../Camera';
import {ease} from '../motion';
import {holes,seals,state} from './timeline';

const ink = '#191831';
const gold = '#ffdc42';
const blue = '#12b7f3';
const vessel = 'M-151 941 L-119 1197 Q-116 1210 -100 1210 H100 Q116 1210 119 1197 L151 941Z';

function Yard({warm}: {warm:boolean}) {
  return <>
    <rect x="-400" width="800" height="1920" fill={warm?'#f3d3ad':'#a7d9db'}/>
    <circle cx="-100" cy="476" r="161" fill="#fff6dd" opacity=".62"/>
    {[-315,-145,25,195].map((x,i)=><g key={x} transform={`translate(${x} ${710+i%2*97})`}>
      <rect width="156" height="700" fill={warm?'#d09e86':'#79abb7'}/>
      {[0,1,2,3].map(j=><path key={j} d={`M20 ${41+j*64}h116`} stroke="#fff" opacity=".28" strokeWidth="26" strokeDasharray="32 10"/>)}
    </g>)}
    <rect x="-400" y="1110" width="800" height="810" fill={warm?'#be816f':'#628fa0'}/>
    <path d="M-400 1110H400 M-400 1160H400 M-400 1270H400 M-400 1445H400 M-400 1750H400 M-120 1110L-390 1920 M120 1110L390 1920" stroke={ink} strokeWidth="7" opacity=".23"/>
    <ellipse cy="1320" rx="195" ry="42" fill={ink} opacity=".24"/>
  </>;
}

function Jug({amount}: {amount:number}) {
  return <g transform={`translate(-27 851) rotate(${amount*52})`} stroke={ink} strokeWidth="7" strokeLinejoin="round">
    <rect x="-143" y="-25" width="59" height="78" rx="21" fill="none" strokeWidth="13"/>
    <path d="M0 0 L-29 23 V60 Q-29 74 -44 74 H-106 Q-120 74 -120 59 V-38 H-42 L-34 -16Z" fill="#fffbeb"/>
    <path d="M-109 0 H-40 V57 H-109Z" fill={blue} stroke="none"/>
    <path d="M-108 13 H-89 M-108 31 H-82 M-108 48 H-89" stroke="#faffff" strokeWidth="5"/>
  </g>;
}

function Lane({f,repair}: {f:number;repair:boolean}) {
  const {patched,tilt,input,level,full}=state(f,repair);
  const accent = repair?'#53e2d1':'#ff7965';
  const surface = 1200 - level*2.45;
  const clip = repair?'rightTank':'leftTank';
  const tape = repair ? ease(f,220,26)-ease(f,520,20) : 0;
  const press = seals.reduce((n,t)=>n+ease(f,t-16,16)-ease(f,t,15),0);
  const rollX = -75+75*ease(f,310,58)+75*ease(f,407,58);
  const tired = repair?0:ease(f,540,100);
  const zoom = 1+.065*(ease(f,78,36)-ease(f,165,25))+.04*tape;
  const pool = repair ? 1-ease(f,500,390)*.7 : 1+ease(f,210,420)*.25;
  const tx = 129+(rollX-129)*(ease(f,246,32)-ease(f,502,18));
  const ty = repair ? 867+(260+30*press)*tape : 907;
  const angle = tilt*52*Math.PI/180;
  const gripX = -27-123*Math.cos(angle)-20*Math.sin(angle);
  const gripY = 851-123*Math.sin(angle)+20*Math.cos(angle);
  const mood = repair ? f<180?'worried':'calm' : f<180||tired?'worried':'panic';
  return <>
    <Yard warm={!repair}/>
    <Camera x={0} y={1100} zoom={zoom}>
      <ellipse cy="1310" rx={145*pool} ry={27*pool} fill={blue} stroke={ink} strokeWidth="5"/>
      <g transform={`translate(0 ${631+70*tired}) rotate(${tired*13}) scale(.86) translate(0 -838)`}>
        <EditorialCartoonActor frame={f%240} outfit={repair?'hoodie':'sweater'} expression={mood}
          branded={repair} hideArms/>
      </g>
      <g strokeLinecap="round">
        <path d="M-123 922V1283M123 922V1283" stroke={ink} strokeWidth="21"/>
        <path d="M-123 922V1277M123 922V1277" stroke="#697387" strokeWidth="9"/>
      </g>
      {input>0 && <path d={`M-27 851 Q${8+6*Math.sin(f*.3)} 872 0 974`} fill="none" stroke={blue} strokeWidth={31*input} strokeLinecap="round"/>}
      <g fill="none" stroke={ink} strokeWidth="17" strokeLinecap="round">
        <path d={`M${-67-32*tired} ${802+54*tired} Q-155 793 ${gripX} ${gripY}`}/>
        <path d={`M${67-32*tired} ${802+70*tired} Q145 807 159 ${ty}`}/>
      </g>
      <Jug amount={tilt}/>
      <circle cx={gripX} cy={gripY} r="17" fill="#ec9e65" stroke={ink} strokeWidth="6"/>
      {!repair && <circle cx="159" cy={ty} r="18" fill="#ec9e65" stroke={ink} strokeWidth="6"/>}
      <clipPath id={clip}><path d={vessel}/></clipPath>
      <path d={vessel} fill="#e9f5f0"/>
      <g clipPath={`url(#${clip})`}>
        <path transform={`translate(0 ${surface})`} d={`M-165 0 Q-80 ${Math.sin(f*.19)*15} 0 0 T165 0 V290 H-165Z`} fill={blue} stroke="#0071a6" strokeWidth="6"/>
        <path d="M-116 939L-92 1210" stroke="white" opacity=".52" strokeWidth="17"/>
        {input>0 && <path d={`M0 940 V${surface}`} stroke={blue} strokeWidth={21*input} opacity=".75"/>}
        <path d="M92 985h43 M92 1038h43 M92 1091h43 M92 1144h43" stroke={ink} strokeWidth="6"/>
      </g>
      <path d={vessel} fill="none" stroke={ink} strokeWidth="10"/>
      <rect x="-165" y="926" width="330" height="35" rx="14" fill={accent} stroke={ink} strokeWidth="9"/>
      <text y="1022" fill={ink} fontSize="39">GOALS</text>
      <text y="1105" fill={ink} fontSize="70">{level}%</text>
      {holes.map((x,i)=>{
        const sealed = i<patched;
        const sway = Math.sin(f*.27+i)*10;
        return <g key={x} transform={`translate(${x} 1177)`}>
          <path d="M-19 -12 L-3 -9 L9 -27 L11 -6 L24 5 L9 9 L0 27 L-8 8 L-24 6Z" fill={ink}/>
          {!sealed && <>
            <path d={`M0 0 Q${sway} 42 0 72 T${sway} 132`} stroke={blue} strokeWidth={15+input*11} fill="none"/>
            <path d={`M0 0 Q${sway} 42 0 72 T${sway} 132`} stroke="white" strokeWidth="5" strokeDasharray="20 26" strokeDashoffset={-f*5} fill="none"/>
            <ellipse cy="132" rx={18+sway*.7} ry="6" stroke="white" strokeWidth="4" fill="none"/>
          </>}
          {sealed && <g transform="rotate(-12)">
            <rect x="-34" y="-30" width="68" height="60" rx="6" fill={gold} stroke={ink} strokeWidth="6"/>
            <path d="M-18 0 L-4 13 L19 -13" stroke={ink} strokeWidth="8" fill="none"/>
            <circle r={36+ease(f,seals[i],18)*41} opacity={1-ease(f,seals[i],18)} fill="none" stroke="white" strokeWidth="7"/>
          </g>}
        </g>;
      })}
      {repair && <g transform={`translate(${tx} ${ty})`}>
        <path d={`M${159-tx} 0 Q${(159-tx)/2} ${tape*95} 0 0`} fill="none" stroke={ink} strokeWidth="16" strokeLinecap="round"/>
        <circle cx="21" cy="16" r="22" fill="#ec9e65" stroke={ink} strokeWidth="6"/>
        <path d="M20 0 H-19 V51 H20Z" fill={gold} stroke={ink} strokeWidth="5"/>
        <circle r="35" fill={gold} stroke={ink} strokeWidth="7"/>
        <circle r="15" fill="#fff9dc" stroke={ink} strokeWidth="5"/>
      </g>}
    </Camera>
    <rect x="-171" y="230" width="342" height="115" rx="17" fill={ink}/>
    {full && <g transform={`translate(98 288) scale(${.72*ease(f,929,19)})`}>
        <circle r="59" fill={gold} stroke={ink} strokeWidth="9"/>
        <path d="M0 -44L12 -14L45 -12L20 9L27 40L0 22L-27 40L-20 9L-45 -12L-12 -14Z" fill={ink}/>
      </g>}
    <text x={full ? -46*ease(f,929,19) : 0} y="305" fontSize="44" fill={accent}>{f<180?'SAME LEAK':repair?f<540?'SEAL IT':full?'FULL':'ONE POUR':f<540?'POUR MORE':'STILL LEAKS'}</text>
  </>;
}

export function LeakyBucket({frame}: {frame:number}) {
  return <svg width="1080" height="1920" fontFamily="DejaVu Sans, sans-serif" fontWeight="900" textAnchor="middle">
    <EditorialSplitStage left={<Lane f={frame} repair={false}/>} right={<Lane f={frame} repair/>}/>
    {frame>=975 && <g transform={`translate(490 ${1288+8*(1-ease(frame,975,15))})`}>
      <rect x="-380" y="-82" width="760" height="228" rx="32" fill={ink}/>
      <text y="8" fill="white" fontSize="55">DON’T POUR HARDER.</text>
      <text y="97" fill={gold} fontSize="55">PLUG THE LEAK FIRST.</text>
    </g>}
  </svg>;
}
