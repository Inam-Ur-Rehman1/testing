import React from 'react';
import { Camera } from '../Camera';
import { stage, typing, ease, ramp, coinLandings } from './timeline';
import { at, times, ink, skin, gold, Person, Face, Arm, Hand, Cash, Key } from './Art';

function Room({ f }: { f: number }) {
  const season = f < 597 ? 0 : f < 642 ? 1 : f < 687 ? 2 : 3;
  return (
    <>
      <rect width="1080" height="1920" fill="#f4e5cd" />
      <path d="M0 1500H1080V1920H0Z" fill="#d4ae8d" />
      <path d="M0 124H1080M0 148H1080" stroke="#d3b595" strokeWidth="10" />
      <path d="M490 0V85M890 0V85" strokeWidth="10" />
      <rect x="409" y="66" width="570" height="52" rx="23" fill="#fffdeb" />
      <path d="M408 123H971L1080 490H210Z" fill="#fffad8" opacity=".27" stroke="none" />
      <g strokeWidth="9">
        <rect
          x="-50"
          y="188"
          width="530"
          height="844"
          fill={['#90dbea', '#58617d', '#b1cbe1', '#ff9872'][season]}
        />
        {(season === 0 || season === 3) && (
          <circle
            cx="150"
            cy={season === 0 ? 350 : 645 - 6 * Math.min(45, f - 687)}
            r="93"
            fill="#ffe38a"
            stroke="none"
          />
        )}
        {times(6).map((i) => (
          <g key={i} transform={at(i * 80, 585 + ((i * 73) % 210))} strokeWidth="4">
            <rect width="80" height="400" fill={i % 2 ? '#698799' : '#47627c'} />
            {times(5).map((j) => (
              <path key={j} d={`M20 ${30 + j * 48}h14m12 0h14`} stroke="#ffebaf" strokeWidth="16" />
            ))}
          </g>
        ))}
        {(season === 1 || season === 2) &&
          times(80).map((i) => (
            <path
              key={i}
              d={`M${(i * 139 + i * i * 31) % 460} ${208 + ((i * 79 + i * i * 17 + f * (season === 1 ? 19 : 4)) % 780)}l${season === 1 ? '-10 24' : '1 1'}`}
              stroke="white"
              strokeWidth={season === 1 ? 4 : 11}
            />
          ))}
        <path d="M245 188V1020M0 510H479M0 994H480" strokeWidth="19" />
      </g>
      <path d="M0 1020H1080V1510H0" fill="#e0c0a3" stroke="none" />
      <path d="M0 1530H1080M0 1690H1080M0 1870H1080" opacity=".15" />
      {(stage(f) === 'desk' || stage(f) === 'portrait') && (
        <g transform={at(644, 489)}>
          <circle r="113" fill="#bf906b" stroke="none" cy="10" />
          <circle r="109" fill="#fffbdf" />
          {times(12).map((i) => (
            <path key={i} d="M0 -93V-82" transform={`rotate(${30 * i})`} />
          ))}
          <path d="M0 -55V0" strokeWidth="12" transform={`rotate(${134 + ease(f, 552, 180) * 720})`} />
          <path d="M0 -82V0" transform={`rotate(${f * 0.3 + ease(f, 552, 180) * 2880})`} />
          <circle r="9" fill="#f1553c" />
        </g>
      )}
      <g transform={at(788, 283)}>
        <rect x="-70" y="-46" width="140" height="92" rx="18" fill="#006c73" />
        <text y="22" fontSize="65" fill="white" stroke="none">
          CF
        </text>
      </g>
    </>
  );
}
function Desk({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g transform={at(x, y)}>
      <ellipse cx={w / 2} cy="190" rx={w * 0.62} ry="19" stroke="none" fill="#664333" opacity=".18" />
      <rect x={14} width={w - 28} height="188" fill="#a76244" />
      <rect width={w} height="36" rx="7" fill="#e49958" />
      <path strokeWidth="4" stroke="#83412d" fill="none" d={`M50 79h${w - 100}v82H50Z`} />
      <path d={`M28 56H${w - 26}`} stroke="#814333" />
    </g>
  );
}
function Bags() {
  return (
    <>
      {[0, 1].map((i) => (
        <g key={i} transform={at(696 + i * 110, 753 - i * 12, 0.82)}>
          <path d="M-44 -78V-116Q0 -162 44 -116V-78" fill="none" strokeWidth="15" />
          <rect x="-65" y="-89" width="130" height="104" rx="22" fill="#70412e" />
          <Cash x={0} y={-84} />
          <path d="M-66 -61H66V8H-66Z" fill="#ab6433" />
          <path d="M-9 -60H9V-16H-9Z" fill={gold} />
        </g>
      ))}
    </>
  );
}
function Upper({ f }: { f: number }) {
  const key = f >= 732,
    second = f >= 474 && !key;
  const start = second ? 493 : 124,
    end = second ? 520 : 154;
  const throwT = ramp(f, start, end - start),
    put = ease(f, end + 3, second ? 21 : 29);
  const reach = ease(f, 764, 28),
    take = ease(f, 792, 22);
  const grab = 1 - ease(f, start - (second ? 8 : 19), second ? 8 : 19);
  const x = key ? 582 - 32 * reach - 92 * take : 603 + 188 * grab - 167 * throwT - 101 * put;
  const y = key
    ? 712 - 8 * reach - 82 * take
    : 708 - 48 * grab + 241 * throwT - 210 * Math.sin(Math.PI * throwT) + 205 * put;
  const zoom = 1 + 1.52 * ease(f, 794, 20);
  return (
    <Camera x={465} y={645} zoom={zoom}>
      <PersonGroup x={674} y={532} f={f} role="boss">
        <Arm side={1} x={100} y={186} />
        <Arm
          side={-1}
          x={key ? -92 - 32 * reach + 53 * take : -75 + 188 * grab - 62 * Math.sin(Math.PI * throwT)}
          y={key ? 180 - 8 * reach : 176 - 48 * grab - 76 * Math.sin(Math.PI * throwT)}
        />
      </PersonGroup>
      <Desk x={495} y={752} w={479} />
      {second || key ? <Bags /> : times(5).map((i) => <Cash key={i} x={813} y={728 - i * 32} />)}
      {second && <Cash x={780} y={616 + 98 * ease(f, 474, 11)} />}
      {key && <Desk x={98} y={920} w={386} />}
      <PersonGroup x={275} y={key ? 590 : 784} f={f} role="manager">
        <Arm side={-1} x={-105} y={188} />
        <Arm
          side={1}
          x={key ? 114 + 161 * reach - 92 * take : 161 - 101 * put}
          y={key ? 166 - 52 * reach - 82 * take : 165 + 205 * put}
        />
      </PersonGroup>
      {!key && <Desk x={111} y={1010} w={381} />}
      {!key && <rect x="183" y="1070" width="281" height="98" fill={ink} />}
      <g transform={at(x, y)}>
        {key ? (
          <g transform={`rotate(${take * 26})`}>
            <Key />
          </g>
        ) : (
          <>
            <Cash x={0} y={0} />
            <Cash x={0} y={-34} />
          </>
        )}
      </g>
      {!key && (
        <g transform={at(176, 1110 - 40 * ease(f, end + (second ? 24 : 32), 8))}>
          <rect width="295" height="99" rx="6" fill="#cf8757" />
          <path d="M102 44H187" strokeWidth="17" />
        </g>
      )}
    </Camera>
  );
}
function PersonGroup({
  x,
  y,
  children,
  ...props
}: React.ComponentProps<typeof Person> & { x: number; y: number }) {
  return (
    <g transform={at(x, y)}>
      <Person {...props}>{children}</Person>
    </g>
  );
}
function Belt({ f }: { f: number }) {
  const fast = f >= 408,
    n = fast ? 12 : 5;
  return (
    <>
      <PersonGroup x={705} y={506} role="boss" f={f}>
        <Arm side={-1} x={-72} y={166} />
        <Arm side={1} x={91} y={188} />
      </PersonGroup>
      <Desk x={562} y={725} w={395} />
      {times(Math.min(6, 1 + Math.floor(f / 15))).map((i) => (
        <Cash x={fast ? 826 : 611} y={706 - i * 20} s={0.79} key={i} />
      ))}
      <Desk x={750} y={953} w={290} />
      <path d="M497 1134L615 709" strokeWidth="120" />
      <path d="M497 1134L615 709" stroke="#586177" strokeWidth="101" />
      {times(n).map((i) => {
        const t = ((i + f / typing(f)) % n) / n;
        return <Cash key={i} x={497 + t * 118} y={1134 - t * 425} s={fast ? 1.1 : 0.84} />;
      })}
    </>
  );
}
function Trophy() {
  return (
    <g fill={gold} strokeWidth="6">
      <path
        d="M-35 -115H-70Q-70 -60 -32 -64M35 -115H70Q70 -60 32 -64"
        fill="none"
        stroke={gold}
        strokeWidth="13"
      />
      <path d="M-49 -134H49Q48 -70 10 -60V-39H40V-20H-40V-39H-10V-60Q-48 -70 -49 -134Z" />
      <rect x="-85" y="-36" width="170" height="42" rx="6" fill={ink} />
      <text
        y="-7"
        fontSize="25"
        textLength="162"
        lengthAdjust="spacingAndGlyphs"
        stroke="none"
        fill="#fff5c8"
      >
        BEST WORKER
      </text>
    </g>
  );
}

function Foreground({ f }: { f: number }) {
  const age = ease(f, 566, 146),
    award = f >= 840,
    walk = (f >= 204 && f < 324) || (award && f < 960);
  const arrival = award ? 840 : 204,
    leave = award ? 934 : 274;
  const away = 1 - ease(f, arrival, 36) + ease(f, leave, award ? 25 : 49);
  const mx = 742 + 336 * away;
  const lift = ease(f, 972, 35);
  const drop = ease(f, 878, 24);
  const speed = typing(f);
  const hit = speed ? Math.cos((f * Math.PI) / speed) : 0;
  const sad = f >= 324 && f < 408;
  const seasons = f >= 552 && f < 732;
  const zoom = sad ? 1.38 : seasons ? 1.19 : f >= 960 ? 1.08 : 1;
  const shift = seasons ? -75 : sad ? -91 : f >= 960 ? -52 : 0;
  const pan = sad ? 108 : seasons ? 58 : 0;
  return (
    <g transform={`translate(${pan} ${shift})`}>
      <Camera x={414} y={1040} zoom={zoom}>
        {walk && <path d="M575 1279H1080V1440H575Z" fill="#c28e65" />}
        {walk && (
          <g transform={at(mx, 947 - 9 * Math.abs(Math.sin(f * 0.24)) * away)}>
            <Person role="manager" f={f} walk={35 * away * Math.sin(f * 0.25)}>
              {f < leave && (
                <Arm side={-1} x={award ? -72 + 75 * drop : -130} y={award ? 205 + 136 * drop : 239} />
              )}
              <Arm side={1} x={f >= leave ? 37 : 94} y={201} />
            </Person>
            {award && (
              <g transform={at(73, 233, 0.89)}>
                <Key />
              </g>
            )}
          </g>
        )}
        <g transform={`translate(281 1085) rotate(${speed === 5 ? 10 : age * 6} 0 211)`}>
          <Person role="worker" f={f} age={age} />
        </g>
        <Desk x={66} y={1324} w={920} />
        <path d="M318 1291H441L468 1326H301Z" fill="#f9f4db" />
        <path d="M335 1307H433" strokeDasharray="9 11" />
        <path d="M491 1221V1307M455 1310H532" strokeWidth="20" />
        <path d="M449 1111L534 1133V1260L449 1249Z" fill="#424458" />
        <path d="M449 1111V1249" stroke="#9eeae6" strokeWidth="10" />
        <g transform={at(281, 1085)}>
          <Arm
            side={-1}
            x={50 - 107 * ease(f, 960, 15) + 7 * lift}
            y={205 - 12 * hit - 118 * lift}
            old={age > 0.7}
          />
          <Arm side={1} x={124} y={205 + 12 * hit} />
        </g>
        {coinLandings.map((land, i) => {
          const t = ease(f, land - 14, 14);
          return (
            f >= land - 14 && (
              <g
                key={i}
                transform={`translate(${612 + (i ? 23 : -26) * t} ${1189 + 122 * t}) rotate(${180 * t})`}
              >
                <ellipse rx="20" ry="14" fill={gold} strokeWidth="5" />
                <path d="M-9 0H9" strokeWidth="3" stroke="#fff1a5" />
              </g>
            )
          );
        })}
        {award && (
          <g transform={at(f < 902 ? mx - 72 + 75 * drop : 745, 1210 + 101 * drop)}>
            <Trophy />
          </g>
        )}
        <g transform={`translate(${166 + 66 * lift} ${1249 - 110 * lift}) scale(${1 - 0.85 * lift} 1)`}>
          <rect x="-55" y="-66" width="110" height="132" fill="#ad5e31" />
          <rect x="-42" y="-53" width="84" height="106" fill="#6d4635" strokeWidth="4" />
          <path d="M-12 -5H10L31 50H5Z" fill="#b78758" strokeWidth="4" />
        </g>
      </Camera>
    </g>
  );
}
function Photo({ f }: { f: number }) {
  const wipe = ease(f, 1024, 56);
  return (
    <g transform={at(490, 881, 0.48 + 0.52 * ease(f, 1008, 15))}>
      <rect x="-307" y="-240" width="614" height="480" rx="11" fill="#af5c31" />
      <rect x="-279" y="-211" width="558" height="422" fill="#ffe5a1" />
      <circle cx="169" cy="-116" r="63" fill="#fffada" stroke="none" />
      <path d="M-274 19Q-145 -50 0 16T274 0V206H-274Z" fill="#acc77a" stroke="none" />
      {[0, -154, 0, 154].map((x, i) => (
        <g key={i} transform={at(x, i ? 94 : -78, i ? 0.71 : 1)}>
          <path
            d="M-99 152Q-104 56 0 48Q104 54 99 152"
            fill={['#ed7259', '#26b5ab', '#f9b430', '#7581dd'][i]}
          />
          {!i && <rect x="-111" y="-107" width="222" height="211" rx="98" fill="#542f30" />}
          <circle r="83" fill={skin} />
          <path
            d="M-82 -8Q-92 -106 0 -94Q97 -97 83 -9L39 -54Q-2 -23 -82 -8Z"
            fill={i === 2 ? '#a64b26' : '#542f30'}
          />
          <path d="M-53 3q13 -23 27 0M26 3q13 -23 27 0M-29 28Q0 72 29 28Z" fill="white" />
        </g>
      ))}
      <g clipPath="url(#glass)">
        <rect
          x={-278 + 556 * wipe}
          y="-209"
          width={556 * (1 - wipe)}
          height="418"
          fill="#978574"
          stroke="none"
        />
        {times(150).map((i) => (
          <circle
            key={i}
            cx={((i * 139) % 540) - 269}
            cy={((i * 47) % 396) - 198}
            r={((i * 139) % 540) + 9 < 556 * wipe ? 0 : (i % 9) + 2}
            fill="#e7d2b7"
            opacity=".57"
            stroke="none"
          />
        ))}
      </g>
      <g
        transform={at(-250 + 530 * wipe, 60 + 1120 * ease(f, 1080, 26) - 112 * Math.sin(Math.PI * wipe), 2.8)}
      >
        <path d="M-12 11L-13 920H17L10 12" fill={skin} strokeWidth="3" />
        <g strokeWidth="3">
          <Hand x={0} y={0} old />
        </g>
      </g>
    </g>
  );
}
export function BestWorker({ frame: f }: { frame: number }) {
  const shot = stage(f);
  return (
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      stroke={ink}
      strokeWidth="7"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill={ink}
      fontFamily="DejaVu Sans, sans-serif"
      fontWeight="bold"
      textAnchor="middle"
    >
      <defs>
        <clipPath id="glass" clipPathUnits="userSpaceOnUse">
          <rect x="-278" y="-209" width="556" height="418" />
        </clipPath>
      </defs>
      <Room f={f} />
      {shot === 'belt' && <Belt f={f} />}
      {shot === 'upper' ? (
        <Upper f={f} />
      ) : shot === 'portrait' ? (
        <Photo f={f} />
      ) : shot === 'tears' ? (
        <g transform={at(490, 840, 2.65 + 0.37 * ease(f, 1110, 89))}>
          <path d="M-121 380V224Q-70 41 91 138L131 382" fill="#079899" />
          <Face f={f} age={1} />
          <path d="M-117 192L106 164L118 350H-117Z" fill="#97452b" />
        </g>
      ) : (
        <Foreground f={f} />
      )}
    </svg>
  );
}
