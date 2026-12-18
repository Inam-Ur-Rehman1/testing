# The Applause Trap

Main Account • 20261219-22 • standalone • 1080×1920 • 60 fps CFR • 1,200 frames

Use the named export ApplauseTrap from ApplauseTrap.tsx with a zero-based local frame.
TrapStudy in workshop.tsx is the isolated reference composition. TrapSample is a
five-cut QA reel. For the full story, supply frames 0 through 1199 in order.
Keep the current 1080×1920 SVG coordinates and fit the composition at native size.
All artwork is procedural. No fonts, media files or web requests need to be added
to the scene. Use DejaVu Sans on the renderer for matching text metrics.

## Visual script and storyboard

| Frames | Picture and acting | On-screen copy |
| --- | --- | --- |
| 0–179 | Equal tools and slabs. CF hoodie on the left follows the plan. Coral sweater on the right raises both arms as the sign pops. | Same goal. / One posts it. |
| 180–419 | Four hearts burst from the counter. Cut attention back to the moving wrench and gold bolt heads. | The likes roll in. / One starts. |
| 420–599 | The counter stalls at 999. The sign tilts and loses color. The worried builder drops the wrench. Pull back to reveal the plots. | The likes stop. / So does he. |
| 600–959 | Days 7, 30, 60. Three floors land on successive beats. The right plot stays bare at QUIT DAY 3. | One floor. / Then two. / Then three. |
| 960–1199 | Day 90. Sunlight on the finished house. Hold the other builder's stunned reaction and the full takeaway. | Build first. / Share the result. |

This is a fictional example. Keep the takeaway specific to these two builders.
No spoken narration, series numbering, scientific statistic or second part.

## Sound and delivery

From this directory under Node 24, run `node effects.mjs /tmp/applause.wav`.
Place the resulting 48 kHz mono stem at frame 0. The sounds array in applause.ts
is the cue sheet. Paper at 12, sign at 72, likes at 180/208/236/264, wrench
at 330/372, sign cutoff at 420, dropped tool at 485, calendar turns at
600/720/840, floor hits at 648/768/888, roof at 960 and closing note at 1060.
The optional --sample flag retimes effects only for TrapSample.

Main Account adds one 20-second ElevenLabs music_v2 instrumental.
Suggested prompt — playful pizzicato and muted woodblocks at 120 BPM, bright opening,
brief rest at seven seconds, building rhythm from ten seconds, warm resolving
chord at sixteen seconds with a short tail to twenty. No voices or lyrics.
Mix under the action and master the combined track to −14.0 LUFS integrated,
maximum −2.0 dBTP. Check the encoded mix, exact duration and caption legibility
before delivering the production MP4 and JSON. Keep the QA reel separate.
