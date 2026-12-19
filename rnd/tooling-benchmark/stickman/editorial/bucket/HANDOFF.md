# The Leaky Bucket

Main Account • cg-leaky-bucket.mp4 + cg-leaky-bucket.json • 1080×1920 • 60 fps CFR • 20.000 seconds

**Stop pouring harder into a leaking bucket. Plug the leak first.**

The two vessels start equally full with identical holes. A bigger jug might imply
that resources win. A race clock could suggest working faster. Keeping the same
jug and the same bucket makes the repair the only decisive difference.

## Silent script and storyboard

Times are seconds. The ending of each interval starts the next beat.

| Time | Action, camera and copy | Sound at source frame |
| --- | --- | --- |
| 0–3 | SAME LEAK. Both GOALS buckets sit at 12%. Three jets hit each puddle. Push in on the leaking bases and ease back to the decision. | Drain 0, splash 50, drain 120 |
| 3–5.2 | POUR MORE versus SEAL IT. Left swings the jug up. The rising number falls back. Track the right hand down to the first hole with a slight push. | Glug 210, first tape pop 292 |
| 5.2–7 | Keep the camera on both bases. A second surge escapes on the left. The second patch stops its own jet. | Glug 320, pop 390 |
| 7–9 | Third frantic pour. Third patch. Hold the dry gap beneath the repaired vessel, then pull back. | Glug 430, pop 488 |
| 9–12 | STILL LEAKS versus ONE POUR. Left slumps. Right tips the same jug once. Water starts at frame 570 with the sound. The retained water reaches 50%. | Stream 570, rising chime 716 |
| 12–15.5 | Hold the split. Left drains to 5%. Right reaches 100% and stops pouring. | Stream tapers at 890, chime 900 |
| 15.5–16.25 | Gold seal blooms beside FULL in the header, leaving GOALS clear. Leave the numbers visible. | Chord 930 |
| 16.25–20 | Hold both outcomes. DON’T POUR HARDER. PLUG THE LEAK FIRST. Keep the music through the last frame. | Chord tail under the closing line |

Mute review target — a viewer should see the same three leaks disappear one by one
before the winning pour. More effort leaves less water than one pour after repair.

## Integration

Use LeakyBucket from LeakyBucket.tsx with local frame 0 through 1199 in order.
BucketStudy in entry.tsx shows the isolated composition. BucketReel shows frames 540–659, 900–1019 and 1140–1199 for QA only. Keep DejaVu Sans available. The shared camera, PCM
writer, split stage and character live outside this topic directory.

Run `node effects.mjs /tmp/leaky.wav` here with Node 24. Align the mono 48 kHz
stem at frame zero. The --sample switch is only for BucketReel. No narration.
Main Account generates the 20-second ElevenLabs music_v2 instrumental. Plucked
groove until 9s, snap into piano and synth build until 16s, warm major resolution
through 20s. Keep the tape hits audible. Master to −14.0 LUFS and ≤ −2.0 dBTP.

Check the actual final export for yuv420p, BT.709, exact frame timing, audio
duration, loudness, continuous prop motion and safe text above y 1450.
Review contact sheets, OCR, metadata and delivery checks per Section 3.
Recheck any corrected export before direct Drive Incoming delivery.
