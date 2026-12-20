import React from 'react';
import {pose, type Mood, type Outfit} from './motion';

const cloth = {
  vest: '#995331', navy: '#2b476c', tan: '#e2ac6d',
  jacket: '#343242', hoodie: '#148a92', sweater: '#da5748',
};
const ink = '#16131c';

function Mouth({mood, frame}: {mood: Mood; frame: number}) {
  if (mood === 'calm') return <path d="M-43 69 Q0 110 46 60" fill="none"/>;
  if (mood === 'worried') return <path d="M-42 91 Q-8 46 44 85" fill="none"/>;
  if (mood === 'grit') return <g fill="white">
    <rect x="-49" y="58" width="98" height="38" rx="15"/>
    <path d="M-47 77 H47 M-18 60 V94 M14 60 V94" strokeWidth="4"/>
  </g>;
  const width = mood === 'shock' ? 24 : 44;
  const height = mood === 'talk' ? 6 + Math.abs(Math.sin(frame * .32)) * 23 : 39;
  return <g transform={`translate(0 80) scale(${width / 44} ${height / 39})`}>
    <ellipse rx="44" ry="39" fill="#441c2a"/>
    <path d="M-31 20 Q-8 -3 32 20 Q3 49 -31 20" fill="#ff807a" stroke="none"/>
  </g>;
}

type Props = {
  frame: number;
  outfit: Outfit;
  stressed?: boolean;
  expression?: Mood;
  glasses?: boolean;
  headphones?: boolean;
  cup?: boolean;
  grip?: {x: number; y: number};
  branded?: boolean;
  hideArms?: boolean;
};

export function EditorialCartoonActor({
  frame, outfit, stressed = false, expression, glasses = outfit === 'vest' || outfit === 'jacket',
  grip, hideArms = false, branded = true, headphones = outfit === 'navy', cup = outfit === 'vest',
}: Props) {
  const p = pose(frame, stressed);
  const mood = expression ?? p.mood;
  const color = cloth[outfit];
  const casual = outfit === 'hoodie' || outfit === 'sweater';
  const vintage = outfit === 'vest';
  const hair = vintage ? '#eee0cb' : '#312635';
  const skin = vintage ? '#f8bd82' : '#e99967';
  const hand = cup ? 102 - p.sip * 47 : 128 + 35 * p.alarm;
  const lift = p.handY;
  return <g stroke={ink} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
    <g fill={ink}>
      {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
        <path d="M43 1170 L55 1270 L65 1380" fill="none" strokeWidth="23"/>
        <path d="M49 1404 L50 1371 Q74 1364 106 1388 L106 1404Z"/>
      </g>)}
    </g>
    <g transform={`translate(0 ${p.y})`}>
      <path d="M-70 166 Q-111 177 -97 348 Q0 371 97 348 Q110 177 70 166Z" fill={color}/>
      <path d="M-89 269 Q-73 343 96 301 L94 344 Q0 365 -93 344Z" stroke="none" fill={ink} opacity=".23"/>
      {casual ? <>
        {outfit === 'hoodie' && <path d="M-79 159 Q-120 209 0 225 Q120 209 79 159 M-43 220 V253 M43 220 V253" fill={color}/>}
        {branded && <text y={grip ? 277 : 299} textAnchor="middle" stroke="none" fill="white" fontSize="56" fontFamily="sans-serif" fontWeight="900">CF</text>}
      </> : <>
        <path fill="#fff8df" d="M-63 157 L0 291 L63 157Z"/>
        <path fill={vintage ? '#287c7a' : '#e4433c'} d="M-19 172 H19 L10 201 L21 252 L0 288 L-21 252 L-10 201Z"/>
        <path fill={color} d="M-49 158 L0 298 L49 158 L86 205 L59 211 L74 232 L0 298 L-74 232 L-59 211 L-86 205Z"/>
        <circle cy="323" r="7" fill="#ffcc59" strokeWidth="4"/>
      </>}
      <g transform={`rotate(${p.tilt})`}>
        {headphones && <path d="M-151 0 C-164 -246 164 -246 151 0" strokeWidth="21" fill="none"/>}
        <rect x="-164" y="-9" width="328" height="61" rx="30" fill={skin}/>
        <path fill={skin} d="M-136 -38 C-145 -200 145 -200 136 -38 L132 59 Q130 152 0 157 Q-130 152 -132 59Z"/>
        <path d="M-124 58 Q-78 146 116 86 Q92 150 0 152 Q-108 149 -124 58" fill="#af4f3c" opacity=".3" stroke="none"/>
        <path fill={hair} d={vintage
          ? 'M-132 4 Q-179 -80 -132 -97 Q-142 -146 -62 -139 L-74 -91 Q-121 -92 -132 4 M132 4 Q177 -90 119 -110 Q91 -145 58 -132 L79 -96 Q111 -96 132 4'
          : 'M-133 0 Q-167 -55 -136 -96 L-159 -135 L-91 -130 Q-97 -162 -75 -174 Q-40 -151 29 -168 Q129 -198 119 -116 Q165 -102 134 0 L101 -104 Q43 -96 -83 -108Z'}/>
        {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
          <g transform={`translate(55 0) scale(1 ${p.eye})`}>
            <ellipse rx="46" ry="48" fill="white" strokeWidth="6"/>
            <circle cx={side * p.gaze} cy={p.sip * 15} r={20 - p.alarm * 7} fill={ink} stroke="none"/>
            <circle cx={side * (p.gaze - 5)} cy={p.sip * 15 - 6} r="5" fill="white" stroke="none"/>
          </g>
          {glasses && <circle cx="57" r="56" fill="none" strokeWidth="7"/>}
          <path transform={`rotate(${mood === 'grit' ? -24 : mood === 'worried' ? 25 : 0} 55 -64)`}
            d={`M22 -65 Q57 ${-83 - 32 * p.alarm} 93 -62`} strokeWidth="13" fill="none"/>
          {headphones && <rect x="127" y="-39" width="37" height="92" rx="17" fill="#36dcd4"/>}
        </g>)}
        <path d="M0 17 L-9 33 L6 33" fill="none" strokeWidth="5"/>
        <Mouth mood={mood} frame={frame}/>
      </g>
      {!hideArms && [-1, 1].map(side => {
        const x = grip?.x ?? (side === -1 && cup ? 128 : hand);
        const y = grip?.y ?? (side === 1 || stressed ? lift : 302);
        return <g key={side} transform={`scale(${side} 1)`}>
          <path d={`M86 193 L145 ${139 + y * .38} L${x} ${y}`} strokeWidth="20" fill="none"/>
          <circle cx={x} cy={y} r="23" fill={skin}/>
        </g>;
      })}
      {cup && <g transform={`translate(${hand - 51} ${lift - 11}) rotate(${p.sip * -15})`} fill="#fff8dd">
        <circle cx="40" r="17" fill="none"/>
        <path d="M-45 -18 H45 Q41 43 0 38 Q-41 43 -45 -18Z"/>
        <path d="M-33 2 H33" stroke="#158786"/>
      </g>}
    </g>
  </g>;
}
