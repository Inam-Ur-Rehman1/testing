import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import type { LayoutKit, Sfx } from "./kit";
import { fr, TICK } from "./spec";
import { PUSHUP_BEATS as b, pushupRep, repContacts } from "./pushup500Timing";

const SCENE = "race/pushup-500-3d.mp4";
const EGO = "#ffb554";
const DISCIPLINE = "#73eaff";
const STAGES: [number, string][] = [
  [0, "SAME START. 500 TO FINISH."],
  [b.boast, "EGO WANTS AN AUDIENCE"],
  [b.disciplineDrop, "DISCIPLINE HITS THE MAT"],
  [b.disciplineAgain, "HE RESETS AND KEEPS GOING"],
  [b.wristStrain, "EGO STARTS TO STRUGGLE"],
  [17.35, "DISCIPLINE HOLDS THE PACE"],
  [b.egoDrop, "EGO LOSES HIS RHYTHM"],
  [b.tapeContact, "EGO WRAPS HIS WRIST"],
  [b.egoAgain, "EGO TRIES AGAIN"],
  [b.pass, "DISCIPLINE TAKES THE LEAD"],
  [b.win, "DISCIPLINE FINISHES"],
];
const REVERSE_STAGES = [...STAGES].reverse();

const pill = (y: number, name: string, count: number, color: string) => (
  <g transform={`translate(137 ${y})`}>
    <rect width={238} height={67} rx={15} fill="#081421" fillOpacity=".94" stroke={color} strokeOpacity=".9" strokeWidth="2" />
    <text x="16" y="40" fontSize="19" fontWeight="750" letterSpacing="1.4" fill={color}>{name}</text>
    <text x="219" y="46" textAnchor="end" fontSize="38" fontWeight="850" fill="#f4feff">{count}</text>
  </g>
);

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;
  const stage = REVERSE_STAGES.find(([start]) => start <= time)?.[1] ?? STAGES[0][1];
  return (
    <AbsoluteFill>
      <OffthreadVideo src={staticFile(SCENE)} muted style={{ width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, fontFamily: sans }}>
        {time < b.verdict ? (
          <>
            <text x="490" y="279" textAnchor="middle" fill="#f4fcff" fontSize="72" fontWeight="900" letterSpacing="3">500 PUSH-UPS</text>
            <text x="490" y="332" textAnchor="middle" fill="#b4d2e4" fontSize="27" fontWeight="800" letterSpacing="2.1">{stage}</text>
            {pill(409, "EGO", pushupRep("ego", time).count, EGO)}
            {pill(980, "DISCIPLINE", pushupRep("discipline", time).count, DISCIPLINE)}
          </>
        ) : (
          <>
            <rect x="122" y="221" width="736" height="109" rx="19" fill="#0a1626" stroke="#4a879a" strokeWidth="2" />
            <text x="490" y="287" textAnchor="middle" fill={DISCIPLINE} fontSize="43" fontWeight="900" letterSpacing="1">WHY DISCIPLINE WON</text>
            <rect x="122" y="353" width="736" height="456" rx="30" fill="#07111e" fillOpacity=".97" stroke="#2c556c" strokeWidth="3" />
            <g textAnchor="middle" fontWeight="800" letterSpacing=".6">
              <text x="300" y="440" fill={EGO} fontSize="34">EGO</text>
              <text x="674" y="440" fill={DISCIPLINE} fontSize="34">DISCIPLINE</text>
              <path d="M490 466V684 M155 468H825" stroke="#4a6679" strokeWidth="2" />
              <text x="300" y="529" fill="#f1e8dc" fontSize="29">Rushed</text>
              <text x="674" y="529" fill="#e3f8ff" fontSize="29">Kept the pace</text>
              <text x="300" y="594" fill="#f1e8dc" fontSize="29">Feared losing</text>
              <text x="674" y="594" fill="#e3f8ff" fontSize="29">Learned from falling</text>
              <text x="300" y="659" fill="#f1e8dc" fontSize="29">Sought applause</text>
              <text x="674" y="659" fill="#e3f8ff" fontSize="29">Focused on progress</text>
              <text x="490" y="760" fill="#fff0cc" fontSize="31">WHAT KEPT YOU GOING?</text>
            </g>
          </>
        )}
      </svg>
    </AbsoluteFill>
  );
};

const CONTACTS: readonly [string, number, number][] = [
  ["deep-hit", b.disciplineContact, 0.28],
  ["tap", b.disciplineAgain, 0.20],
  ["crash", b.egoContact, 0.26],
  ["scribble", b.tapeContact, 0.28],
  ["tap", b.egoAgain, 0.20],
  ["chime", b.win, 0.27],
];
const REP_SFX: Sfx[] = (["ego", "discipline"] as const).flatMap((name) =>
  repContacts(name).map((at) => ({ name: "rep", at: fr(at), volume: name === "ego" ? 0.12 : 0.10 })),
);

export const pushup500: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: 850 }),
  wide: () => ({ x: 540, y: 850 }),
  impacts: () => [],
  sfx: (race) => [
    ...REP_SFX,
    ...CONTACTS.map(([name, time, volume]) => {
      const underVoice = race.voiceover?.some(({ at, dur }) => time >= at - 0.12 && time <= at + dur + 0.12);
      return { name, at: Math.round(time * TICK), volume: underVoice ? volume * 0.65 : volume };
    }),
  ],
};
