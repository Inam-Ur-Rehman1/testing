# Best Worker

Proposed filenames are cg-best-worker.mp4 and cg-best-worker.json. The Dec 20
office brief locks the ten beats. No narration or episode number.

**His work bought their rewards. He lost the years with his family.**

Keep the coins in the same spot. The trophy cannot replace those years.
A promotion or resignation would change the ending. The family is a printed
portrait. Cuts between floors keep the live cast to two in each shot.

## Silent script and storyboard

| Seconds | Picture | Original sound, frame |
| --- | --- | --- |
| 0–1.6 | Wide. The CF worker types. Each stroke drives cash uphill to the executive. | Keys every 10 frames |
| 1.6–3.4 | Cut upstairs. The eager manager catches the boss's bundle and pockets it in the drawer. | Throw 124, catch 154, drawer 186 |
| 3.4–5.4 | The manager steps over, drops two coins and leaves. | Separate rings 258 and 270 |
| 5.4–6.8 | Push closer. The worker frowns, clenches his teeth and doubles his pace. | Faster keys from 370 |
| 6.8–9.2 | Wide belt surge. Cut to leather bags and another bundle disappearing into the manager's drawer. | Packing 485, throw 493, catch 520, drawer 544 |
| 9.2–12.2 | Desk close-up. Afternoon, rain, snow, sunset. His hair and beard whiten while he types beside the same coins and frame. | Keys every six frames, rain 597, wind 641 |
| 12.2–14 | Executive applauds. Push into the manager's hand as he admires the car key. | Claps 744 and 756, key 792 |
| 14–16 | Key on his belt, the manager delivers BEST WORKER, claps and leaves. | Trophy 902, claps 921 and 933 |
| 16–18.5 | Worker lifts and turns the frame. Cut to his view as he wipes away dust to reveal his wife and three children. | Lift 982, wipe 1024, soft chord 1082 |
| 18.5–20 | Close on his eyes as tears collect and roll down his cheeks. | Let the chord decay under the score |

Mute check for Main Account — can a viewer say who kept the money, what
the worker got instead and why the family picture makes him cry?

## Integration

Use BestWorker from BestWorker.tsx with frame 0 through 1199, 1080×1920,
60 fps CFR. OfficeStudy in entry.tsx is the reference. OfficeReel is a
five-second excerpt using frames 552–731 and 1008–1127. Keep DejaVu Sans.
Shared Camera and PCM utilities live one directory above.

Run `node effects.mjs /tmp/office.wav` here with Node 24. Align the mono
48 kHz stem at frame zero. Use --sample only for OfficeReel. Main Account
adds a 20-second licensed music_v2 instrumental. Keep a restrained ticking
pulse under the keyboard, thin it out as he ages, then leave space for the
wipe and a sustained piano tail through the last frame. No voice.

Verify the full mix at −14.0 LUFS and ≤ −2.0 dBTP, yuv420p BT.709, all 1200
frames and synced audio. Check coin count, belt key, trophy lettering, photo
reveal, safe margins and final tears at phone size. Follow Section 3 final QC
and delivery protocol before Drive Incoming.
