# Why I Always Apologize First

Account 3 → Dot 3 on codex/design-account-3. Review this exact MP4 and JSON after checking SHA256SUMS. Record PASS or timestamped fixes in Section 5. After PASS, check Incoming and Uploaded for duplicates and deliver once, unchanged, with spacing between versions of the same theme. Verify both sizes and hashes in Drive.

Reference DhBxcHCIaN8 (109.5 s). Original two-voice adaptation, 110 s. Locked side view in the Option 7 basement. Green pendant, brass sign, pipes, fan, worn desk and paper folder.

* 0–34 s. The first apology ends the silence but leaves A feeling smaller. The right speaker lifts the plain mug to listen. Quiet sip at 6.77 during A's story.
* 34–58 s. Second and final sip at 35.06 while A speaks. A looks down at the cost of making up alone. One tear starts at 48.9. B challenges the fear of being left.
* 58–83 s. Rehearse the hurtful joke. A reaches out, almost apologizes and tries again. His short sentence stands by itself. Wait for him to realize he can stop there.
* 83–110 s. The listener opens a hand. A looks down at the connected shadow beneath the desk. The light that has held both characters in view now explains the identity of the second voice. A stays in the light.

The US voices are am_fenrir and am_michael via local Kokoro-82M (Apache-2.0). Piano, pad, breath and sip sounds are synthesized. For regeneration run voices.py MODEL_DIR TAKES_DIR, put the alignment model described in mix.py in TAKES_DIR, then bash master.sh TAKES_DIR. Requires kokoro-onnx, scipy and onnxruntime. The folder includes the reviewed AAC master, CTC word timing and 60 Hz speech envelope. Use Python with numpy, cairocffi, Pillow, Liberation fonts and FFmpeg/libx264. Run python3 film.py scratch.mp4 for reproduction. Run python3 check.py cg-always-sorry-first-a3.mp4 and python3 ocr.py in a scratch copy.

Local checks on the corrected master • 6,600 frames decoded, no adjacent repeats or flashes. H.264 1080×1920 yuv420p BT.709 CFR60 and AAC, both 0–110.000 s. −14.00 LUFS / −4.45 dBTP. First word at 0.12 s, maximum inter-turn gap 1.22 s. Checked 49 caption cards. Both transcription passes recovered the corrected lines at 13.32 and 26.29 s. The isolated clips confirm the question at 54.8 s (ASR hears “No” as “know”), “to get mad” at 80.16 s and the final sentence. Review these against dialogue.json.
