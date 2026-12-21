# When You're Only Called for Favors

Account 3 → Dot 3 on codex/design-account-3. Review this exact MP4 and JSON after checking SHA256SUMS. Record PASS or timestamped fixes in Section 5. After PASS, check Incoming and Uploaded for duplicates and deliver once, unchanged, with spacing between versions of the same theme. Verify both sizes and hashes in Drive.

The numbered brief contains 22 spoken turns despite the 24-turn heading. All 22 are present in dialogue.json. The shot holds both listeners under the green pendant in the Option 7 basement. Keep the brass plaque, folder and mug in view. The phone stays down.

* 0–20 s. The open palm lists favors. The listener lifts his mug at 6.40 and puts it down by 8.64. Soft sip at 7.28 under A only.
* 20–32 s. A lowers his gaze at the birthday memory. Second and last lift at 20.43–22.79, soft sip at 21.32 under A.
* 32–46 s. A reaches out then withdraws. One tear starts at 35.25. Hold on his face through the answer.
* 46–75 s. B offers a hand over the desk while explaining the three kinds. A drops his gaze at the fear of being useful only.
* 75–90 s. B reaches across on the two-in-the-morning reveal. A's expression softens when he realizes his friend needed nothing. Piano decays under the closing question.

The US voices are am_fenrir and am_michael via local Kokoro-82M (Apache-2.0). Piano, pad, breath and sip sounds are synthesized. For regeneration run voices.py MODEL_DIR TAKES_DIR, put the alignment model described in mix.py in TAKES_DIR, then bash master.sh TAKES_DIR. Requires kokoro-onnx, scipy and onnxruntime. The folder includes the reviewed AAC master, CTC word timing and 60 Hz speech envelope. Use Python with numpy, cairocffi, Pillow, Liberation fonts and FFmpeg/libx264. Run python3 film.py scratch.mp4 for reproduction. Run python3 check.py cg-phone-only-rings-a3.mp4 and python3 ocr.py in a scratch copy.

Local QA on the staged file decoded all 5,400 frames at CFR60 with zero adjacent repeats or full-frame flashes. Both streams start at zero and end at 90 s. 1080×1920 H.264 yuv420p BT.709 and AAC, −14.01 LUFS / −4.56 dBTP. Checked 40 caption cards. Full-length ASR misread plurals at 46–51 s. A separate transcription of that exact interval recovered “ones who need you, ones who just want fun.” Please verify independently.

Timing revision • Use only the MP4 with SHA-256 starting 9e22e0f7. The dash stays attached to “well” for highlighting. All 227 spoken tokens now have one measured onset each. Check “period” at 65.32 s through “leave” at 72.32 s. This replaces b02881d.
