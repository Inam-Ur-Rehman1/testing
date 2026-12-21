# Three conversations under the lamp

Main Account can use entry.tsx with DejaVu Sans Bold. Mux each picture-only study
with its own FLAC at zero. Keep the full tail. Check final H.264 BT.709 yuv420p
1080×1920, 60 fps CFR and AAC stereo at −14 LUFS, at most −2 dBTP.
Verify each exact master independently before delivery. Space related releases apart.

## Our First Year Without Him

Use cg-first-year-without-him-a5. Render ChairStudy, frames 0–6479 (108 s).
ChairReel previews seconds 22–27.
[Matched stereo audio](https://drive.google.com/file/d/19eobckpOwS1FkP-CS8_xn4-ceC7m7zcj/view) measured −14.02 LUFS and −3.32 dBTP.
Verify SHA-256 `4c9dbd2c660b96e6155ecb24146dfc546b125aa2ee455e242860bf143a79c65f`.

Check the Sunday dinner story, tears at 24 and 85 seconds, and the smile as the family story returns.

## What I Heard Through My Bedroom Wall

Use cg-parents-fighting-a5. Render SheetsStudy, frames 0–8759 (146 s).
SheetsReel previews seconds 119–124.
[Matched stereo audio](https://drive.google.com/file/d/19-YH3lm3R2ubuo4aVZ01I0sSK9SBRQKo/view) measured −14.03 LUFS and −3.47 dBTP.
Verify SHA-256 `3dff263987139c281a6199dd26411435022cdbbbef9ac835b84ced906a92f694`.

Check the two tears at 87 and 121 seconds.

## Why I Deleted My Apology

Use cg-always-sorry-first-a5. Render SorryStudy, frames 0–6599 (110 s).
SorryReel previews seconds 86–91.
[Matched stereo audio](https://drive.google.com/file/d/1sSIfq6qeqIwc7jhgVWx-6y1BCHe8iq_t/view) measured −14.0 LUFS and −3.62 dBTP.
Verify SHA-256 `bde42237dab31747629cbe797a60a1043999b22d2d812785bf0c9248e5c2440e`.

The phone rises as the speaker drafts an apology. The active word turns gold. Check the tear at 97 seconds and the phone lowering after the decision.

## Sources and regeneration

Original English dialogue and piano/pad arrangements. No reference footage,
audio or music is embedded. Kokoro-82M v1.0 q8 by hexgrad uses am_michael
and am_echo. See [voice attribution](../../../../../docs/voice-attribution.md)
and [Apache 2.0](../../../../../LICENSES/Kokoro-82M-Apache-2.0.txt).

Use the model, vocabulary and voice bank setup in [the lamp notes](../lamp/HANDOFF.md).
From each story folder (chair, sheets, sorry) run python3 ../speech.py ASSETS OUTPUT,
then python3 ../score.py OUTPUT and python3 ../master.py OUTPUT. Use absolute
paths to existing directories. The supplied English phonemes follow the script in
order. Keep each regenerated sync.json paired with its new audio. The phoneme
sequence for “frightened” uses an explicit schwa before the nasal.


## Option 7 picture and audio

Chair keeps attention on the son admitting that he set a place for his father. Sheets gives the adult a quiet place to describe childhood fear. Sorry holds both faces in view as B asks the question that interrupts the habit of apologizing.

Use the seated basement set with the brass CoachFlow plaque, green lamp,
folder and plain mug. B raises the mug twice during A’s speech. The linked
FLAC already includes both sip sounds. Mux once at frame zero.

After regenerating a dry dialogue and score master, run the following from
the editorial directory, using the matching story name and distinct paths.
Inspect the two lifts at the times in lamp/sips.json and measure the encoded master.

```sh
python3 lamp/mix_sips.py Chair Chair-dry.flac Chair-option7.flac
python3 lamp/mix_sips.py Sheets Sheets-dry.flac Sheets-option7.flac
python3 lamp/mix_sips.py Sorry Sorry-dry.flac Sorry-option7.flac
```

Check that B asks “How about you?” at 26–28 seconds in SorryStudy.
