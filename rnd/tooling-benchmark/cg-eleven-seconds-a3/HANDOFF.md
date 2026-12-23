# Eleven Seconds of Silence

## Account 3 animated revision · December 23

A radio booth above a mountain town. The mast pulses, rain crosses the windows, city lights shimmer and the reels accelerate as the friends rewind the tape.

The included JPEG is an identity and composition reference only. The rendered scene uses procedural layers. The shared SVG redraw preserves the swept hair on A and the curls on B. Each has a planted hip, breathing torso, separate head and jaw, jointed shoulder, elbow, wrist and fingers. The active jaw follows the measured voice envelope only inside the matching speaker's recorded window. Word onsets accent hand movement. Listeners shift their weight and nod near phrase endings. No captions, signage or overlays.

## Six acts · grounded hope

The first cut skipped the cost of letting a daughter hear the tape. Here the same eleven seconds change from evidence of shame to evidence of friendship. scripts/dialogue.json contains the spoken lines and sound cues. script.json locks the scene durations.

| Seconds | Turns | Action |
| --- | --- | --- |
| 0–15.32 | 1–3 | The tape is already rolling. Push in as the father asks for a cut before his daughter plays the show in class. |
| 15.32–45.21 | 4–9 | Hold both friends in frame. The weather report hid a word he could not say, even in snow. |
| 45.21–71.25 | 10–14 | Move closer as the offer to skip his introduction runs into the one thing she wants to hear, her father saying his name. |
| 71.25–88.02 | 15–17 | Let the admission sit. B lifts the cup, takes a sip from 76.05 to 76.45 and speaks at 76.99. |
| 88.02–103.72 | 18–20 | Widen to include the controls. B kept the microphone live and later cut the teacher’s order to switch it off. |
| 103.72–120 | 21–23 | A asks to keep the silence. Push toward the deck. B presses rewind at 115.70 and play at 118.24. The reels reverse with the whir, then resume forward motion under the green light. |

## Gate 1 evidence

Sip correction, December 23. Run python3 sip_test.py to trace the lip, straw and wrist in rendered path coordinates. Frames 4563–4587 cover the full sip. The straw clears before the reply at 76.99 s. See sip.jpg for full-resolution detail at 75.80, 76.05, 76.20, 76.45, 76.66 and 76.99 s. The source audio, locked script and delivery metadata are unchanged from a11b4d3.

Local US Kokoro voices am_fenrir and am_michael alternate across 23 turns. The 285 words match the decoded AAC transcript after numeral and punctuation normalization. The master measures −14.00 LUFS and −4.47 dBTP. The shortest gap between takes is 424 ms. The last voice ends at 117.41 seconds.

Run python3 scripts/gate1_dialogue_check.py script.json preflight.json for exact word comparison. Run python3 motion_test.py for jaw isolation and listener reactions. Run python3 preview.py to check the 7,200 frames of the 360×640 CFR60 review-only.mp4 and regenerate proof.jpg. contact.jpg shows the cup and tape keys at 0, 75.35, 76.2, 76.9, 110, 115.7, 116.9, 118.24 and 119.9 seconds.

## Dot 3 independent Gate 2

Use Python 3, cairocffi, NumPy, Pillow and FFmpeg with libx264. In a clean checkout run

    sha256sum -c SHA256SUMS
    python3 motion_test.py
    python3 film.py cg-eleven-seconds-a3.mp4
    python3 check.py cg-eleven-seconds-a3.mp4

Check full HD, frame cadence, color, audio packet identity, independent speech recognition, mix and synchronization. Inspect jaw and hand motion at the timestamps in timing.json, speaker switches, listener reactions, silhouette edges, atmospheric motion and metadata. Log failures with timestamps. Only on independent PASS, check duplicates and use [two person convo](https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41). Check exclusivity against the current queue and deliver one new TXT, JSON and final MP4 trio. Verify parent, sizes and SHA-256 and record links in Section 5. Keep Parents held. Never deliver the preview.
