# Escalator vs Staircase
The scene uses the shared CoachFlow stickman rig from PR #93. Discipline plants a foot on each fixed stair while Talent rides the moving treads beside him. Both paths reach the same lit landing. The third character in the reference is omitted. The source picture runs 21.399 seconds. The bake samples 1,284 frames at 60 fps and includes the camera move and captions.

```sh
npx --no-install remotion render rnd/escalator-vs-stairs/index.tsx escalator-vs-stairs-3d \
  public/race/escalator-vs-stairs-3d.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p \
  --color-space=bt709 --image-format=jpeg --jpeg-quality=92 --gl=swangle
```

Production pairs the silent bake with the licensed Adam cues, the episode's original instrumental from workflow run 49789749989, and the contact cues in the race layout. The [music manifest](../../public/audio/race-tracks.json) records the recovered take, length edit, and asset digest.
