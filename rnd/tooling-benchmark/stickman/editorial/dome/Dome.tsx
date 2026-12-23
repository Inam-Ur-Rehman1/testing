import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Friend, pulse } from './Friends';
const { sin, cos } = Math;
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
function random(i: number) {
  const r = sin(500 + i * 13.81) * 43758.54;
  return r - Math.floor(r);
}
const dust = seq(76),
  stars = seq(420);
const gold = '#ffcd85';
export function Sky({ f }: { f: number }) {
  const t = f / 60;
  const dark = pulse(f, 5340, 5460, 5670, 5840);
  const leave = pulse(f, 6710, 6990, 7210, 7290);
  const light = 0.96 + 0.025 * sin(5 * t) + 0.015 * sin(11 * t);
  const zoom = 1 + 0.067 * sin(t * 0.06) + 0.09 * pulse(f, 3500, 4360, 4740, 5440);
  return (
    <svg width="1080" height="1920" viewBox="0 0 576 1024" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="sky" cx="50%" cy="68%" r="66%">
          <stop stopColor="#ffbe76" />
          <stop offset=".19" stopColor="#dc8176" />
          <stop offset=".39" stopColor="#7e507f" />
          <stop offset=".68" stopColor="#283064" />
          <stop offset="1" stopColor="#080b29" />
        </radialGradient>
        <radialGradient id="mist">
          <stop stopColor="#a2d3f7" stopOpacity=".56" />
          <stop offset="1" stopColor="#8285ee" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="lamp">
          <stop stopColor="#fffde2" />
          <stop offset=".13" stopColor="#ffe0a2" stopOpacity=".95" />
          <stop offset=".42" stopColor="#ffb352" stopOpacity=".47" />
          <stop offset="1" stopColor="#fa8637" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="velvet" x2="0" y2="1">
          <stop stopColor="#60324a" />
          <stop offset=".1" stopColor="#361d39" />
          <stop offset="1" stopColor="#0a0b22" />
        </linearGradient>
        <linearGradient id="beam" x2="0" y2="1">
          <stop stopColor="#fff3cf" stopOpacity="0" />
          <stop offset="1" stopColor="#fff4c2" stopOpacity=".5" />
        </linearGradient>
        <clipPath id="ceiling">
          <path d="M-110 537V-80H686V537Q288 640 -110 537" />
        </clipPath>
        <g id="seat">
          <rect
            width="74"
            height="86"
            rx="15"
            fill="url(#velvet)"
            stroke="#08091d"
            strokeWidth="3"
          />
          <path d="M4 20Q3 4 20 4H54Q69 4 70 20" fill="none" stroke="#c17562" opacity=".7" />
          <path d="M10 20V68M64 20V68" stroke="#22142e" fill="none" />
        </g>
      </defs>
      <rect width="576" height="1024" fill="#07091c" />
      <g transform={'translate(288 520) scale(' + zoom + ') translate(-288 -520)'}>
        <g clipPath="url(#ceiling)">
          <rect x="-120" y="-60" width="820" height="710" fill="url(#sky)" />
          <g opacity={(1 - dark * 0.95) * (1 - leave * 0.93)}>
            <g transform={'rotate(' + t * 0.66 + ' 287 263)'}>
              {seq(44).map((i) => (
                <ellipse
                  key={i}
                  cx={i * 23 - 210}
                  cy={i * 13 - 25 + random(i) * 68}
                  rx={60 + random(i) * 90}
                  ry={24 + random(i) * 47}
                  fill="url(#mist)"
                  opacity={0.19 + 0.08 * sin(i + t * 0.45)}
                  transform={'rotate(29 ' + (i * 23 - 210) + ' ' + (i * 13 - 25) + ')'}
                />
              ))}
              {stars.map((i) => (
                <circle
                  key={i}
                  cx={random(i) * 870 - 145}
                  cy={random(i + 520) * 890 - 170}
                  r={0.38 + random(i + 401) ** 6 * 1.25}
                  fill={i % 6 ? '#f0edff' : gold}
                  opacity={0.72 + 0.27 * sin(i + 2 * t)}
                />
              ))}
              {seq(6).map((i) => (
                <g
                  key={i}
                  transform={
                    'translate(' + (110 + random(i) * 352) + ' ' + (95 + random(i + 57) * 240) + ')'
                  }
                >
                  <circle r="22" fill="url(#mist)" />
                  <path d="M-6 0L-1 -1L0 -9L1 -1L6 0L1 1L0 9L-1 1Z" fill="#fff7db" />
                </g>
              ))}
            </g>
          </g>
          {seq(9).map((i) => (
            <path
              key={i}
              d={
                'M' + (i * 110 - 152) + ' 600 Q' + (i * 85 - 52) + ' 150 ' + (i * 45 + 108) + ' -40'
              }
              stroke="#030724"
              strokeOpacity=".25"
              strokeWidth="1"
              fill="none"
            />
          ))}
          <path
            d="M-70 107 Q288 -76 646 107M-70 310 Q288 212 646 310M-70 476 Q288 522 646 476"
            stroke="#140e31"
            strokeOpacity=".28"
            fill="none"
          />
          <rect
            x="-60"
            y="-20"
            width="700"
            height="640"
            fill="#06081d"
            opacity={dark * 0.84 + leave * 0.63}
          />
          <g transform="translate(288 350)">
            <circle r={49 + 4 * sin(2 * t)} fill="url(#lamp)" opacity={light} />
            <path d="M-12 0L-2 -2L0 -17L2 -2L12 0L2 2L0 17L-2 2Z" fill="#fffde9" />
          </g>
        </g>
        <path d="M-80 408Q288 -250 656 408L656 -100H-80Z" fill="#05071a" opacity=".65" />
        <path
          d="M-80 415Q288 -240 656 415M-80 400Q288 -258 656 400"
          stroke="#626392"
          opacity=".65"
          strokeWidth="2"
          fill="none"
        />
        <path d="M-110 537Q288 640 686 537" fill="none" stroke={gold} strokeWidth="5" />
        <path
          d="M249 585V459Q288 434 327 459V585"
          fill="#261833"
          stroke="#ea9e61"
          strokeWidth="3"
        />
        <path d="M288 448V580" stroke="#fcd785" strokeWidth="2" />
        <ellipse cx="288" cy="506" rx="163" ry="174" fill="url(#lamp)" opacity={light * 0.92} />
        {seq(24).map((i) => (
          <circle key={i} cx={i * 30 - 58} cy={606 - (i - 11.5) ** 2 * 0.33} r="2" fill={gold} />
        ))}
        {seq(3).map((j) => (
          <g
            key={j}
            transform={'translate(288 ' + (609 + j * 62) + ') scale(' + (1 + j * 0.24) + ')'}
          >
            {seq(10).map((i) => (
              <use
                key={i}
                href="#seat"
                x={(i - 5) * 78 + (i < 5 ? -22 : 22)}
                y={-((i - 4.5) ** 2) * 1.3}
              />
            ))}
          </g>
        ))}
        <g transform="translate(-29 20) scale(1.1)">
          <path d="M68 583H508L491 607H85Z" fill="#18132c" stroke="#a55f57" />
          <path d="M68 582H508" stroke={gold} strokeWidth="4" />
          <path d="M99 607L88 722H105L115 607M477 607L488 722H471L461 607" fill="#0c0c23" />
          <Friend f={f} left />
          <Friend f={f} left={false} />
          <circle cx="288" cy="562" r="54" fill="url(#lamp)" opacity={light} />
          <path
            d="M278 579V552H298V579ZM281 552Q288 535 295 552"
            fill="none"
            stroke="#48283a"
            strokeWidth="3"
          />
          <rect x="281" y="555" width="14" height="22" fill="#fff8c8" />
        </g>
        {dust.map((i) => (
          <circle
            key={i}
            cx={random(i + 900) * 600 + 12 * sin(t * 0.5 + i)}
            cy={625 - ((random(i) * 510 + t * (3 + (i % 5))) % 510)}
            r={0.55 + (i % 4) * 0.22}
            fill="#fffacd"
            opacity={0.25 + 0.23 * sin(i + t)}
          />
        ))}
      </g>
      <g transform={'translate(288 ' + (886 + zoom * 18) + ')'}>
        {[-1, 1].map((s) => (
          <path
            key={s}
            d={
              'M0 -53L' +
              (s * 302 + sin(t * 0.43) * 60) +
              ' -660L' +
              (s * 194 + sin(t * 0.43) * 62) +
              ' -660Z'
            }
            fill="url(#beam)"
            opacity={0.19 * (1 - dark) * (1 - leave)}
          />
        ))}
        <path d="M-185 140V54H185V140" fill="#040617" />
        <circle r="120" fill="url(#lamp)" opacity={light * 0.48} />
        <path
          d="M-113 -60V0A113 113 0 0 0 113 0V-60"
          stroke="#100e24"
          strokeWidth="21"
          fill="none"
        />
        <circle r="91" fill="#070a22" stroke="#936065" strokeWidth="3" />
        <g transform={'rotate(' + t * 1.9 + ')'}>
          {seq(8).map((i) => (
            <g key={i} transform={'rotate(' + i * 45 + ')'}>
              <circle cy="-64" r="16" fill="#201834" stroke="#595076" />
              <circle
                cy="-64"
                r="10"
                fill={gold}
                opacity={(1 - dark) * (1 - leave) * (0.5 + 0.35 * sin(i + t))}
              />
            </g>
          ))}
        </g>
        <circle r="31" fill="#15122a" stroke="#d1855c" strokeWidth="4" />
        <circle r="22" fill="url(#lamp)" opacity={light} />
      </g>
    </svg>
  );
}
export const Dome = () => <Sky f={useCurrentFrame()} />;
