# Tooling R&D benchmark (not production)

Isolated check for `@remotion/noise`, `@remotion/paths` and `@remotion/three` + `three` (+ its peer `@react-three/fiber`),
all pinned exactly (Remotion packages at the installed `remotion` 4.0.548). Own entry point (`index.ts`), own
`tsconfig.json`; nothing in `src/`, `scripts/` or the daily / batch workflows imports it (`check-isolation.mjs` proves it,
including a scan of the production bundle for three.js code).

| composition | what it checks |
|---|---|
| `rnd-noise` | `noise2D` / `noise3D`: rain (wind drift), torch flicker, strain sparks, a decaying wall-impact tremor |
| `rnd-paths` | `evolvePath` wall crack, `getLength` / `getPointAtLength` / `getTangentAtLength` along a tunnel spline |
| `rnd-three` | `ThreeCanvas`: perspective camera dolly, directional + point light, shadow map, a spinning 12-tooth blade |
| `rnd-trust-rock` | Trust Boulder's rock as one lit 3D mesh (600×600, 1,044 frames), baked by `bake-trust-rock.sh` to the transparent `public/race/trust-rock-3d.webm` that `TrustBoulder.tsx` plays: the production bundle reads only the baked file, never WebGL |
| `rnd-crushing-room` | Crushing Room's whole scene in full 3D (owner Dec 12: every fighter, chamber, hazard wall, spike, hatch and the corridor as lit Three.js geometry with cast shadows; 1080×1920, 2,130 frames, one locked perspective camera whose z = 0 plane maps 1:1 onto the screen), baked by `bake-crushing-room.sh` to the opaque `public/race/crushing-room-3d.mp4` that `CrushingRoom.tsx` plays under its flat name pills and HUD |
| `rnd-one-bar` | One Bar's whole scene in full 3D (Gemini Dec 12 10:26 PM: three fighters on true 3D skeletons, the steel bar and posts, the park, lamps, fence, phone, rain, snow and sparks as lit Three.js geometry with cast shadows; 1080×1920, 3,000 frames, one locked camera whose z = 0 plane maps 1:1 onto the screen), baked by `bake-one-bar.sh` to the opaque `public/race/one-bar-3d.mp4` that `OneBar.tsx` plays under its flat counter cards, bubbles and HUD |
| `rnd-fire` | Fire's whole scene in full 3D (Gemini Dec 13 4:15 PM: four burning office hallways with brick walls, windows, shelves, desks, cabinets, flickering fires, smoke, embers, falling beams, the debris wall, the caved-in doorway, the plank lever, the ceiling slab, the EXIT doors, the four runners and the grey office workers as lit Three.js geometry; 1080×1920, 3,090 frames, one locked camera, each hallway its own clipped band that slides under its runner), baked by `bake-fire.sh` to the opaque `public/race/fire-3d.mp4` that `Fire.tsx` plays under its flat labels, tags and HUD |

All 1080×1920, 60 fps, 180 frames, frame-driven (any frame renders the same on its own).

```bash
npx tsc --noEmit -p rnd/tooling-benchmark
node rnd/tooling-benchmark/check-isolation.mjs
npx remotion still rnd/tooling-benchmark/index.ts rnd-three /tmp/rnd/rnd-three.png --frame=100 --gl=swangle
python3 rnd/tooling-benchmark/verify_frames.py /tmp/rnd      # needs all three stills
npx remotion render rnd/tooling-benchmark/index.ts rnd-three /tmp/rnd/rnd-three.mp4 --gl=swangle
```

CI: `.github/workflows/tooling-rnd-check.yml` (pull requests touching the lockfile / this folder, or manual) runs all of
the above plus `npm ci --offline` and a production smoke still. It uploads no artifact and never delivers anything.
`--gl=swangle` = SwiftShader through ANGLE, the GPU-less WebGL path that works on GitHub's runners.
