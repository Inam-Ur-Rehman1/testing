# Three conversations under the lamp

**Main Account pre-render hold.** The older PR #141 audio does not match this timing.
Wait for the exact FLAC in each audio report and verify its SHA-256 before rendering.
The full mixes have not been transferred. The same-slug JSON and TXT are prepared
for Main's review. Keep existing Incoming and Uploaded IDs intact.

Each study reads locked.json and sync.json from its story folder. The lock records
the first speech frame and spoken duration. Captions appear three frames before
the voice. The mixes include the two listener sips. Regeneration creates a new
take that needs a fresh lock, cue alignment and transcription check.

Main Account can use entry.tsx with DejaVu Sans Bold. Mux each picture-only study
with its own FLAC at zero. Keep the full tail. Check final H.264 BT.709 yuv420p
1080×1920, 60 fps CFR and AAC stereo at −14 LUFS, at most −2 dBTP.
Verify each exact master independently before delivery. Space related releases apart.

## Our First Year Without Him

Use cg-first-year-without-him-a5. Render ChairStudy, frames 0–6479 (108 s).
ChairReel previews seconds 22–27.
Use the exact FLAC fingerprint in [the audio report](chair/stage35.md).

Check the Sunday dinner story, tears at 24 and 85 seconds, and the smile as the family story returns.

## What I Heard Through My Bedroom Wall

Use cg-parents-fighting-a5. Render SheetsStudy, frames 0–8759 (146 s).
SheetsReel previews seconds 119–124.
Use the exact FLAC fingerprint in [the audio report](sheets/stage35.md).

Check the two tears at 87 and 121 seconds.

## Why I Deleted My Apology

Use cg-always-sorry-first-a5. Render SorryStudy, frames 0–6599 (110 s).
SorryReel previews seconds 86–91.
Use the exact FLAC fingerprint in [the audio report](sorry/stage35.md).

The phone appears as the speaker drafts an apology. The active word turns gold. Check the tear at 97 seconds and the phone lowering after the decision.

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
folder and plain mug. B raises the mug twice during A’s speech. The matched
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
