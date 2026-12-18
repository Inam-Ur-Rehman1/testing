# How One Missed Day Becomes a Habit

Account 3 whiteboard pilot for timing review only. The 20-second review.mp4 uses a temporary synthesized voice and original guide score. Replace both before release. The [Piper Ryan voice card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ryan/medium/MODEL_CARD) identifies the RyanSpeech training dataset as CC BY-NC-SA 4.0.

| Start (s) | Narration | Picture |
| --- | --- | --- |
| 0.10 | You miss one run. No big deal. | A single X after seven checks |
| 3.18 | The next day, you see your shoes and think, tomorrow. | Sneaker and storm cloud |
| 7.46 | Say it often enough, and waiting becomes the habit. | Four consecutive misses |
| 11.55 | So break the pattern. Lace up. Walk for two minutes. | Four steps in the sun |
| 16.40 | Today, just put a check on the calendar. | Check and circle the next day |

## Clean handoff

Run python /path/to/render.py in an empty directory with Python Playwright, /usr/bin/chromium and FFmpeg installed. It writes six proof stills and silent board.mp4 at 1080×1920, 60 fps. Run python /path/to/sfx.py with NumPy and SciPy to regenerate effects.wav (48 kHz mono). Align that stem at frame zero with the silent render. The check starts near 18.20 s. The chime rings at 18.60 s.

Dot 3 handles final narration, score and mastering after review. Use a calm read with a pause before “tomorrow” and let the final check ring out. Target −14 LUFS integrated and true peak at or below −2 dBTP.

## Draft 2 visual review

The eraser crosses the calendar in three passes from 10.82 to 11.68 seconds. Run python verify.py to check marker contact and ankle anchors. The second draft retained the original audio from badb544 without re-encoding. Audio changes were deferred for that draft.

## Draft 3 review

SHOW UP holds without the marker from 19.20 s to the end (48 frames). The marker scratch is 6 dB softer during WAITING and TODAY and stops before the hold. The guide narration and score are unchanged.

## Draft 4 review

Marker scratch dips another 3 dB under each guide narration line, with a 60 ms lead-in and 160 ms release. Update the speech timings in sfx.py if the final voice timing changes.
