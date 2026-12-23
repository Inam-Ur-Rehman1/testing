import React from 'react';
import lock from './locked.json';
import sync from './sync.json';

const { sin, cos, PI } = Math;
const ramp = (x: number) => 0.5 - 0.5 * cos(PI * Math.min(1, Math.max(0, x)));
export const pulse = (f: number, a: number, b: number, c: number, d: number) =>
  ramp((f - a) / (b - a)) * ramp((d - f) / (d - c));
const ink = '#08091b',
  edge = '#ffcf89';
// Profile contours from scene 06, in its 576 x 1024 coordinates.
// Anchor each sleeve at the shoulder and solve the elbow from the wrist.
function sleeve(x: number, y: number, u: number, v: number, left: boolean) {
  const dx = u - x,
    dy = v - y,
    r = Math.hypot(dx, dy);
  const k = (Math.sqrt(Math.max(0, (left ? 42 : 36) ** 2 - (r * r) / 4)) / r) * (left ? 1 : -1);
  const elbow = [(x + u) / 2 - dy * k, (y + v) / 2 + dx * k];
  const p = 'M' + x + ' ' + y + ' L' + elbow.join(' ') + ' L' + u + ' ' + v;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={p} stroke="#bb8464" strokeWidth="20" />
      <path d={p} stroke={ink} strokeWidth="18" />
    </g>
  );
}
export function Friend({ f, left }: { f: number; left: boolean }) {
  const t = f / 60,
    phase = left ? 0 : 2.1;
  const scene = lock.scenes.find((s) => f >= s.start_frame && f < s.start_frame + s.speech_frames);
  const talking = scene?.speaker === (left ? 'A' : 'B');
  const jaw = talking ? (sync.mouth[f] ?? 0) / 15 : 0;
  const turn = Number(scene?.scene_id ?? 0);
  const at = scene ? f - scene.start_frame : 0;
  const active = scene ? pulse(at, 0, 28, scene.speech_frames - 32, scene.speech_frames) : 0;
  const gesture = talking
    ? active * (0.48 + 0.24 * sin(t * 3.4) + 0.15 * sin(t * 5.1) + 0.12 * sin(turn))
    : 0;
  const nod = !talking ? active * Math.pow(Math.max(0, sin(at * 0.035 + phase)), 6) : 0;
  const sipAt = Math.round(lock.sips[0] * 60) + 48;
  const sip = pulse(f, sipAt - 66, sipAt - 5, sipAt + 24, sipAt + 85);
  const breath = 1.6 * sin(t * 1.8 + phase) + 0.5 * sin(t * 3.3 + phase);
  const point = pulse(f, 0, 24, 91, 151) + pulse(f, 5931, 6030, 6120, 6200);
  const up = pulse(f, 6615, 6830, 7200, 7240);
  const lean =
    (left ? 1 : -1) *
    (2 * sin(t * 0.57 + phase) + 3 * gesture + 3 * nod + 5 * pulse(f, 4070, 4270, 4490, 4870));
  const tilt =
    (left ? 1 : -1) *
    (2 * sin(t * 1.4 + phase) + 6 * nod + 4 * gesture - 12 * up - (left ? 10 * point : 4 * sip));
  const x = left ? 197 : 378;
  const rest = pulse(f, sipAt - 107, sipAt - 65, sipAt + 81, sipAt + 118);
  const hx = left ? 232 + 23 * gesture + 7 * point : 355 - 26 * gesture + 15 * rest;
  const hy = left
    ? 535 - 45 * gesture - 63 * point + breath
    : 477 + 29 * gesture + breath + 65 * rest;
  const cx = 330 + 20 * sip,
    cy = 544 - 79 * sip + breath;
  return (
    <g fill={ink}>
      <path
        stroke={edge}
        strokeWidth="1.6"
        d={
          left
            ? 'M155 579Q137 508 185 526L216 546Q254 536 258 559Q258 572 216 581L155 581Z'
            : 'M422 580Q442 519 384 523L359 546Q322 537 318 558Q316 573 365 581L422 581Z'
        }
      />
      <g transform={'rotate(' + lean + ' ' + x + ' 569) translate(0 ' + breath + ')'}>
        <path
          d={
            left
              ? 'M154 580C143 549 135 479 179 478L206 472Q223 493 218 552L204 580Z'
              : 'M421 580C433 546 445 476 393 478L363 473Q347 503 364 556L376 580Z'
          }
        />
        <path
          d={left ? 'M208 479Q221 502 218 528' : 'M361 479Q351 498 356 530'}
          stroke={edge}
          strokeWidth="2"
        />
        <g transform={'rotate(' + tilt + ' ' + x + ' 476)'}>
          {left ? (
            <>
              <path d="M184 493L182 471C167 451 164 423 187 418Q206 407 220 416Q228 422 218 436L226 450L219 452L220 457L206 460L208 490Z" />
              <path
                d="M190 417Q208 407 221 416Q229 422 218 436L226 450L219 452L220 457"
                fill="none"
                stroke={edge}
                strokeWidth="2.4"
              />
              <path
                transform={'rotate(' + jaw * 18 + ' 204 460)'}
                d="M201 454L220 458L217 474Q214 478 200 475Z"
              />
              <path
                transform={'rotate(' + jaw * 18 + ' 204 460)'}
                d="M214 458L220 459L217 474L210 477"
                fill="none"
                stroke={edge}
                strokeWidth="2"
              />
            </>
          ) : (
            <>
              <path d="M392 490L395 462Q413 439 398 430Q398 418 386 418Q379 409 372 414Q361 409 357 419Q347 418 349 429Q342 437 352 443L346 458L354 460L352 464L366 466L366 488Z" />
              <path
                d="M390 419Q379 409 372 414Q361 409 357 419Q347 418 349 429Q342 437 352 443L346 458L354 460L352 464"
                fill="none"
                stroke={edge}
                strokeWidth="2.5"
              />
              <g transform={'rotate(' + -jaw * 18 + ' 370 467)'}>
                <path d="M375 459L352 465L355 477L374 483Z" />
                <path d="M353 465L355 477L362 479" stroke={edge} strokeWidth="1.8" />
              </g>
            </>
          )}
        </g>
        {!left && (
          <g>
            {sleeve(389, 510, cx + 9, cy + 7, false)}
            <g transform={'translate(' + cx + ' ' + cy + ') rotate(' + -32 * sip + ')'}>
              <rect x="-9" y="-5" width="19" height="23" rx="4" stroke={edge} />
              <ellipse rx="10" ry="2" cy="-5" stroke={edge} />
              <ellipse cx="8" cy="9" rx="8" ry="9" />
            </g>
          </g>
        )}
        {sleeve(left ? 176 : 401, 503, hx, hy, left)}
        <g
          transform={
            'translate(' +
            hx +
            ' ' +
            hy +
            ') rotate(' +
            (left ? -7 - 28 * gesture - 50 * point : 105 - 45 * gesture + 73 * rest) +
            ')'
          }
        >
          {left ? (
            <path
              stroke={edge}
              strokeWidth=".8"
              d="M-7 -5L0 -15Q5 -20 5 -13L5 -6L19 -11Q25 -11 22 -6L11 0L23 1Q28 5 22 6L10 6L18 12Q20 17 13 15L-3 9L-8 6"
            />
          ) : (
            <path d="M-8 -6Q-5 -12 6 -9L18 -3Q23 4 15 7L0 9L-9 6Z" />
          )}
        </g>
      </g>
    </g>
  );
}
