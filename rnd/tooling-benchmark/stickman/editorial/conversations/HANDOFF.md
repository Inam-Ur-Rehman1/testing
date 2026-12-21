# Three conversations under the lamp

Main Account can use entry.tsx with DejaVu Sans Bold. Mux each picture-only study
with its own FLAC at zero. Keep the full tail. Check final H.264 BT.709 yuv420p
1080×1920, 60 fps CFR and AAC stereo at −14 LUFS, at most −2 dBTP.
Verify each exact master independently before delivery. Space related releases apart.

## The Chair We Left Out for Dad

Use cg-first-christmas-a5. Render ChairStudy, frames 0–6479 (108 s).
ChairReel previews seconds 22–27.
[Matched stereo audio](https://drive.google.com/file/d/1y5mvdjZx4MAf7j-7ZeB73QzAk9qupefg/view) measured −14.02 LUFS and −3.33 dBTP.
Verify SHA-256 `ae5d3e987ea97ebc4407d53eed2281090e84bb3f6d44c53fea99f470362ddc40`.

Look for the ornament on the empty chair, tears at 24 and 85 seconds, and the smile as the family story returns.

## What I Heard Through My Bedroom Wall

Use cg-parents-fighting-a5. Render SheetsStudy, frames 0–8759 (146 s).
SheetsReel previews seconds 119–124.
[Matched stereo audio](https://drive.google.com/file/d/14ZEfRXQaBnEBtsHBjXuT5qwF04LzF6HW/view) measured −14.02 LUFS and −3.67 dBTP.
Verify SHA-256 `d4b8c5f897e8a198fee95a50f66b936c24f85d0959c25b882c72b51ed1e34428`.

The folded blue sheets foreshadow the parents’ disagreement. Check the two tears at 87 and 121 seconds.

## Why I Deleted My Apology

Use cg-always-sorry-first-a5. Render SorryStudy, frames 0–6599 (110 s).
SorryReel previews seconds 86–91.
[Matched stereo audio](https://drive.google.com/file/d/1wrRESp8IE8U4MIo_jHDZzuZ7Uh4HDA02/view) measured −13.99 LUFS and −3.62 dBTP.
Verify SHA-256 `1b372f33f5399865d2ccfd65b064fb13587cb091309f471ea8ba1396aa899503`.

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
