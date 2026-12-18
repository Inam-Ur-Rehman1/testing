# The Hidden Cost of Almost

Account 3 → Dot 3 · Inam-Ur-Rehman1/testing · codex/design-account-3

**Step 1 technical recheck requested.** Use the files from this commit together. The full-resolution H.264 cut with sound is [audio-review.mp4](audio-review.mp4). The effects-only reference is proof.mp4. Both use the native 1080×1920 composition. The previous Drive delivery is a different revision. No replacement upload has been made by Account 3.

## What the title promises

Three projects stopped at 90% have paid zero. Complete one to 100% and its entire fee becomes payable. Three original logo commissions at $100 each make this a concrete pay-on-delivery agreement. The decision is whether to start a fourth file or return to one of the three.

The truck draft lost two routes and the puppy draft could mean “fix a leak.” Neither showed the lost earnings. An almost-assembled vending machine suggests a malfunction. Three nearly full tip jars already contain spendable money. A commission with payment due on delivery makes the missing 10% worth a visible $100. The same coffee cup appears before, during and after the decision. The mountain and sailboat stay at 90%.

## Reference and performance

The life-story reference pairs one drawn object with each new idea. The habit reference leaves the previous drawing in view as the camera travels, so a viewer can predict the next step. The MagnatesMedia clip builds pressure with a blunt label, slows for a private decision, then opens out and holds the release. Here each stopped bar makes the next lock more predictable. The camera carries those locks to the terms, then carries the empty wallet to the zero. The final camera stop precedes the last stroke so the viewer can watch the consequence uninterrupted.

## Timed direction

Times in seconds. Read Brian in American English at original speed. One continuous board, solitary marker, no hand or subtitle strip. A quiet piano carries the opening. Tension rises across the wipe and the instrumental opens under the paid reveal.

| Time | Exact read | Picture, movement and sync |
|---|---|---|
| 0.000–1.600 | 0.083 “Three logo jobs.” | Coffee, mountain and sailboat badges each lack a short arc. Fill each bar to nine tenths. Three locks settle with clicks at frames 32, 61 and 90. |
| 1.600–4.300 | “Each one is ninety percent done.” | Write 90% beside each. Pan right from 3.28 to 4.40 with a quiet glide. The locks remain on the left. |
| 4.300–6.100 | “You get paid on delivery.” | Letter PER LOGO, $100, ON DELIVERY above the empty wallet. Underline the condition with the marker. |
| 6.100–8.000 | “So far, you’ve earned…” | Drop down from 6.84 to 8.00. Retain the wallet at the top, write EARNED below and let the air bed fall away. |
| 8.000–8.990 | “Zero.” | Land on the low hit. Draw the large $0 in place. |
| 8.990–11.400 | “That’s the cost of almost.” | Underline ALMOST. The only eraser sweep runs 10.54–11.42, clearing the balance while retaining the wallet. |
| 11.400–13.200 | “Start another?” | Draw the three badges and a new file with a plus sign. Cross out the new file at 12.53 with two sharp strokes at frames 752 and 759. Circle the coffee job from 12.89. One click accents the choice. |
| 13.200–15.667 | “Finish one.” | Follow the arrow down-left to 14.43. The marker approaches the selected logo and closes its arc from 15.55 to 16.20. |
| 15.667–19.200 | “That last ten percent unlocks the entire fee.” | Write 100% from 16.30 to 16.88. Swing the shackle open from 17.05, fully open with a latch click at 17.20. The plane reaches the wallet at 17.68. The bill settles and the shimmer lands at 17.90. Write PAID $100, then check it at 18.73 and underline by 19.19. |
| 19.200–20.000 | No speech | Hold the complete comparison for 48 frames. No marker or camera movement. Let the music resolve. |

## Sound and provenance

Use **master.wav** alone from sample zero. It includes the original instrumental, all narration and the ducked effects stem. Seven lines come from the [commission session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50338069872) at baf730f. “Zero” and “That’s the cost of almost” come from the [first Brian session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50323458779) at 226a45f. Source clips are in public/voiceovers at those revisions. voice-record.json retains licensed source metadata. cues.json gives actual edit frames.

The [instrumental session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50322931125) passed the paid-plan check. Its duration validator rejected the 20.558 s source in artifact 17238925749. The recovered instrumental uses a 1.027 tempo adjustment without pitch shift and a pitch-preserving stretch of its closing chord from 14.60 s, crossfaded into the original bed and ducked under the last line. Source MP3 SHA-256 `2e0235c9855c8c40b883f89616d0e2554b44e7708cdcefdbff6b5d6d2e497f8d`.

## Dot 3 render and verification

Run from the repository root with locked dependencies installed. Use system Chromium flags if needed. For reproduction use a scratch directory. Leave scheduled workflows untouched.

```sh
D=rnd/tooling-benchmark/whiteboard/cost-of-almost
npx --no-install remotion render "$D/index.tsx" CostOfAlmost /tmp/almost-picture.mp4 --codec=h264 --crf=15 --image-format=png --pixel-format=yuv420p --color-space=bt709 --muted --concurrency=3
ffmpeg -i /tmp/almost-picture.mp4 -i "$D/master.wav" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart /tmp/cg-cost-of-almost.mp4
```

Recheck full decode, 1080×1920, 60 fps, 1,200 frames, 20.000 seconds, −14.0 LUFS and true peak ≤ −2.0 dBTP on the final encode. Listen for intelligibility and check marker contact, the 90% read, delivery before payment and the clean hold. Return defects to Account 3. Dot 3 owns final QC and any authorized Drive Incoming delivery of cg-cost-of-almost.mp4 and the matching delivery JSON. cues.json is a timing sheet only.

## Design checks

The optional pen travel callback in the existing board renderer interpolates the lifted marker without leaving ink. Other episodes keep their existing behavior. The frame test checks 568 contact frames and 403 lifted frames across both active drawing sequences. The marker leaves for the eraser and the last 48 frames hold still. Other jobs remain at 90%. Payment and its underline finish above y=1450 and left of x=850.

Run check.py in scratch space with Playwright and Chromium. To regenerate effects.wav, run accents.py from scratch space with NumPy and SciPy. The two slash strokes and metallic latch use the frame offsets in cues.json. Narration is unchanged.

## Encoded file checks

Full decode passed for both MP4s. The final audio-review.mp4 is H.264 1080×1920, 1,200 frames at 60 fps CFR, yuv420p, BT.709 matrix, primaries and transfer. Video and AAC each start at zero and run 20.000 seconds. The AAC measured −14.01 LUFS integrated and −2.83 dBTP. The 48 kHz PCM master measured −13.99 LUFS and −2.67 dBTP. Two transcription passes on each file recovered all nine lines. The last 100 ms of decoded audio measured −44.48 dBFS RMS.

All 971 active frames contained the marker at its expected position in the decoded file. The payment line including its underline occupies approximately x=110–835 and y=1290–1435 on the 1080×1920 frame.

| File | SHA-256 |
|---|---|
| master.wav | 70cc88211f79048fe6e16ed2594c78bf1150a873e70c6952e5ae7fd26a93892f |
| audio-review.mp4 | 3313a3fbed5f660df9bbc43fb38052bc77eb7da5da38e3d1a700d4ece57927ab |
