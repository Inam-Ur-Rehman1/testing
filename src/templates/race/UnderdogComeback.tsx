import React from "react";
import type { VideoSpec } from "../../types";
import { C, clock, Person, StoryStage, Text } from "../stories/StoryStage";
import { CAREERS, montageDay, storyActor, storyOptions, comebackState } from "../stories/story";

// Original observatory technician story: rejected apprentice repairs the team's failed beacon.
// Cold apprenticeship montage is an explicit DAY 1 -> DAY 365 time cut, not a race.
export const UnderdogComeback: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const options = storyOptions(video.story), setting = options.setting ?? "observatory", career = CAREERS[setting];
  const hero = storyActor(options,"hero","PERSISTENCE",0), red = storyActor(options,"mockerA","EGO",1), violet = storyActor(options,"mockerB","COMFORT",2);
  const t = clock(), s = comebackState(t), training = s.stage === "training", returned = s.stage === "return";
  const pulse = Math.sin(t * 7), repaired = s.repaired;
  const heroX = returned ? 600 : training ? 380 : 280;
  const plugX = returned ? 640 + 55 * s.connection : training ? 500 + 18 * pulse - 65 * s.slip : 440;
  const plugY = returned ? 956 : training ? 1034 + 153 * s.slip : 1070;
  const live = returned ? "DAY 365" : training ? `DAY ${montageDay(t)}` : "DAY 1";
  const callout = t < 2.1 ? "NOT SELECTED" : t >= 4.2 && t < 5.5 ? "STILL PRACTICING" : t >= 9 && t < 10.3 ? "NO AUDIENCE" : t >= 13.4 && t < 14.6 ? "GET BACK UP" : returned && t < 17.8 ? "THEY NEED HELP" : undefined;
  return <StoryStage t={t} hook="WHO WOULD YOU CHOOSE?" live={live} stamp="STILL SHOWED UP." callout={callout} music={video.story?.music ?? "race-track-5.mp3"} backdrop={options.backdrop === false ? undefined : "underdog-rain-bg.png"}>
    <rect x={100} y={430} width={780} height={850} fill={repaired ? "#3a3025" : "#1c3046"} fillOpacity={0.6}/>
    {/* Same recognisable observatory dome and low-voltage test bench through all time cuts. */}
    {setting === "observatory" && <><path d="M 120 745 A 370 280 0 0 1 860 745 Z" fill="#273d55" stroke="#7595af" strokeWidth={5}/>
    {[190, 290, 390, 490, 590, 690, 790].map((x) => <path key={x} d={`M ${x} 480 V 745 M 120 ${760 + (x % 80)} H 860`} stroke="#42617d" strokeWidth={3}/>)}
    <path d="M 150 710 L 300 555 L 510 615 L 660 485" fill="none" stroke="#9db3c8" strokeWidth={10}/>
    <rect x={625} y={478} width={170} height={62} rx={15} fill="#667f96" transform="rotate(-20 625 478)"/></>}
    {setting === "radio-station" && <g stroke="#8ba6bc" fill="none" strokeWidth={7}><path d="M 350 745 L 490 485 L 630 745 M 400 660 H 580 M 435 590 H 545 M 490 485 V 455"/><path d="M 455 500 Q 410 550 455 600 M 525 500 Q 570 550 525 600" stroke={repaired ? C.gold : C.red}/><rect x={150} y={600} width={180} height={120} rx={8}/><path d="M 175 665 h 30 l 15 -25 20 50 20 -25 h 40"/></g>}
    {setting === "greenhouse" && <g stroke="#8ba6bc" fill="none" strokeWidth={6}><path d="M 140 740 V 580 L 490 465 L 840 580 V 740 M 490 465 V 740 M 140 580 H 840"/>{[240,400,560,720].map(x=><g key={x}><path d={`M ${x} 735 V 625 m 0 55 q -65 -70 -70 -25 m 70 0 q 60 -75 70 -20`} stroke={repaired ? "#6ee7b7" : "#83956c"}/><rect x={x-45} y={715} width={90} height={35} fill="#52677a"/></g>)}</g>}
    {setting === "radio-station" && <circle cx={490} cy={485} r={11} fill={repaired ? C.gold : "#667f96"}/>}
    <Text x={490} y={466} size={26}>{career.label}</Text>
    <circle cx={490} cy={840} r={330} fill={repaired ? "url(#storyLight)" : "#101c2b"} opacity={repaired ? 1 : 0.35}/>
    {/* Workshop corrugation and service conduits carry real depth behind the figures. */}
    {Array.from({ length: 23 }, (_, i) => <path key={`rib${i}`} d={`M ${125 + i * 33} 765 V 1225`} stroke="#3b5269" strokeWidth={4}/>)}
    <path d="M 135 1145 H 840 M 135 1160 H 840" stroke="#50677b" strokeWidth={4}/>
    <path d="M 100 1230 H 880 V 1280 H 100 Z" fill={training ? "#35414b" : "#253345"}/>
    {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M ${115 + i * 51} 1233 l 12 35`} stroke="#52677a" strokeWidth={3}/>)}
    <rect x={650} y={850} width={165} height={205} rx={12} fill="#0f1e2f" stroke="#8ba6bc" strokeWidth={6}/>
    <rect x={675} y={876} width={115} height={45} rx={5} fill={repaired ? "#236749" : "#572734"}/>
    <path d="M 686 898 h 20 l 10 -12 10 24 10 -12 h 40" fill="none" stroke={repaired ? C.cyan : C.red} strokeWidth={5}/>
    <circle cx={710} cy={956} r={19} fill={repaired ? C.gold : "#06111c"} stroke={C.gold} strokeWidth={5}/>
    <Text x={734} y={1029} size={25}>12 V</Text>
    {/* The single tethered cable remains attached to the bench, including during the slip. */}
    <path d={`M 740 1055 C 700 1260 420 1240 ${plugX} ${plugY}`} fill="none" stroke={C.gold} strokeWidth={10}/>
    <rect x={plugX - 14} y={plugY - 9} width={28} height={18} rx={4} fill={C.gold}/>
    {repaired && setting === "observatory" && <><path d="M 710 478 L 620 1150 L 850 1150 Z" fill={C.gold} opacity={0.14}/><circle cx={757} cy={490} r={23} fill={C.gold}/></>}
    {/* Permanent raised observation deck and chairs: no floating mockers or spawned relaxation props. */}
    <path d="M 550 890 H 850 M 570 890 V 1230 M 835 890 V 1230" fill="none" stroke="#8ba6bc" strokeWidth={9}/>
    {[615, 775].map((x) => <path key={x} d={`M ${x - 38} 733 V 810 H ${x + 35} M ${x - 30} 810 V 885 M ${x + 28} 810 V 885`} fill="none" stroke="#506b82" strokeWidth={7}/>)}
    <rect x={returned ? 699 : 714} y={returned ? 1080 : training ? 792 : 742} width={26} height={44} rx={4} fill="#101827" stroke={violet.color} strokeWidth={3}/>
    {training && <><Text x={490} y={520} size={25}>{t < 9 ? "STILL SCROLLING" : "STILL SITTING"}</Text></>}
    {/* Two mockers keep their unique colours, then watch that same apprentice restore the beacon. */}
    <g>
      <Person x={returned ? 440 : 615} floor={returned ? 1220 : 885} color={red.color} lean={repaired ? -15 : 8 + 4 * Math.sin(t * 14)} crouch={training ? 50 : 0} mood={returned ? repaired ? "laugh" : "sad" : "laugh"} arms={returned ? [[repaired ? 515 : 475, repaired ? 1040 : 1065], [390, 1080]] : training ? undefined : [[550, 705], [665, 750]]}/>
      <Person x={returned ? 760 : 775} floor={returned ? 1220 : 885} color={violet.color} crouch={training ? 50 : 0} lean={returned ? -12 : 6} arms={training ? [[727, 812], [740, 800]] : undefined} mood={returned ? repaired ? "laugh" : "calm" : "laugh"}/>
    </g>
    <Text x={training ? 300 : returned ? 580 : 260} y={training ? 925 : returned ? 900 : 820} size={25} color={hero.color}>{hero.name}</Text>
    <Text x={returned ? 400 : 615} y={returned ? 880 : 580} size={25} color={red.color}>{red.name}</Text><Text x={returned ? 760 : 775} y={returned ? 880 : 615} size={25} color={violet.color}>{violet.name}</Text>
    <Person x={heroX} floor={1220} color={hero.color} badge vest={returned} lean={returned ? 16 : training ? 24 + 24 * s.slip : 38 + 3 * Math.sin(t * 9)} crouch={training ? 75 * s.slip : returned ? 0 : 30} mood={t < 4.2 ? "sad" : "calm"}
      step={training ? 8 * pulse : 0} arms={returned ? [[plugX - 8, plugY], [repaired ? 520 : 555, 1040]] : training ? [[plugX - 8, plugY], [heroX - 12, 1100 + s.slip * 70]] : [[340, 1105], [432, 1070]]}/>
    {!training && !returned && <><rect x={175} y={850} width={195} height={90} rx={8} fill="#131e2a" stroke={C.red} strokeWidth={4}/><path d="M 192 865 l 49 53 m 0 -53 l -49 53" stroke={C.red} strokeWidth={10}/><Text x={302} y={906} size={27}>CREW</Text></>}
    {training && <>{Array.from({ length: 33 }, (_, i) => { const x = 125 + (i * 71) % 730, y = 480 + (i * 113 + t * 330) % 730; return <path key={i} d={`M ${x} ${y} l -13 34`} stroke="#8bb7d4" strokeWidth={3} opacity={0.48}/>; })}
      <ellipse cx={380} cy={1224} rx={115} ry={14} fill="#64839b" opacity={0.55}/></>}
    {returned && <Text x={490} y={625} size={32} color={repaired ? C.gold : C.red}>{repaired ? career.role : career.failure}</Text>}
  </StoryStage>;
};
