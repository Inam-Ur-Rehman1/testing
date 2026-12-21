# What My Parents Were Really Arguing About

Account 3 → Dot 3 on codex/design-account-3. Review this exact MP4 and JSON after checking SHA256SUMS. Record PASS or timestamped fixes in Section 5. After PASS, check Incoming and Uploaded for duplicates and deliver once, unchanged, with spacing between versions of the same theme. Verify both sizes and hashes in Drive.

Reference DhD6oxOIGBo (145.75 s). Original two-voice adaptation, 146 s. Locked side view, Option 7. Warm green pendant, brass wall sign, cabinet and vintage fan. Keep both faces in shot throughout.

* 0–40 s. First the name through the wall, then the drive home. A opens his palm before dropping his gaze at the layoff. B listens and takes two small sips, SFX at 8.73 and 33.08 within A's turns.
* 40–70 s. Hold the room on the childhood reflex with the pillow. A looks down and then opens his hand at the text from downstairs.
* 70–104 s. The sheets with blue boats explain the argument. Hold the silence between the question and Dad's message. Piano and a low pad leave space for A's voice.
* 104–132 s. The confession on the stairs. A tear starts at 118.1. B extends his hand on the choice between a resume and a son.
* 132–146 s. A smiles, decides to go down and eat, then B asks what the viewer needed to hear. Let the last note decay.

The US voices are am_fenrir and am_michael via local Kokoro-82M (Apache-2.0). Piano, pad, breath and sip sounds are synthesized. For regeneration run voices.py MODEL_DIR TAKES_DIR, put the alignment model described in mix.py in TAKES_DIR, then bash master.sh TAKES_DIR. Requires kokoro-onnx, scipy and onnxruntime. The folder includes the reviewed AAC master, CTC word timing and 60 Hz speech envelope. Use Python with numpy, cairocffi, Pillow, Liberation fonts and FFmpeg/libx264. Run python3 film.py scratch.mp4 for reproduction. Run python3 check.py cg-parents-fighting-a3.mp4 and python3 ocr.py in a scratch copy.

Local checks • Both tracks 0–146.000 s, 1080×1920 H.264 yuv420p BT.709 CFR60 and AAC. All 8,760 frames decoded without adjacent repeats or flashes. −14.00 LUFS / −4.27 dBTP. First word at 0.14 s, longest gap between turns 1.75 s. Inspected 60 caption cards via OCR, sip frames and end beat. Check the distinction between “Then my name, twice” and ASR's “than” at 44 s. The script and caption use “Then.” The isolated Dad message recovered “kiddo.”
