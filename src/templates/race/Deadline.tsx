import React from "react";
import { sans } from "../../fonts";
import { W, FLOOR7, TILE_TOP } from "./Basement";

// "deadline" set (#16 cg-four-hours-left-claude, Meta Muse's FOR CLAUDE CODE queue, Dec 23 2026; dispatch Gemini Live Sync
// Dec 22, 11:10 PM PKT): the hero's spotless study the night before a deadline, chosen for the script's tone (owner, Dec 21
// 2026, 5:11 PM PKT: 2–3 prominent elements, dark cinematic light). The Option 7 seating, the table, the plain mug and the
// warm pendant stay (DarkLamp.tsx Option7 draws them); this file swaps the room: a sage-green wall over oak panelling, a
// wall calendar on the left with every day crossed out up to a circled FRI · DUE, a pin board under the lamp that reads
// "CoachFlow" over a colour-coded plan of sticky notes in perfect rows (PLAN v7), and a monitor on a standing desk on the
// right showing a blank page with a blinking cursor. As the last line ends ("Four hours, starting now") the hero finally
// starts: soft key taps, and the page fills with "Chapter 1" and its first lines.

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const DEADLINE = {
  calendar: { x0: 40, x1: 246, y0: 478, y1: 770 },
  board: { x: 540, y: 586, w: 430, h: 190 },
  monitor: { x0: 904, x1: 1070, y0: 640, y1: 790 },
  desk: { x0: 890, x1: 1080, top: 900 },
};

type Line = { at: number; dur: number };

export const DeadlineDefs: React.FC = () => (
  <defs>
    <linearGradient id="ddWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0a0f0b" />
      <stop offset="0.55" stopColor="#25342a" />
      <stop offset="1" stopColor="#1e2b22" />
    </linearGradient>
    <linearGradient id="ddOak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5a4127" />
      <stop offset="1" stopColor="#36261a" />
    </linearGradient>
    <radialGradient id="ddGlow" cx="0.5" cy="0.3" r="0.6">
      <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.26} />
      <stop offset="0.55" stopColor="#ffb766" stopOpacity={0.07} />
      <stop offset="1" stopColor="#000" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="ddScreenGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#e0f2fe" stopOpacity={0.22} />
      <stop offset="1" stopColor="#e0f2fe" stopOpacity={0} />
    </radialGradient>
  </defs>
);

// the hero starts typing as the last line ends
export const typingAt = (lines: Line[]) => {
  const last = lines[lines.length - 1];
  return last ? last.at + last.dur + 0.15 : 1e9;
};
// the key taps: ten soft taps over 1.2 s
export const typingTaps = (lines: Line[]) => Array.from({ length: 10 }, (_, i) => typingAt(lines) + i * 0.12 + (i % 3) * 0.02);

export const DeadlineRoom: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const railTop = TILE_TOP + 22;
  return (
    <>
      <rect x={0} y={0} width={W} height={railTop} fill="url(#ddWall)" />
      <rect x={0} y={railTop} width={W} height={FLOOR7 - railTop} fill="url(#ddOak)" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 92 + 14} y={railTop + 26} width={70} height={FLOOR7 - railTop - 52} rx={4} fill="none" stroke="#2a1d12" strokeWidth={3} />)}
      <rect x={0} y={TILE_TOP} width={W} height={22} fill="#6b4c2e" />
      <rect x={0} y={TILE_TOP} width={W} height={4} fill="#a07a50" opacity={0.7} />
      <rect x={0} y={FLOOR7} width={W} height={1920 - FLOOR7} fill="#2a1d13" />
      {Array.from({ length: 9 }, (_, r) => <line key={r} x1={0} y1={FLOOR7 + 40 + r * 58} x2={W} y2={FLOOR7 + 40 + r * 58} stroke="#1d130c" strokeWidth={3} />)}
      <rect x={0} y={FLOOR7 - 3} width={W} height={6} fill="#170f09" />
      <rect x={0} y={0} width={W} height={FLOOR7} fill="url(#ddGlow)" />
      <Calendar />
      <PlanBoard />
      <Monitor t={t} lines={lines} />
    </>
  );
};

// the wall calendar: every day crossed out up to Friday, circled in red, DUE
const Calendar: React.FC = () => {
  const { x0, x1, y0, y1 } = DEADLINE.calendar;
  const cw = (x1 - x0 - 24) / 7, ch = 36;
  return (
    <g>
      <rect x={x0 + 6} y={y0 + 8} width={x1 - x0} height={y1 - y0} rx={4} fill="#000" opacity={0.4} />
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={4} fill="#f5f1e6" />
      <rect x={x0} y={y0} width={x1 - x0} height={56} rx={4} fill="#b91c1c" />
      <text x={(x0 + x1) / 2} y={y0 + 38} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={24} letterSpacing={4} fill="#fff">DEADLINE</text>
      {Array.from({ length: 21 }, (_, i) => {
        const cx = x0 + 12 + (i % 7) * cw + cw / 2;
        const cy = y0 + 86 + Math.floor(i / 7) * (ch + 14);
        const due = i === 18;
        return (
          <g key={i}>
            <rect x={cx - cw / 2 + 2} y={cy - ch / 2} width={cw - 4} height={ch} fill="none" stroke="#d6d0c0" strokeWidth={1.5} />
            {i < 18 && <path d={`M${cx - 9},${cy - 9} L${cx + 9},${cy + 9} M${cx + 9},${cy - 9} L${cx - 9},${cy + 9}`} stroke="#dc2626" strokeWidth={3} opacity={0.75} />}
            {due && <circle cx={cx} cy={cy} r={19} fill="none" stroke="#dc2626" strokeWidth={4} />}
          </g>
        );
      })}
      <text x={(x0 + x1) / 2} y={y1 - 22} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={26} letterSpacing={3} fill="#b91c1c">FRI · DUE</text>
    </g>
  );
};

// the pin board under the lamp: "CoachFlow" over a colour-coded plan in perfect rows
const PlanBoard: React.FC = () => {
  const { x, y, w, h } = DEADLINE.board;
  const notes = ["#fde047", "#86efac", "#93c5fd", "#f9a8d4", "#fdba74", "#c4b5fd"];
  return (
    <g>
      <rect x={x - w / 2 + 8} y={y - h / 2 + 12} width={w} height={h} rx={8} fill="#000" opacity={0.45} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8} fill="#b08a5a" stroke="#4a3520" strokeWidth={8} />
      <rect x={x - 150} y={y - h / 2 + 14} width={300} height={70} rx={6} fill="#fffdf5" />
      <text x={x} y={y - h / 2 + 68} textAnchor="middle" fontFamily={sans} fontWeight={800} fontSize={54} letterSpacing={1} fill="#1f2937">CoachFlow</text>
      {Array.from({ length: 12 }, (_, i) => {
        const nx = x - w / 2 + 30 + (i % 6) * 64;
        const ny = y - 4 + Math.floor(i / 6) * 40;
        return (
          <g key={i}>
            <rect x={nx} y={ny} width={50} height={34} fill={notes[i % 6]} opacity={0.92} />
            <circle cx={nx + 25} cy={ny + 4} r={3} fill="#7f1d1d" />
            <line x1={nx + 8} y1={ny + 18} x2={nx + 42} y2={ny + 18} stroke="#374151" strokeWidth={2} opacity={0.5} />
          </g>
        );
      })}
      <text x={x + w / 2 - 22} y={y + h / 2 - 8} textAnchor="end" fontFamily={sans} fontWeight={700} fontSize={16} letterSpacing={2} fill="#3b2a18">PLAN v7</text>
    </g>
  );
};

// the monitor on the standing desk: a blank page and a blinking cursor, until the hero starts
const Monitor: React.FC<{ t: number; lines: Line[] }> = ({ t, lines }) => {
  const { x0, x1, y0, y1 } = DEADLINE.monitor;
  const d = DEADLINE.desk;
  const start = typingAt(lines);
  const k = clamp((t - start) / 1.3);
  const cursorOn = Math.floor(t * 1.8) % 2 === 0;
  const px = x0 + 14, pw = x1 - x0 - 28;
  const title = "Chapter 1".slice(0, Math.floor(clamp(k / 0.4) * 9));
  const bars = [0.92, 0.8, 0.88, 0.5];
  return (
    <g>
      <ellipse cx={(x0 + x1) / 2} cy={(y0 + y1) / 2} rx={150} ry={130} fill="url(#ddScreenGlow)" />
      {/* standing desk and the monitor's arm */}
      <rect x={d.x0} y={d.top} width={d.x1 - d.x0} height={18} rx={3} fill="#3f2d1d" />
      <rect x={d.x0 + 20} y={d.top + 18} width={14} height={FLOOR7 - d.top - 18} fill="#1f2937" />
      <rect x={d.x1 - 34} y={d.top + 18} width={14} height={FLOOR7 - d.top - 18} fill="#1f2937" />
      <rect x={(x0 + x1) / 2 - 6} y={y1} width={12} height={d.top - y1} fill="#374151" />
      {/* a neat stack of notebooks and a keyboard on the desk */}
      <rect x={d.x0 + 18} y={d.top - 12} width={120} height={12} rx={2} fill="#e5e7eb" />
      {["#2563eb", "#16a34a", "#dc2626"].map((c, i) => <rect key={c} x={d.x0 + 150 - i * 4} y={d.top - 14 - i * 10} width={44} height={9} rx={2} fill={c} />)}
      {/* the screen */}
      <rect x={x0 - 8} y={y0 - 8} width={x1 - x0 + 16} height={y1 - y0 + 16} rx={8} fill="#0f172a" />
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={3} fill="#f8fafc" />
      <rect x={x0} y={y0} width={x1 - x0} height={14} fill="#cbd5e1" />
      <text x={px} y={y0 + 46} fontFamily={sans} fontWeight={800} fontSize={20} fill="#0f172a">{title}</text>
      {bars.map((b, i) => {
        const kk = clamp((k - 0.4 - i * 0.14) / 0.14);
        return kk > 0 ? <rect key={i} x={px} y={y0 + 62 + i * 18} width={pw * b * kk} height={7} rx={3} fill="#64748b" /> : null;
      })}
      {k <= 0 && cursorOn && <rect x={px} y={y0 + 28} width={3} height={22} fill="#0f172a" />}
    </g>
  );
};
