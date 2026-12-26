# The Shape of Red

Account 3 · December 26 · 120 seconds · uncaptioned silhouette film

A photographer knows his mother by the way she holds an umbrella. The award judges saw a color he could not distinguish. His friend helps him write the story behind the image.

## Six beats

- 0–14.82 seconds. Enter the darkroom under a red lamp. The print lies unlit.
- 14.82–45.94. A admits to hiding his color vision since kindergarten.
- 45.94–61.13. B challenges the reason he turned down a newspaper job.
- 61.13–87.64. Push in on the tiny detail that gave his mother away. B takes a sip before recalling her coffee cup.
- 87.64–108.51. B reaches for the light table and presses the switches at 101.40 and 104.24. The monochrome print appears.
- 108.51–120. A finds his opening line. Move into the photograph during his final line.

The articulated SVG profiles retain the paired character designs. The camera, hanging prints, light, dust and water move independently. Jaw movement follows the local Kokoro voice envelope. A uses am_fenrir and B uses am_michael. The master includes the existing Official track and timed water and switch cues.

## Source checks

Run python3 scripts/gate1_dialogue_check.py script.json preflight.json for the normalized 288-word transcript. The exact AAC measures −14.00 LUFS and −4.30 dBTP. Run python3 sip_test.py to check contact from 73.25 to 73.65 seconds. Run python3 motion_test.py for speaker and listener isolation. Run python3 preview.py for full decode of the 360×640 review copy and audio packet comparison.
## Dot 3 independent Gate 2

Use Python 3, cairocffi, NumPy, Pillow and FFmpeg with libx264. In a clean checkout run

    sha256sum -c SHA256SUMS
    python3 motion_test.py
    python3 film.py cg-shape-of-red-a3.mp4
    python3 check.py cg-shape-of-red-a3.mp4
    python3 cadence.py cg-shape-of-red-a3.mp4

Check full HD, frame cadence, color, audio packet identity, independent speech recognition, mix and synchronization. Inspect jaw and hand motion at the timestamps in timing.json, speaker switches, listener reactions, silhouette edges, atmospheric motion and metadata. Log failures with timestamps. Only on independent PASS, check duplicates and use [two person convo](https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41). Check exclusivity against the current queue and deliver one new TXT, JSON and final MP4 trio. Verify parent, sizes and SHA-256 and record links in Section 5. Keep Parents held. Never deliver the preview.

## December 26 correction after the 06:45 review

This revision supersedes 0d640ad. The T15 voice runs from 71.070 to 75.400 seconds. B reaches at 71.68, drinks at 73.25–73.65 and finishes withdrawing at 75.15, before his reply at 76.71. The sound follows the 25 contact frames. Check sip.jpg and sip_test.py.

The photograph now separates the mother's curved little finger from three bent fingers. Each surrounding figure has two hands at different heights on the shaft. Compare print.png (HD source crop, frame 7199) with the decoded phone preview in contact.jpg.

The original dry T10 and the new AAC isolated at 46.000–49.539 seconds both yielded “turned down” at beams 1 and 5. See turn10.json. Reproduce with python3 turn10.py followed by the local Whisper model directory. The script and voice takes are unchanged. Please verify again on the final encode.
