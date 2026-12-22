# Two Taps on the Window

The parked car is a private place to negotiate a goodbye. The school form
appears twice. The second time the check moves to a ride with family.
The story uses original dialogue, geometry and animation. No video, character
art or audio from the reference is embedded.

| Turns | Action |
| --- | --- |
| 1–3 | A checked box would turn a ride into a three-mile walk. |
| 4–9 | The son admits he laughed along with his best friend. |
| 10–14 | A different parking spot still makes him feel watched. |
| 15–17 | Dad takes a sip of water and admits he wanted an audience for the reply. |
| 18–20 | They agree on a two-tap goodbye. |
| 21–24 | The son speaks first and asks to change his ride home. |

## Main Account

Use entry.tsx and GoodbyeStudy with Chromium and --gl=swangle. Render in
resumable chunks of 1,000 frames (last chunk 7,000–7,199). Keep the absolute
frame numbers, 1080×1920, 60 fps CFR, BT.709. Join picture chunks before
muxing the matching stereo FLAC once at zero as 48 kHz 256 kbps AAC.
The FLAC already contains the water sip and CoachFlow Official music.
Never layer another bed. Check the pause at frame 4330, both caption
colors and the two form states. Listen to the entire MP4 and run
../advice/scripts/gate1_dialogue_check.py with locked.json and an
independent final transcript before delivering the matching MP4, JSON
and TXT to two person convo.

To rebuild the audio from this directory with the same Kokoro assets
as AdviceStudy and the owner's pinned music file, use an empty output folder.

```sh
PYTHONPATH=../advice:../lamp python3 score.py "$ASSETS" "$OUTPUT" "$OFFICIAL_MP3"
```

Revalidate sync.json, loudness and speech whenever rebuilding.

## Builder checks

The 120.000 s stereo 48 kHz FLAC measures −14.00 LUFS and −3.48 dBTP.
SHA-256 `d62ca0fa12f202ad45e5d30474ce906c4d1b72e192fb6a1c4abe98778dd5d9da`.
Whisper Small English decoded six contiguous dialogue groups of four turns
each. All 298 normalized words match the lock and captions. The transcript
and audio hash are in whisper.json. The water sound begins at 72.167 s.
The new track crossfades over one second before the original recording ends.
The original source music is supplied separately by the owner.
