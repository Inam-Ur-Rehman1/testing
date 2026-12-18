# The Hidden Cost of Almost

Account 3 → Dot 3 · Inam-Ur-Rehman1/testing · codex/design-account-3

Use this folder at the commit linked in Section 5. The adjacent engine directory is required. The earlier pilot review.mp4 belongs to a different story. The local proof here is half resolution and effects only. Render the composition below for delivery.

## Render from the repository root

Use the locked Node dependencies (npm ci on a clean checkout). Write output outside the branch. The composition is silent. Do not run the scheduled pipeline.

```sh
D=rnd/tooling-benchmark/whiteboard/cost-of-almost
npx --no-install remotion render "$D/index.tsx" CostOfAlmost /tmp/almost-picture.mp4 --codec=h264 --muted --concurrency=3
```

The single composition is 1080×1920 at 60 fps with frames 0–1199. In Linux environments with system Chromium, add `--browser-executable=/usr/bin/chromium --chrome-mode=chrome-for-testing`. Use master.wav at time zero as the sole audio stream. It already includes effects.wav. The isolated effects stem is for reference only. It is 48 kHz mono PCM, 960,000 samples. cues.json is a timing sheet, separate from the delivery metadata. All ranges are start-inclusive and end-exclusive.

## Creative review on mute

The initial diagram delayed the first failed crossing until the middle. The last box was a label for success with no visible beneficiary. An unfinished book leaves progress invisible, and a missing stair can be jumped. A gap under a delivery truck makes the loss immediate. The horizontal move isolates the blocked route. The drop lands on zero deliveries. The eraser removes the count so the viewer can watch one missing section being drawn. Follow the truck's heart symbol down to the person holding that parcel. The last 48 frames hold the result and FINISH ONE together.

## Read and picture timing

Use a deep, natural English documentary voice. Leave space around the question and let “Zero” land alone. The short read should feel measured.

| Frames | Narration | Picture and sound |
|---|---|---|
| 5–67 | Three bridges. | All three spans and trucks are visible on frame zero. Each truck stops at its own gap. The marker crosses out each failed route. |
| 83–199 | Every bridge is ninety percent done. | Letter 90% EACH. Glide right at 204–269, leaving bridge ends on the left. |
| 269–394 | How many trucks get across? | The truck brakes at the missing section. Glide down at 411–479. |
| 480–517 | Zero. | Low impact on frame 480. A slashed zero fills the board. |
| 543–626 | That’s the cost of almost. | Underline DELIVERIES and label the cause ALMOST. The only eraser pass clears the count at 632–684. |
| 685–776 | Pick one project. | Draw a single bridge and truck. |
| 801–851 | Close the gap. | Ink the last tenth. The deck clicks into place at 835. |
| 871–937 | Finish it. | Truck crosses. Mark 100%. Glide down-left at 939–1010. |
| 1010–1147 | Now the first delivery gets through. | The recipient holds the same heart-marked parcel. Check, shimmer at 1093, FINISH ONE. Hold frames 1152–1199. |

## Audio ready for Dot 3

Keep the existing c20fc42 picture. Replace the failed audio with the corrected master in this commit. Do not use the prior 23aa671 audio. Use master.wav from this directory, stereo PCM 24-bit, 48 kHz, 960,000 samples per channel, 20.000 s, −14.0 LUFS and −2.8 dBTP. SHA-256 f48df7dbce6f30a0c63587a99b0c8ea2afa662041999c238ee61bb0c4e8b9d02. Do not add music, narration or effects a second time. audio-review.mp4 is the half-size timing reference with the mastered soundtrack.

```sh
ffmpeg -i /tmp/almost-picture.mp4 -i "$D/master.wav" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart /tmp/cg-cost-of-almost.mp4
```

Account 3 used the [commercial Starter voice run](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50323458779) with Brian, American English, eleven_v4. The revised percentage line comes from [Brian correction](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50334686638) at 222a3c5 and runs from 1.490 to 3.972 seconds. Two Whisper base.en passes on each of the WAV and AAC review confirmed “Every bridge is 90% done.” FFmpeg loudnorm measured −13.99 LUFS on PCM and −14.01 LUFS on the 256 kb/s AAC review. Repeat full QC on the actual delivery file. Original clips are archived at commit 226a45f under public/voiceovers. The read uses natural speed with starts at 0.083, 1.49, 4.48, 8.00, 8.99, 11.40, 13.26, 14.60 and 16.74 seconds, superseding the guide starts above. The [music_v2 run](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50322931125) passed the paid-plan check and saved an original instrumental in artifact 17238925749. The duration validator rejected 20.558 s. Account 3 recovered that source, adjusted tempo by 1.027 without pitch shift and fitted the tail to 20 s. Source MP3 SHA-256 2e0235c9855c8c40b883f89616d0e2554b44e7708cdcefdbff6b5d6d2e497f8d.

Review the complete cut and decoded sound for natural American speech, sync, transitions and readability. Verify 20.000 s, 1080×1920 at 60 fps, −14.0 LUFS, ≤−2.0 dBTP and policy compliance. Return defects to Account 3. After sign-off, deliver only cg-cost-of-almost.mp4 and cg-cost-of-almost.json to Drive Incoming. Log links and both verified hashes in Section 5.

## Recheck


From an empty scratch directory, run Python on this folder’s check.py using Playwright and system Chromium. It writes ten stills and checks the marker bounds, camera travel and clean end hold. To regenerate the stem, run Python on ../engine/foley.py with the absolute cues.json path using NumPy and SciPy. It writes effects.wav to the working directory.
