import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Actor, Ball, Block } from '../advice/Actor';
import { lockedDialogue, ramp, state } from '../lamp/timeline';
import lock from './locked.json';
import sync from './sync.json';

const turns = lockedDialogue(lock, sync.starts);
const ease = (x: number) => x * x * (3 - 2 * x);

function Cabin({ f }: { f: number }) {
  return (
    <>
      <color attach="background" args={['#ffd499']} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[-400, 410, 600]} intensity={1.8} color="#ffdaa3" />
      <directionalLight position={[500, 370, -200]} intensity={2.1} color="#62dbff" />
      <Block p={[0, 100, -600]} size={[1400, 560, 20]} color="#bd6a49" />
      {Array.from({ length: 8 }, (_, i) => (
        <group key={i} position={[-536 + i * 155, 225, -550]}>
          <Block p={[0, 0, 0]} size={[105, 178, 12]} color="#f5bd8b" />
          <Block p={[0, 0, 9]} size={[88, 154, 12]} color="#38627a" />
          <Block p={[0, 26, 18]} size={[88, 6, 9]} color="#ecc091" />
        </group>
      ))}
      <Ball p={[-370 + f * 0.022, 475, -580]} r={[182, 31, 16]} color="#fff6df" glow />
      <Block p={[0, 700, -180]} size={[1300, 560, 80]} color="#142336" />
      <Block p={[0, 413, -170]} size={[1300, 12, 80]} color="#42acbf" />
      <Block p={[0, -292, -160]} size={[1300, 535, 80]} color="#122332" />
      {[-284, 184].map((x) => (
        <group key={x} position={[x, 0, -100]}>
          <Block p={[0, 0, 0]} size={[286, 495, 85]} color="#153143" />
          <Block p={[0, 0, 43]} size={[260, 466, 20]} color="#275163" />
          <Block p={[0, 0, 56]} size={[105, 450, 8]} color="#35647a" />
          <Ball p={[0, -156, 118]} r={[155, 36, 139]} color="#214151" />
        </group>
      ))}
      <Block p={[-50, 369, 85]} size={[12, 89, 18]} color="#1a2136" />
      <Block p={[-50, 334, 100]} size={[209, 69, 24]} color="#112032" />
      <Block p={[-50, 334, 116]} size={[187, 50, 8]} color="#7894a4" />
      <Block p={[0, -321, 251]} size={[1200, 265, 85]} color="#102034" />
      <Block p={[0, -199, 300]} size={[1200, 8, 7]} color="#4acfd4" />
      <group position={[221, -142, 319]}>
        <mesh>
          <torusGeometry args={[116, 14, 12, 56]} />
          <meshStandardMaterial color="#101424" />
        </mesh>
        <Block p={[0, 0, 0]} size={[220, 20, 16]} color="#171d30" />
        <Ball p={[0, 0, 0]} r={[49, 38, 14]} color="#343852" />
      </group>
    </>
  );
}

export function Goodbye() {
  const f = useCurrentFrame();
  const { page, word, t, left, right } = state(f, turns, sync.mouth, []);
  const sip = f - Math.round(lock.sips[0] * 60);
  const lift = ease(ramp(sip, 0, 47)) - ease(ramp(sip, 73, 117));
  const resolve = ease(ramp(f, turns[20].start, turns[20].start + 110));
  const last = turns[23].start + 120;
  const paper = 1 - ease(ramp(f, 230, 270)) + ease(ramp(f, turns[22].start, turns[22].start + 30));
  return (
    <AbsoluteFill style={{ background: '#11162c', fontFamily: 'DejaVu Sans', fontWeight: 700 }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        orthographic
        camera={{ position: [0, 0, 1500], near: 1, far: 3000, zoom: 1 }}
        gl={{ antialias: true, toneMapping: 0 }}
      >
        <Cabin f={f} />
        <group position={[-284, 108, 0]}>
          <Actor school resolve={resolve} dad={false} f={f} lift={0} open={left} />
        </group>
        <group position={[184, 108, 0]}>
          <Actor school resolve={resolve} dad f={f} lift={lift} open={right} />
        </group>
      </ThreeCanvas>
      <AbsoluteFill
        style={{
          background: 'linear-gradient(#0d142c,transparent 29%,transparent 58%,#0b1025 74%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 245,
          left: 317,
          width: 346,
          textAlign: 'center',
          fontSize: 49,
          color: '#8ef6ff',
          letterSpacing: 1,
          textShadow: '0 0 16px #008ea1',
        }}
      >
        CoachFlow
      </div>
      <div
        style={{
          position: 'absolute',
          left: 176,
          top: 1175,
          opacity: paper,
          transform: 'rotate(-3deg)',
          background: '#ffedcc',
          padding: '10px 30px',
          borderRadius: 8,
          fontSize: 32,
          color: '#1c2942',
        }}
      >
        {['Walk home alone', 'Ride home with family'].map((label, i) => (
          <div key={label}>
            <span style={{ display: 'inline-block', width: 40, color: '#007775' }}>
              {(f < last ? 0 : 1) === i ? '☑' : '☐'}
            </span>
            {label}
          </div>
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 1320,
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
