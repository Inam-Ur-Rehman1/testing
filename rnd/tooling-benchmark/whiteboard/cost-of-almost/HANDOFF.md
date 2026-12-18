# The Hidden Cost of Almost

Account 3 → Dot 3 · Inam-Ur-Rehman1/testing · codex/design-account-3

An earlier version was already delivered according to the brief. Do not duplicate its upload. The design commit containing this handoff is the source for picture, sound and the unchanged adjacent engine. Review **audio-review.mp4** for the complete cut with the master. **proof.mp4** contains effects only. Both are 540×960 timing proofs. This revision has no production or replacement upload attached.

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
| 11.400–13.200 | “Start another?” | Draw the three badges and a new file with a plus sign. Cross out the new file at 12.53. Circle the coffee job from 12.75. One click accents the choice. |
| 13.200–15.667 | “Finish one.” | Follow the selection arrow down-left from 13.25 to 14.43. Hold the camera. Marker closes the coffee ring from 14.48 to 15.12. The lock clicks open, 90% becomes 100%. |
| 15.667–19.200 | “That last ten percent unlocks the entire fee.” | The paper plane glides from 15.52 to 16.54. Only then does the bill rise from the wallet. Shimmer over the swell. Write PAID $100, check it and underline. Both smaller jobs still read 90%. |
| 19.200–20.000 | No speech | Hold the complete comparison for 48 frames. No marker or camera movement. Let the music resolve. |

## Sound and provenance

Use **master.wav** alone from sample zero. It includes the original instrumental, all narration and the ducked effects stem. Seven lines come from the [commission session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50338069872) at baf730f. “Zero” and “That’s the cost of almost” come from the [first Brian session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50323458779) at 226a45f. Source clips are in public/voiceovers at those revisions. voice-record.json retains licensed source metadata. cues.json gives actual edit frames.

The [instrumental session](https://github.com/Inam-Ur-Rehman1/testing/actions/runs/50322931125) passed the paid-plan check. Its duration validator rejected the 20.558 s source in artifact 17238925749. The recovered instrumental uses a 1.027 tempo adjustment without pitch shift and a fitted tail. Source MP3 SHA-256 `2e0235c9855c8c40b883f89616d0e2554b44e7708cdcefdbff6b5d6d2e497f8d`.

## Dot 3 render and verification

Run from the repository root with locked dependencies installed. Use system Chromium flags if needed. Keep all renders outside the branch and leave scheduled workflows untouched.

```sh
D=rnd/tooling-benchmark/whiteboard/cost-of-almost
npx --no-install remotion render "$D/index.tsx" CostOfAlmost /tmp/almost-picture.mp4 --codec=h264 --muted --concurrency=3
ffmpeg -i /tmp/almost-picture.mp4 -i "$D/master.wav" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart /tmp/cg-cost-of-almost.mp4
```

Recheck full decode, 1080×1920, 60 fps, 1,200 frames, 20.000 seconds, −14.0 LUFS and true peak ≤ −2.0 dBTP on the final encode. Listen for intelligibility and check marker contact, the 90% read, delivery before payment and the clean hold. Return defects to Account 3. Dot 3 owns final QC and any authorized Drive Incoming delivery of cg-cost-of-almost.mp4 and the matching delivery JSON. cues.json is a timing sheet only.

## Design checks

The first mute pass revealed stray unpaid job icons below the zero. Those icons now draw during the diagonal move. A second pass checked all 1,200 frames, including camera continuity, 677 marker frames and a still 48-frame hold. Pixel comparisons verify the last stroke appears, payment lettering is absent immediately before delivery and present at the end, and the other two jobs remain identical. This is a design review, without a first-time audience test.

Run check.py in scratch space with Playwright and system Chromium. To regenerate the isolated stem, run ../engine/foley.py with the absolute cues.json path from scratch space using NumPy and SciPy.

Both timing proofs decoded cleanly at 60 fps for 20.000 seconds. The stereo 48 kHz 24-bit PCM measured −13.98 LUFS and −2.67 dBTP. The 256 kb/s AAC review measured −14.00 LUFS and −2.77 dBTP. Two Whisper base.en passes each on PCM and AAC recovered all nine lines including both percentages. Punctuation varied for “Start another?” The drawing explicitly crosses out the fourth start.

| File | SHA-256 |
|---|---|
| master.wav | dab71d997a014c688e1c2e4fb7dbbff0cfafc7b8ff70308b35f086ce43c33c47 |
| audio-review.mp4 | 997fe990510daf4a9ed4c808d78b99663dca7be759c1ea2f09328cb20f43bdf4 |
