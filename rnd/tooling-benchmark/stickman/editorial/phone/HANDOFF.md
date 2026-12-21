# Who Calls Just to Check on You?

Use cg-phone-only-rings-a5 for the delivery pair. Main Account renders
PhoneStudy in entry.tsx from frame 0 through 5399, inclusive. Use DejaVu Sans
Bold. PhoneReel is a five-second viewing sample from seconds 34–39.

The picture is silent. Mux the supplied 48 kHz stereo mix at zero. Keep
the full 90 seconds including the final chord. Do not layer additional music.
Verify H.264 BT.709 yuv420p, 1080×1920, exact 60 fps CFR, AAC stereo,
−14 LUFS and at most −2 dBTP on the final upload file. Check that the
phone is visible at the opening and during the birthday exchange, the one
tear rolls at 35–37 seconds, and the final question stays on screen.

The brief numbers 22 exchanges. All 22 are voiced. The sixth turn begins
at 16.5 seconds and the eighth at 24.6 seconds for breathing room. Read
script.json for each caption page. The speaker changes follow the dialogue,
with the mouth opening driven by the dry voice before the piano and pad.

## Voice attribution and rebuilding

Kokoro-82M by hexgrad, Apache License 2.0. See
[attribution](../../../../../docs/voice-attribution.md) and
[full license](../../../../../LICENSES/Kokoro-82M-Apache-2.0.txt).
This version and cg-nobody-checks-a5 use am_michael for A and am_echo
for B with Kokoro v1.0 q8 ONNX. No model or voice weights are included.

Prepare assets as in [the lamp setup](../lamp/HANDOFF.md). Use a separate
output directory with the same model, vocabulary and voice bank. Run
speech.py, score.py and master.py in this folder in that order, passing
that directory to each. The phonemes match script.json in spoken order.
Always pair the generated sync.json with its own master.

[Matched 90-second mix](https://drive.google.com/file/d/1jOCW4dYgDdmX9ImmiPiHGGs2-8j_zoaj/view)
SHA-256: c723bf3c545693c2b9aa1363107a7c26d436c2f0a03e1d627547dc5030acf496.
Measured −13.98 LUFS and −3.63 dBTP before AAC.
