# 500 Push-Ups 3D bake

The isolated Remotion entry point draws two lit stickman rigs and gym mats from the timeline in `src/templates/race/pushup500Timing.ts`. Production reads the muted bake and uses the shared race studio for the licensed voice, music, and SFX mix.

Run from the repository root with Node 22 and the locked dependencies installed.

```sh
npx --no-install remotion render rnd/pushup-500/index.tsx pushup-500-3d public/race/pushup-500-3d.mp4 \
  --codec=h264 --crf=17 --pixel-format=yuv420p --color-space=bt709 \
  --image-format=jpeg --jpeg-quality=93 --gl=swangle
```

The output is 2,100 frames at 60 fps, 1080 × 1920. The source MP4 and final mixed master are excluded from Git.
