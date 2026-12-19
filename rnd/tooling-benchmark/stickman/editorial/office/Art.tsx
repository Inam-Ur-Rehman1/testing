import React from 'react';
import { ease, claps } from './timeline';
export const ink = '#231e30',
  skin = '#ffbf88',
  gold = '#ffbf30';
export const at = (x: number, y: number, s = 1) => `translate(${x} ${y}) scale(${s})`;
export const times = (n: number) => Array.from({ length: n }, (_, i) => i);
export function Hand({ x, y, old = false }: { x: number; y: number; old?: boolean }) {
  return (
    <g transform={at(x, y)} fill={skin}>
      <circle r="23" />
      <path d="M-17 -12q-6 -25 10 -17l8 13" strokeWidth="5" />
      {old && <path d="M-7 2l12 4m-15 3l12 4" strokeWidth="3" />}
    </g>
  );
}
export function Arm({ x, y, side, old }: { x: number; y: number; side: number; old?: boolean }) {
  return (
    <>
      <path d={`M${side * 54} 130 Q${side * 112} ${y + 28} ${x} ${y}`} strokeWidth="19" fill="none" />
      <Hand {...{ x, y, old }} />
    </>
  );
}
export function Face({ f, role = 'worker', age = 0 }: { f: number; role?: string; age?: number }) {
  const worker = role === 'worker',
    boss = role === 'boss',
    sad = worker && ((f >= 250 && f < 366) || age > 0.35),
    grit = worker && f >= 366 && age <= 0.35;
  const gray = Math.round(43 + 192 * age);
  const hair = worker ? `rgb(${gray},${gray - 5},${gray + 5})` : boss ? '#90919e' : '#a34628';
  return (
    <g fill={skin}>
      <rect x="-117" y="-4" width="234" height="44" rx="20" />
      <rect x="-96" y="-100" width="192" height="211" rx={boss ? 46 : 87} />
      <path
        d={
          boss
            ? 'M-96 2q-40 -84 33 -93l-9 46zM96 2q38 -78 -33 -93l10 46z'
            : 'M-94 3Q-124 -46 -99 -68L-118 -105L-62 -98L-58 -127Q-34 -109 27 -120Q115 -132 98 -63L94 -8L70 -65Q0 -45 -73 -63Z'
        }
        fill={hair}
      />
      {worker && (
        <path
          d="M-92 35Q-61 80 -33 61Q0 48 33 61Q65 79 92 35Q93 124 0 123Q-88 124 -92 35"
          fill={hair}
          opacity={age}
        />
      )}
      <path d="M-38 -44q35 -9 72 0m-61 -9q28 -6 52 -1" opacity={age} strokeWidth="3" fill="none" />
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <g
            transform={`translate(39 7) scale(1 ${1 - 0.3 * age - (f % 117 < 4 && f > 0 && f < 1110 ? 0.47 : 0)})`}
          >
            <ellipse rx="31" ry="35" fill="white" strokeWidth="5" />
            <circle
              cx={s * (worker ? (sad ? 5 : 11) : boss ? -11 : 9)}
              cy={sad ? 16 : role === 'manager' && f < 154 ? -9 : 5}
              r="15"
              fill={ink}
              stroke="none"
            />
            <circle cx="4" cy="1" r="5" fill="white" stroke="none" />
          </g>
          {role === 'manager' && <rect x="2" y="-29" width="78" height="74" rx="20" fill="none" />}
          <path
            d="M14 -33Q43 -48 68 -32"
            fill="none"
            strokeWidth="10"
            transform={`rotate(${sad ? 23 : grit ? -22 : 0} 39 -34)`}
          />
          <path d="M19 40q18 11 41 0m9 -11l14 4m-16 1l11 7" fill="none" strokeWidth="3" opacity={age} />
          {f >= 1110 && worker && (
            <g fill="#63cef6" stroke="#2889b9" strokeWidth="1.4">
              <ellipse cx="39" cy="26" rx="18" ry={7 * ease(f, 1110, 23)} />
              <path
                transform={at(52, 27 + 71 * ease(f, s === 1 ? 1133 : 1147, 49), ease(f, 1124, 14))}
                d="M0 -12Q17 9 0 10Q-16 9 0 -12"
              />
            </g>
          )}
        </g>
      ))}
      <path
        d={
          sad
            ? 'M-28 81Q0 53 28 81'
            : grit
              ? 'M-27 65H27V80H-27Z'
              : worker
                ? 'M-19 69H21'
                : 'M-42 59L38 56Q14 112 -42 59Z'
        }
        fill="white"
        strokeWidth="6"
      />
    </g>
  );
}
export function Person({
  role,
  f,
  age = 0,
  walk = 0,
  children,
}: React.PropsWithChildren<{ role: string; f: number; age?: number; walk?: number }>) {
  const worker = role === 'worker';
  const clap =
    (role === 'boss' ? f < 840 : role === 'manager' && f >= 840) && claps.some((t) => Math.abs(t - f) <= 6);
  const dx = 22 + Math.min(...claps.map((t) => Math.abs(t - f))) * 10;
  return (
    <g>
      {[-1, 1].map((s) => (
        <path key={s} d={`M${30 * s} 217l${s * walk} 102h-29`} strokeWidth="22" fill="none" />
      ))}
      <path
        d="M-55 98Q-83 138 -69 227H69Q82 131 52 98Z"
        fill={worker ? '#079899' : role === 'boss' ? '#273451' : '#a95a34'}
      />
      {worker ? (
        <text y="188" fill="white" fontSize="42" stroke="none">
          CF
        </text>
      ) : (
        <>
          <path d="M-48 107L0 196L48 107" fill="white" />
          <path
            d="M-13 109L-6 129L-14 163L0 184L14 163L6 129L13 109"
            fill={role === 'boss' ? '#f35149' : '#2abaaa'}
          />
        </>
      )}
      <g transform={at(worker ? age * 16 : 0, age * 12 + Math.sin(f * 0.12) * 2)}>
        <Face {...{ role, f, age }} />
      </g>
      {clap ? [-1, 1].map((s) => <Arm side={s} key={s} x={s * dx} y={157} />) : children}
    </g>
  );
}
export function Cash({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={at(x, y, s)} strokeWidth="5">
      <rect x="-52" y="-24" width="104" height="48" rx="5" fill="#41906e" />
      <rect x="-52" y="-29" width="104" height="34" rx="4" fill="#93df94" />
      <path d="M-11 -29H11V23H-11Z" fill="#fff2af" />
    </g>
  );
}
export function Key() {
  return (
    <g fill="#343345" strokeWidth="5">
      <circle cy="-38" r="15" fill="none" />
      <rect x="-24" y="-27" width="48" height="68" rx="12" stroke="#dedbea" />
      <path d="M-13 -7L0 6L13 -7M-12 20H12" stroke={gold} fill="none" />
    </g>
  );
}
