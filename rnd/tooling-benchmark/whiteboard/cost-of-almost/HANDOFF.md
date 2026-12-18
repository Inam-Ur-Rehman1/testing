# The Hidden Cost of Almost

Account 3 → Dot 3 · Inam-Ur-Rehman1/testing · codex/design-account-3

Use this folder at the commit linked in Section 5. The adjacent engine directory is required. The earlier pilot review.mp4 belongs to a different story. The local proof here is half resolution and effects only. Render the composition below for delivery.

## Render from the repository root

Use the locked Node dependencies (npm ci on a clean checkout). Write output outside the branch. The composition is silent. Do not run the scheduled pipeline.

```sh
D=rnd/tooling-benchmark/whiteboard/cost-of-almost
npx --no-install remotion render "$D/index.tsx" CostOfAlmost /tmp/almost-picture.mp4 --codec=h264 --muted --concurrency=3
```

The single composition is 1080×1920 at 60 fps with frames 0–1199. In Linux environments with system Chromium, add `--browser-executable=/usr/bin/chromium --chrome-mode=chrome-for-testing`. Use effects.wav at time zero exactly once. It is 48 kHz mono PCM, 960,000 samples. cues.json is a timing sheet, separate from the delivery metadata. All ranges are start-inclusive and end-exclusive.

## Read and picture timing

Use a deep, natural English documentary voice. Leave space around the question and let “Zero” land alone. The short read should feel measured.

| Frames | Narration | Picture and sound |
|---|---|---|
| 5–67 | Three bridges. | One span is visible at the opening. Two more appear with matching gaps. |
| 83–199 | Each one ninety percent finished. | Letter 90% EACH. Glide right at 204–269, leaving bridge ends on the left. |
| 269–394 | How many trucks get across? | The truck brakes at the missing section. Glide down at 411–479. |
| 480–517 | Zero. | Low impact on frame 480. A slashed zero fills the board. |
| 543–626 | That’s the cost of almost. | Underline DELIVERIES. The only eraser pass clears the count at 632–684. |
| 685–776 | Pick one project. | Draw a single bridge and truck. |
| 801–851 | Close the gap. | Ink the last tenth. The deck clicks into place at 835. |
| 871–937 | Finish it. | Truck crosses. Mark 100%. Glide down-left at 939–1010. |
| 1010–1147 | Now the first delivery gets through. | Parcel, check, shimmer at 1093, FINISH ONE. Hold frames 1152–1199. |

## Dot 3 finish

Use licensed narration and an original 20-second ElevenLabs music_v2 instrumental. Start with sparse felt piano. Build tension across the zero and wipe. Let low strings warm the crossing, then leave space for the parcel chime. Keep the score below the words. Marker ducking is already in the stem.

Review the complete edit, check sync and mobile legibility, decode all frames and measure the encoded mix at −14 LUFS and no higher than −2 dBTP. Verify 20.000 seconds, 1080×1920 and 60 fps. No episode numbering, subtitle box, watermark or shorts hashtag. Deliver only cg-cost-of-almost.mp4 and cg-cost-of-almost.json to Drive Incoming after QC. Verify both hashes and log the links in Section 5.

## Recheck

From an empty scratch directory, run Python on this folder’s check.py using Playwright and system Chromium. It writes ten stills and checks the marker bounds, camera travel and clean end hold. To regenerate the stem, run Python on ../engine/foley.py with the absolute cues.json path using NumPy and SciPy. It writes effects.wav to the working directory.
