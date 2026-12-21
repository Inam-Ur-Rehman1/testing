# When You Always Say You Are Fine

Use cg-nobody-checks-a5 for both delivery files. The Dec 21 dialogue brief
supersedes the previous silent format. The speaker has taught the people
around him to believe his automatic answer. The first honest answer is the payoff.

## Main Account

[Download the matched 48 kHz stereo FLAC](https://drive.google.com/file/d/1mdoPUaSKbb1Mf2fAXbEqFMeLvIGwti7o/view).
SHA-256 is 78b4e6e724a5eb783108e44173f420b0bf5d15bd640ffcc778f7255daac8606e.
Measured −14.0 LUFS and −3.68 dBTP before AAC encoding.

Render LampStudy from entry.tsx, frames 0–6239 inclusive. The composition
is picture only. Mux the supplied lossless dialogue and music mix at zero
without trimming pauses, looping, or adding a second score. LampReel is a
five-second viewing excerpt of frames 1800–2099. Use DejaVu Sans Bold.
Check the encoded 104 s master at 1080×1920, 60 fps CFR, yuv420p BT.709,
H.264/AAC. Measure the final AAC for −14 LUFS and ≤ −2 dBTP. Verify
both streams start together and the last piano chord survives to the end.
Main Account handles final QC, metadata and Drive Incoming delivery.

## Locked shot

The lamp stays fixed throughout. No cuts or camera moves. The two figures
share a baseline, head size and light pool. Read script.json for each timed
exchange. A single newline breaks a line, a double newline changes the page.

| Seconds | Picture and sound |
| --- | --- |
| 0–10 | A opens a palm. B asks the question. A answers automatically. B points out the pattern. Sparse piano. |
| 10–23 | The sister's late call. Emphasis follows actual word onsets. |
| 23–34 | Breath, car confession, gaze drops, tear at 31 seconds. |
| 34–49 | B holds eye contact. A admits only B knows. |
| 49–63 | Reverse the question about being a burden. Leave the pauses audible. |
| 63–77 | B explains the strong-one pattern. Hold on both faces. Piano and pad rise from 74 seconds. |
| 77–93 | Rehearse the question again, using the same framing. |
| 93–100 | Breath, hesitation, second tear at 95 seconds. A finally says he is exhausted. |
| 100–104 | B answers gently. The piano resolves under the last words. |

## Audio sources and rebuild

No reference audio or paid generation. Kokoro 82M v1.0 q8 uses am_michael
for A and am_echo for B. phones.json holds the English phonemes prepared
with phonemizer 1.2.1. speech.py reads token durations from the encoder
and measures speech energy before the original score and breaths are added.
Keep sync.json and its matching audio together.

For regeneration only, use an isolated asset directory outside the repo.
Install kokoro-js@1.2.1 and kokoro-q8-shards@1.0.0 there with npm
--ignore-scripts. Concatenate its six part files in numeric order into
k.onnx. Extract kokoro_onnx/config.json from the kokoro-onnx 0.6.1 wheel
as vocab.json. Run speech.py with onnx 1.24.0 and onnxruntime 1.32.0,
then score.py with NumPy and SciPy, then master.py with FFmpeg available.
Run from this directory and pass the asset directory as the sole argument
to each Python program. Inspect regenerated timing and mix before use.


## Option 7 picture and audio

A finally admits how exhausted he is. The fixed pool of light holds on his face through the long pause.

Use the seated basement set with the brass CoachFlow plaque, green lamp,
folder and plain mug. B raises the mug twice during A’s speech. The linked
FLAC already includes both sip sounds. Mux once at frame zero.

After regenerating a dry dialogue and score master, run the following from
the editorial directory, using the matching story name and distinct paths.
Inspect the two lifts at the times in lamp/sips.json and measure the encoded master.

```sh
python3 lamp/mix_sips.py Lamp Lamp-dry.flac Lamp-option7.flac
```
