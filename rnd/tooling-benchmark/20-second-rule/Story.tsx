import React from "react";
import { Vector3 as V } from "three";
import { NightActor } from "../stickman/NightActor";
import { runningStride } from "../stickman/stride";
import {
  Clock,
  Room,
  Shoe,
  Phone,
  box,
  ball,
  seq,
  lin,
  q,
  navy,
  white,
  gold,
  aqua,
  red,
} from "./Props";

export const base = -2.98,
  top = 0.39;
export const day = (t: number) =>
  t < 32.6 ? 1 : t < 35 ? 30 : t < 42 ? 60 : 90;
export const phase = (t: number) =>
  t - (t < 32.6 ? 28 : t < 35 ? 32.6 : t < 37.3 ? 35 : 37.3);
export function Bedroom({ hero, t }: { hero: boolean; t: number }) {
  const flash = t >= 16 && t < 28,
    repeat = t >= 28 && t < 52,
    age = phase(t);
  const up = hero
    ? flash
      ? 1
      : repeat
        ? q(age, 0, 0.38)
        : q(t, 0.7, 2.1)
    : repeat || flash
      ? 0
      : 0.79 * (q(t, 2, 4) - q(t, 10, 12));
  const scroll = hero
    ? 0
    : flash
      ? 1 - q(t, 16, 16.85)
      : repeat
        ? 1
        : q(t, 11.2, 12.4);
  const hip = new V(0, 0.726, 0),
    lean = -1.32 + up * 1.32;
  const phone = new V(-0.59, 0.859, -0.368).lerp(
    new V(-0.225, 1.235, -0.134),
    scroll,
  );
  const place = hero && flash ? q(t, 24.2, 26.32) : 0,
    bend = hero && flash ? 1.42 * (place - q(t, 26.68, 27.65)) : 0;
  const drop = lin(t, 26.32, 26.58);
  const shoeY = 0.79 - 0.607 * place - 0.183 * drop ** 2;
  const shoeZ = 0.515 + 0.095 * place;

  const snooze = hero ? 0 : q(t, 47, 47.45) - q(t, 47.65, 48);
  const arm = (s: number) => {
    let hand = new V(s * 0.225, 0.76, 0.11).lerp(new V(s * 0.24, 1, 0.37), up);
    if (hero && flash)
      hand.lerp(new V(s * 0.15, shoeY + 0.15, shoeZ), 1 - q(t, 26.32, 26.78));
    if (!hero && s === -1)
      hand.lerp(
        phone.clone().add(new V(-0.051, -0.08, 0)),
        flash || repeat ? 1 : q(t, 1, 2.1) - q(t, 3, 4.7) + q(t, 10, 11.2),
      );
    if (!hero && s === -1) hand.lerp(new V(-0.52, 1.19, -1.22), snooze);
    if (!hero && s === 1 && scroll > 0)
      hand.lerp(
        phone
          .clone()
          .add(new V(0.088, 0.024 + 0.066 * Math.sin(t * 11), -0.02)),
        scroll,
      );
    const standing = repeat && hero ? q(age, 0.32, 0.89) : 0;
    return {
      ankle: new V(s * 0.13, 0.718, 0.811)
        .lerp(
          new V(
            s * 0.15,
            hero && repeat ? 0.063 + 0.19 * (1 - q(age, 0.14, 0.45)) : 0.063,
            flash ? 0.33 : 0.597,
          ),
          hero ? (flash ? 1 : repeat ? 1 : 0) : 0,
        )
        .lerp(new V(s * 0.15, 0.063, 0.31), standing),
      hand,
    };
  };
  if (hero && flash) hip.y -= 0.087 * place;
  const pose = {
    hip,
    lean: lean + bend,
    headYaw: -0.67 + 0.21 * up,
    headPitch: up * 0.23 + 0.12 * Math.sin(t * 2),
    left: arm(1),
    right: arm(-1),
    blink: Math.max(
      1 - q(t, 0.4, 0.77),
      0.83 * Math.max(0, Math.cos(t * 2.2)) ** 90,
    ),
  };
  const go = hero && repeat ? q(age, 0.48, 0.97) : 0;
  hip.y += 0.164 * go;
  hip.z += 0.28 * go;
  const walk = Math.max(0, age - 0.97) * (t < 32.6 ? 0.76 : 1.18);
  const moving = hero && repeat && age > 0.97;
  const steps = runningStride(walk);
  const clock =
    repeat && !hero
      ? t >= 35
        ? "7:12"
        : t >= 32.6
          ? "6:15"
          : "5:00"
      : t >= 52 && t < 55.7
        ? "4:59"
        : flash
          ? "9:30"
          : "5:00";
  return (
    <group position-y={hero ? top : base}>
      <Room hero={hero} />
      <group position={[-1.84, 0.985 - 0.017 * snooze, 0.22]}>
        <Clock value={clock} t={t} />
      </group>
      {!hero && ball([0.436, 0.737, 0], [0.554, 0.187, 0.562], "#613e6e")}
      <group
        position={[-0.43, 0, hero && (repeat || flash) ? 0.47 : 0]}
        rotation-y={hero && (repeat || flash) ? 0.66 : 1.14}
      >
        {!moving && (
          <NightActor
            clothing
            look="contrast"
            role={hero ? "hero" : "rival"}
            pose={pose}
            seconds={t}
          />
        )}
        {!hero && (
          <group
            position={phone}
            rotation-y={-1.14}
            rotation-x={-1.07 * (1 - scroll)}
          >
            <Phone t={t * scroll} />
          </group>
        )}
      </group>
      {!hero && t > 8.26 && t < 10.7 && (
        <group position={[1.66, 1.45, 0.18]} scale={q(t, 8.26, 8.53)}>
          {box(0, 0, 0, 0.88, 0.46, 0.03, navy)}
          {box(0, -0.19, 0.04, 0.86, 0.026, 0.05, gold)}
          {[-1, 1].map((s) => (
            <group key={s} position={[0.195 * s, -0.16, 0.095]} scale={0.85}>
              <Shoe />
            </group>
          ))}
        </group>
      )}
      {hero &&
        !moving &&
        (!repeat || age < 0.48) &&
        [-1, 1].map((s, i) => (
          <group
            key={s}
            position={[
              -0.43 + 0.613 * (flash ? shoeZ : 0.6) + s * 0.119,
              flash ? shoeY : 0,
              0.94 - s * 0.092,
            ]}
            rotation-y={-0.42}
          >
            <Shoe />
          </group>
        ))}
      {moving && steps.distance < 3 && (
        <group position={[-0.18 + steps.distance, 0, 0.87]} rotation-y={1.44}>
          <NightActor
            clothing
            role="hero"
            look="contrast"
            pose={steps.pose}
            seconds={t}
          />
        </group>
      )}
      {hero && repeat && (
        <group position={[1.09, 0, 0.16]}>
          {box(0.59, 1.13, 0, 1.22, 2.26, 0.15, "#ffdda0")}
          <group rotation-y={1.48 * q(age, 0.52, 1.02)}>
            {box(0.59, 1.13, 0.11, 1.17, 2.26, 0.09, "#286477")}
            {ball([1.06, 1, 0.18], [0.061, 0.061, 0.061], gold)}
          </group>
          <pointLight
            position={[0.52, 1, 0.65]}
            color={gold}
            intensity={2.4 * go}
            distance={2.4}
          />
        </group>
      )}
    </group>
  );
}
export function Hall({ t }: { t: number }) {
  const cycles = Math.min(2, Math.max(0, (t - 17.25) * 0.88)),
    move = runningStride(cycles),
    walk = move.distance - 4;
  const lower = q(t, 20, 21.15),
    shut = q(t, 21.35, 22.12);
  const phone = new V(-0.31, 1.16, 0.38).lerp(new V(-0.14, 0.899, 0.55), lower);
  phone.y += 0.23 * Math.sin(lower * Math.PI);
  const pose = {
    hip: new V(0, 0.895, 0),
    lean: 0.18 + lower * 0.29,
    headPitch: 0.22,
    left: {
      hand: new V(0.15, 1.29, 0.65).lerp(new V(0.15, 1.06, 0.38), shut),
      ankle: new V(0.15, 0.063, 0.08),
    },
    right: {
      hand: phone
        .clone()
        .add(new V(0, 0.03, 0))
        .lerp(new V(-0.25, 0.96, 0.18), shut),
      ankle: new V(-0.15, 0.063, -0.09),
    },
  };
  const blend = q(t, 19.28, 19.62);
  const p = move.pose;
  p.hip.lerp(pose.hip, blend);
  p.lean += (pose.lean - p.lean) * blend;
  for (const side of ["left", "right"] as const) {
    p[side].ankle.lerp(pose[side].ankle, blend);
    p[side].hand.lerp(pose[side].hand, blend);
  }
  p.right.hand.copy(pose.right.hand);
  p.headYaw = -0.44;
  return (
    <group position-x={-walk}>
      {box(-2, -0.09, 0, 12, 0.18, 3, "#996344")}
      {box(-2, 1.5, -1, 12, 5, 0.14, "#224268")}
      {seq(7).map((i) => (
        <group key={i} position-x={i * 1.28 - 6}>
          {box(0, 1.28, -0.88, 1.02, 2.56, 0.1, navy)}
          {box(0, 2.44, -0.81, 0.73, 0.052, 0.048, gold)}
          {box(0, -0.002, 0, 0.022, 0.013, 3, white)}
        </group>
      ))}
      <group rotation-y={0.91}>
        <group position-z={walk}>
          <NightActor
            clothing
            look="contrast"
            role="hero"
            seconds={t}
            pose={p}
          />
        </group>
        <group
          position={[phone.x, phone.y, walk + phone.z]}
          rotation-y={-0.91}
          rotation-x={-1.57 * lower}
        >
          <Phone t={0} />
        </group>
        {box(0, 0.375, 0.654, 0.87, 0.75, 0.515, "#824326")}
        {box(0, 0.8, 0.588, 0.72, 0.092, 0.46, navy)}
        {[-1, 1].map((s) => (
          <group key={s}>
            {box(0.343 * s, 0.921, 0.588, 0.035, 0.193, 0.46, "#17757c")}
            {box(0, 0.921, 0.588 + s * 0.216, 0.68, 0.193, 0.033, "#1a8c90")}
          </group>
        ))}
        <group position={[0, 1.02, 0.82]} rotation-x={1.48 * (1 - shut)}>
          {box(0, 0, -0.232, 0.74, 0.054, 0.49, aqua)}
          {box(0, -0.043, -0.48, 0.108, 0.137, 0.045, gold)}
        </group>
      </group>
    </group>
  );
}
export function Track({ t }: { t: number }) {
  const stride = runningStride(t * 1.46);
  return (
    <group position-y={top}>
      {box(0, 1.48, -2, 7, 3.1, 0.12, "#ffb651")}
      {ball([1.07, 1.92, -1.84], [0.58, 0.58, 0.07], white)}
      {seq(12).map((i) => (
        <group
          key={i}
          position-x={((i * 0.72 + 400 - stride.distance * 0.28) % 8.64) - 4.32}
        >
          {box(0, 0.45, -1.42, 0.11, 0.9, 0.1, "#624539")}
          {ball(
            [0, 0.93, -1.4],
            [0.49, 0.46 + 0.27 * Math.sin(i), 0.4],
            i % 2 ? "#487060" : "#295650",
          )}
        </group>
      ))}
      {box(0, -0.085, 0, 7, 0.17, 3, "#c45837")}
      {[-1, 1].map((s) => (
        <group key={s}>{box(0, 0.006, 0.5 * s, 7, 0.012, 0.052, white)}</group>
      ))}
      {seq(6).map((i) => (
        <group key={i}>
          {box(
            ((i * 1.25 + 400 - stride.distance) % 7.5) - 3.75,
            0.008,
            0.78,
            0.62,
            0.014,
            0.062,
            white,
          )}
        </group>
      ))}
      <group rotation-y={0.89 + 0.14 * Math.sin(t)}>
        <NightActor
          clothing
          role="hero"
          look="contrast"
          pose={stride.pose}
          seconds={t}
        />
      </group>
      <directionalLight position={[3, 4, -1]} color={gold} intensity={2} />
    </group>
  );
}

export function Guitar({ t }: { t: number }) {
  const open = q(t, 41.28, 41.96),
    rise = q(t, 42, 42.7);
  return (
    <group>
      {box(0, 0, -1, 6, 6, 0.2, "#23406a")}
      {box(0, -0.9, 0, 6, 0.16, 2, "#906243")}
      <group position-x={-0.41 * rise}>
        {box(0, 0.06, -0.27, 0.86, 1.76, 0.2, navy)}
        {box(0, 0.06, -0.154, 0.74, 1.65, 0.046, "#8b4448")}
        <group position={[-0.43, 0.06, 0.16]} rotation-y={-2.56 * open}>
          {box(0.43, 0, 0, 0.86, 1.76, 0.098, "#101628")}
          {box(0.81, 0, 0.07, 0.07, 0.22, 0.06, gold)}
        </group>
      </group>
      <group
        position={[0.67 * rise, -0.53 + 0.11 * rise, 0.44 * rise]}
        rotation-z={-0.09 * rise}
      >
        {ball([0, 0, 0], [0.3, 0.292, 0.094], "#e4922f")}
        {ball([0, 0.293, 0], [0.238, 0.227, 0.088], "#e4922f")}
        {box(0, 0.761, 0, 0.112, 0.907, 0.071, "#552e24")}
        {box(0, 1.286, 0, 0.143, 0.215, 0.078, "#b36e2c")}
        {ball([0, 0.211, 0.081], [0.106, 0.106, 0.016], navy)}
        {box(0, -0.07, 0.095, 0.23, 0.041, 0.014, navy)}
        {seq(5).map((i) => (
          <group key={i}>
            {box((i - 2) * 0.018, 0.58, 0.109, 0.005, 1.31, 0.005, white)}
          </group>
        ))}
        {[-1, 1].map((s) => (
          <group key={s}>
            {box(0.138 * s, -0.32, -0.05, 0.04, 0.21, 0.25, navy, 0.24 * s)}
          </group>
        ))}
      </group>
    </group>
  );
}
