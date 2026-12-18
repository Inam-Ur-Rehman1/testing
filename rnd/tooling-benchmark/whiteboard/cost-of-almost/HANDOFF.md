# The Hidden Cost of Almost · One Board Short

Account 3 → Dot 3 · Inam-Ur-Rehman1/testing · codex/design-account-3

Use picture, sound and the adjacent engine from the same branch commit. This complete 20-second design replaces the truck cut. Review **audio-review.mp4** for picture with final sound. Both review files are half-size. **proof.mp4** has isolated effects for sync review.

## Why the story changed

The truck draft asked about three crossings and followed just one delivery. Two trucks disappeared from the argument. An unfinished novel hides the work inside pages. Three unconnected lamps show failure, but a dark room gives the viewer little reason to care. A wet puppy gives every missing board a consequence.

The reference opens with a drawing the eye wants to complete. Its rightward moves build a sequence, a downward move opens a new question and a diagonal move connects the answer to an earlier image. Here the repeated drops give the viewer time to anticipate the next flinch. The viewer gets a full beat to answer the question before the zero lands. The single wipe separates counting from choosing. One black cap interrupts the pattern. We keep the storm and change the puppy's posture so the last image proves what changed.

## Direction and timing

Brian, natural American English, original speed. Times in seconds. The board moves continuously with eased starts and stops. No hand, cuts, lower captions, numbering or end card.

| VO onset | Exact read | Camera, action and sound |
|---|---|---|
| 0.083 | Three doghouses. | Open on all three. A drop hits the puppy at 0.10. His eyes squeeze shut. Write ALMOST beneath him. |
| 1.750 | Each roof is one board short. | Circle the gaps in reading order. Pan right from 3.48 to 4.58 with a soft glide, retaining the previous roof edge. |
| 4.480 | How many keep him dry? | Hold close on the patched puppy under DRY? Two audible drips. His flinch at 6.10 answers first. Tilt down from 6.85 to 8.00. Leave his paws above the tally. |
| 8.000 | Zero. | One low hit. Draw the slashed zero under 3 STARTED. |
| 8.990 | That’s the cost of almost. | Underline FINISHED. One three-pass eraser sweep at 10.54–11.42 removes the tally. |
| 11.400 | Pick one project. | Redraw three options. Circle just one. |
| 13.260 | Close the gap. | Follow the curved arrow down-left from 13.12 to 14.37. The rain returns. |
| 14.600 | Finish it. | Ink the cap. Last inside drip at 15.10. Click at frame 914 as the cap closes. Water now falls outside both eaves. |
| 15.967 | It’s still raining. He’s fast asleep. | Hold the camera. His head settles onto his paws. Shimmer as his eyes close. Letter FINISH ONE by 19.18. Hold frames 1152–1199 with the marker gone. |

## Sound and provenance

Use **master.wav** alone from sample zero. The mix already contains the piano bed, voice, ducked marker, weather and Foley. The original [Brian session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50323458779) supplied the middle five lines at 226a45f. The [roof session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50336848121) supplied the opening three and ending at 80823e9. Source clips are under public/voiceovers at those revisions. See voice-record.json for original generation metadata and cues.json for revised edit frames.

The [instrumental session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50322931125) passed the paid-plan check. Its duration validator rejected the 20.558 s source in artifact 17238925749. The recovered instrumental uses a 1.027 tempo adjustment without pitch shift and a fitted tail. Source MP3 SHA-256 `2e0235c9855c8c40b883f89616d0e2554b44e7708cdcefdbff6b5d6d2e497f8d`.

## Dot 3 render and verification

Run from the repository root with locked dependencies installed. Use system Chromium flags if needed. Keep all renders outside the branch and leave scheduled workflows untouched.

```sh
D=rnd/tooling-benchmark/whiteboard/cost-of-almost
npx --no-install remotion render "$D/index.tsx" CostOfAlmost /tmp/almost-picture.mp4 --codec=h264 --muted --concurrency=3
ffmpeg -i /tmp/almost-picture.mp4 -i "$D/master.wav" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart /tmp/cg-cost-of-almost.mp4
```

Recheck full decode, 1080×1920, 60 fps, 1,200 frames, 20.000 seconds, −14.0 LUFS and true peak ≤ −2.0 dBTP on the final encode. Listen for intelligibility and check marker contact, the roof repair, sleep and the clean hold. Return defects to Account 3. Dot 3 owns final QC and Drive Incoming delivery of cg-cost-of-almost.mp4 and the matching delivery JSON. cues.json is a timing sheet only.

## Design checks

The first mute pass exposed a dangling arrow and sleep lettering crossing the doorway. The revised arrow points to the cap and the sleep marks fit inside the arch. The repeat scan checked all 1,200 frames for blank boards, camera jumps, contact on 588 marker frames and a still final 48 frames. From scratch storage run this folder’s check.py with Playwright and Chromium for ten stills, and rain.py with NumPy and SciPy to reproduce effects.wav.

Both 540×960 proofs decoded cleanly at 60 fps for 20.000 seconds. The 48 kHz stereo 24-bit master measured −13.99 LUFS and −2.69 dBTP. The 256 kb/s AAC review measured −14.01 LUFS and −2.78 dBTP. Two Whisper base.en passes per file recovered all nine lines on both the WAV and AAC, spelling doghouses as two words. These checks cover the design review only.

| File | SHA-256 |
|---|---|
| master.wav | ca7c69e4be11446dbc6faf769d51fa2a88962b7c32ae0382058519785aef48ae |
| audio-review.mp4 | d2343dcc5762d83ad5004902129e0e0fc79c1667286fe187e28241ffb45fb86e |
