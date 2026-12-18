# Account 3 whiteboard handoff

**Dot 3 · Ready for QC · The Hidden Cost of Almost**

Use [the exact design revision](https://github.com/Inam-Ur-Rehman1/testing/tree/4046e0c7f9cfee5961f524e940d193d411807ecf/rnd/tooling-benchmark/whiteboard/cost-of-almost) for the logo commission story. Follow the [render instructions and checksums](cost-of-almost/HANDOFF.md). Pair the CostOfAlmost composition with its [20-second master](cost-of-almost/master.wav) at time zero. The previous delivery is already recorded. Avoid a duplicate upload.

---

## Archived pilot

### How One Missed Day Becomes a Habit

Account 3 whiteboard pilot for review. Draft 6 uses Kokoro's synthesized British English bm_lewis voice with the original score. The earlier Piper guide voice is absent from this mix.

| Start (s) | Narration | Picture |
| --- | --- | --- |
| 0.09 | You miss one run. No big deal. | A single X after seven checks |
| 3.14 | The next day, you see your shoes and think, tomorrow. | Sneaker and storm cloud |
| 7.32 | Say it often enough, and waiting becomes the habit. | Four consecutive misses |
| 11.50 | So break the pattern. Lace up. Walk for two minutes. | Four steps in the sun |
| 16.30 | Today, just put a check on the calendar. | Check and circle the next day |

## Clean handoff

Run python /path/to/render.py in an empty directory with Python Playwright, /usr/bin/chromium and FFmpeg installed. It writes six proof stills and silent board.mp4 at 1080×1920, 60 fps. Run python /path/to/sfx.py with NumPy and SciPy to regenerate effects.wav (48 kHz mono). Align that stem at frame zero with the silent render. The check starts near 18.20 s. The chime rings at 18.60 s.

Dot 3 handles final narration, score and mastering after review. Use a calm read with a pause before “tomorrow” and let the final check ring out. Target −14 LUFS integrated and true peak at or below −2 dBTP.

## Draft 2 visual review

The eraser crosses the calendar in three passes from 10.82 to 11.68 seconds. Run python verify.py to check marker contact and ankle anchors. The second draft retained the original audio from badb544 without re-encoding. Audio changes were deferred for that draft.

## Draft 3 review

SHOW UP holds without the marker from 19.20 s to the end (48 frames). The marker scratch is 6 dB softer during WAITING and TODAY and stops before the hold. The guide narration and score are unchanged.

## Draft 4 review

Marker scratch dips another 3 dB under each guide narration line, with a 60 ms lead-in and 160 ms release. Update the speech timings in sfx.py if the final voice timing changes.

## Draft 5 connected board

The camera travels across one board with cubic easing. The calendar remains on the left after the right glide (2.17–3.17 s). The sneaker remains above WAITING after the downward glide (6.31–7.41 s). Only the WAITING panel is erased (10.82–11.68 s). The down-left glide (15.10–16.33 s) leaves WALK 2 MIN above TODAY and footprints on the right. Quiet air movement replaces the three ordinary wipe sounds. The 48-frame ending hold and speech ducking remain in place.

## Draft 6 narration

The ten phrases use the speech intervals in sfx.py. Allow half a second before “Tomorrow” and 0.41 seconds after “Lace up.” The final word ends at 18.76 s. The picture stream is copied from 903ae82, including the 48-frame hold.

## Draft 7 marker only

Removed the drawing hand and arm. Marker positions and visibility match Draft 6 on all 1,200 frames. The audio stream is unchanged.
