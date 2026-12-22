import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Actor, Ball, Block } from './Actor';
import { lockedDialogue, ramp, state } from '../lamp/timeline';
import lock from './locked.json';
import sync from './sync.json';

const turns = lockedDialogue(lock, sync.starts);
const reveal = turns[5].start;
const ease = (x: number) => x * x * (3 - 2 * x);
const gold = '#e5aa53';
const oak = '#87482e';

function LivingRoom({ f }: { f: number }) {
  return (
    <>
      <color attach="background" args={['#17162a']} />
      <ambientLight intensity={1.02} />
      <directionalLight position={[300, 700, 550]} intensity={1.65} color="#ffe4bb" />
      <directionalLight position={[-500, 260, -250]} intensity={2.7} color="#46daff" />
      <pointLight position={[320, 224, 70]} intensity={410000} color="#ffb558" distance={980} />
      <Block p={[0, 0, -510]} size={[1400, 2100, 20]} color="#382d48" />
      <Block p={[0, -287, 0]} size={[1600, 18, 1800]} color="#603e42" />
      <Block p={[-280, 266, -475]} size={[500, 624, 18]} color="#121b34" />
      <Block p={[-280, 266, -458]} size={[458, 590, 12]} color="#1d557b" />
      <Ball p={[-401, 430, -439]} r={[58, 58, 6]} color="#ffefc2" glow />
      {Array.from({ length: 32 }, (_, i) => (
        <Block
          key={i}
          p={[-488 + ((i * 143) % 420), 553 - ((i * 173 + f * (0.8 + (i % 3) * 0.3)) % 570), -420]}
          size={[2, 21 + (i % 4) * 4, 2]}
          color="#75bdcf"
        />
      ))}
      <Block p={[-270, 270, -393]} size={[16, 600, 16]} color="#201d33" />
      <Block p={[-280, 250, -393]} size={[485, 16, 16]} color="#201d33" />
      <Block p={[318, 60, -220]} size={[9, 646, 9]} color={gold} />
      <mesh position={[318, 327, -210]}>
        <cylinderGeometry args={[59, 106, 135, 32]} />
        <meshStandardMaterial color="#ffbb70" emissive="#c95c22" />
      </mesh>
      <Ball p={[318, 260, -210]} r={[107, 9, 107]} color="#ffe7b2" glow />
      {[-1, 1].map((i) => (
        <group key={i} position={[-50 + i * 234, 0, 0]}>
          <Block p={[0, -168, 0]} size={[226, 125, 177]} color="#174151" />
          <Block p={[i * 93, -68, -65]} size={[55, 259, 87]} color="#286072" />
          <Ball p={[0, -110, 0]} r={[125, 27, 94]} color="#387782" />
          {[-74, 74].map((x) => (
            <Block key={x} p={[x, -246, 23]} size={[21, 64, 35]} color={oak} />
          ))}
        </group>
      ))}
      <Ball p={[-50, -274, 0]} r={[454, 6, 306]} color="#94624a" />
    </>
  );
}

export function Advice() {
  const f = useCurrentFrame();
  const { t, page, word, left, right } = state(f, turns, sync.mouth, []);
  const sip = f - lock.sips[0] * 60;
  const lift = ease(ramp(sip, 0, 47)) - ease(ramp(sip, 73, 125));
  const memory = f >= reveal;
  const zoom = 1 + 0.038 * ease(ramp(f, 0, 30)) - 0.038 * ease(ramp(f, 130, 205));
  return (
    <AbsoluteFill style={{ background: '#181528', fontFamily: 'DejaVu Sans', fontWeight: 700 }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        orthographic
        camera={{ position: [0, 0, 1500], near: 1, far: 3000, zoom: 1 }}
        gl={{ antialias: true, toneMapping: 0 }}
      >
        <LivingRoom f={f} />
        <group position={[-284, 108, 0]} scale={zoom}>
          <Actor f={f} dad={false} lift={0} open={left} />
        </group>
        {memory ? (
          <group position={[184, 32, 80]}>
            <Block p={[0, 0, -33]} size={[257, 318, 23]} color={oak} />
            <Block p={[0, 0, -19]} size={[240, 300, 8]} color={gold} />
            <Block p={[0, 0, -10]} size={[224, 285, 8]} color="#325e79" />
            <group position={[0, 62, 15]} scale={0.48}>
              <Actor f={0} dad portrait lift={0} open={0} />
            </group>
            <Block p={[0, -126, 87]} size={[231, 53, 10]} color={gold} />
            <Block p={[0, -175, 0]} size={[302, 28, 218]} color={oak} />
          </group>
        ) : (
          <group position={[184, 108, 0]}>
            <Actor f={f} dad lift={lift} open={right} />
          </group>
        )}
      </ThreeCanvas>
      <AbsoluteFill
        style={{
          background: 'linear-gradient(#0e0924b0,transparent 33%,transparent 60%,#100c20eb 75%,#100c20)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 317,
          top: 246,
          width: 346,
          lineHeight: '76px',
          borderRadius: 12,
          textAlign: 'center',
          fontSize: 49,
          color: '#331d16',
          border: '4px solid #794824',
          background: 'linear-gradient(110deg,#d08b46,#ffedbd,#e8ad60)',
          boxShadow: '0 6px 14px #130d20',
        }}
      >
        CoachFlow
      </div>
      {memory && (
        <div
          style={{
            position: 'absolute',
            left: 609,
            top: 1027,
            width: 230,
            textAlign: 'center',
            fontSize: 35,
            color: '#321a15',
          }}
        >
          DAD
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          top: 1310,
          left: 100,
          width: 780,
          textAlign: 'center',
          fontSize: 52,
          lineHeight: '69px',
          textShadow: '0 3px 6px #000',
        }}
      >
        {page.lines.map((line, i) => (
          <div key={i}>
            {line.map((k, j) => (
              <span key={k} style={{ color: k === word ? '#ffcf7d' : '#fffaf2' }}>
                {j ? ' ' : ''}
                {t.words[k]}
              </span>
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}
