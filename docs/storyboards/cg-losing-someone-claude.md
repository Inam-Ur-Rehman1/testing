# Storyboard — cg-losing-someone-claude (#8, "The Quiet After Losing Someone You Love")

- **Assignment:** Gemini auto-dispatch, Dec 22 2026, 3:57 PM PKT (owner zero-wait override 12:55 PM PKT).
- **Reference:** @reveriez.z.z "Losing someone you love" (DKsW7Bgsnw2), 62.58 s. It is a silent, one-figure grief montage.
  The audio is a hummed song, and Whisper hears no words.
- **Ours:** 62.6 s, 1080×1920, 60 fps, slot pin 20261228-22.
- **Adaptation rule (1-to-1):**
  - Same story, beat order and character count: one figure on screen, and the loved one only in the phone photo and the chat.
  - Our own art and wording.
  - One fixed wide shot. The reference's cuts become short lamp-out dips. The phone close-ups become a phone card over the
    room, so there is no camera zoom and no cut.
- **Voice:** the reference's own on-screen text beats are voiced on their timecodes. No new lines are added. This passes
  Gate 1's dialogue check and the Dec 10 voice lock.
  - Hero, inner voice: A = Kokoro am_michael, speed 0.9. His mouth never moves.
  - Loved one's old chat message, from the phone: B = Kokoro af_heart, speed 0.96.
- **Title:** on screen only.
- **Music:** a 62.6 s arrangement of the approved Dec 17 piano score, −2 semitones, with no new generation.
- **SFX:** a tap as the phone goes down on the table, and a soft pop for each chat bubble.
- **Set ("alone"):** one small night room, drawn 1.1×.
  - Bed on the left, with a teal blanket.
  - Framed **CoachFlow** print above the bed, white on navy and legible at phone size.
  - Nightstand lamp with a warm glow.
  - Table at the front right with an untouched bowl of soup and a spoon.
  - Window at the top right: moon, far rooftops, thin curtains, and a moonlight shaft falling on the middle of the room.
- **Hero:** a soft periwinkle figure (appealing, sympathetic) with sad half-lidded eyes and worried brows.
- **Loved one:** shown only in the photo, warm cream, with a wide smile and an arm around the hero.
- **No cup or sips:** this is one figure, not a two-figure dialogue.

| Time (s) | Reference beat | Ours |
|---|---|---|
| 0.00–4.40 | Lying awake in bed; title "Losing someone you love" | Frame 0: the hero lies awake on the pillow under the blanket, eyes wet, a tear wells at 1.0 s. The HUD title "When you lose someone you love" (serif italic, 2 lines, y 222–362) is on screen from frame 0. Music from 0.00. |
| 4.40–5.00 | Cut | Lamp-out dip. |
| 5.00–9.80 | At the table, untouched soup, head on hand | Seated behind the table, head resting on one hand, the other hand by the bowl; faint steam rises from the untouched soup. |
| 9.80–10.60 | Black | Lamp-out dip. |
| 10.60–18.40 | Lying with the phone lit: the photo of the two, close on the loved one's smile, phone goes dark | Propped on the pillow, phone held up, its glow on the face. 11.9–15.0: phone card opens with the photo of the two in the sun (the loved one's arm around the hero); 13.3–14.6 it closes in on the loved one's smile. 16.8: the screen goes dark, the phone comes down to rest on the blanket under his hand. |
| 18.40–19.00 | Cut | Lamp-out dip. |
| 19.00–25.60 | At the table with the phone; the photo again; sets the phone down | Seated, both hands holding the lit phone. 20.6–22.3: the photo card again. 23.4–24.2: sets the phone face-down on the table (tap at 24.0). |
| 25.60–32.90 | Face in hands: "I need you", "Please come back" | Both hands cover the face, shoulders shaking, tears fall below the hands. Inner voice in the HUD band, word by word: 27.6 "I still **need** you." · 29.9 "Come back to me. / Please." |
| 32.90–34.10 | Black | Lamp-out dip. |
| 34.10–45.60 | Lying, an old chat: typing…, "want to go for a walk?", reply "No, sorry I am busy" | Propped with the phone again. 35.3–42.9: the chat card. Typing dots, then at 37.5 the loved one's grey bubble "Can we go for a / walk tonight?", heard in the loved one's voice (soft pop). At 39.9 his blue reply "Sorry, not today. / I'm busy." in his voice (soft pop); while the card is up this line sits in the bubble only. A tear at 41.0. 43.1: the screen goes dark and the phone comes down. |
| 45.60–46.90 | Black | Lamp-out dip. |
| 46.90–54.10 | Standing by the night window: "Life feels colorless without you" | Standing in the middle of the room in the moonlight shaft, arms hanging. 47.6–49.6: the colour drains out of the whole room. 48.6: "Nothing has **color** / without you." |
| 54.10–55.10 | Black | Lamp-out dip; a little colour returns (still muted). |
| 55.10–62.60 | Curled in bed, a tear: "Will it ever stop hurting?", "Nothing matters now." | Curled on his side under the blanket, a hand under the cheek. A tear rolls at 55.6. 55.4: "Does it ever / stop hurting?" 58.0: "Everything feels / so **quiet** now." The music tail runs 60.6–62.6 into the loop back to frame 0 (the same bed). |

- **Gates:**
  - Pre-TTS PASS. Stage 2.5 lock PASS (7 scenes, 36 words, 143 wpm of speech).
  - Stage 3.5 per-clip Whisper 3-way diff PASS (one fix: "Want to go" was heard as "wanna go", so it was reworded to
    "Can we go").
  - gate1_dialogue_check PASS: 3 turns, longest 21 words, 37/37 words matched.
- **Lines kept as the reference's meaning, in our own words:**
  - "I need you" → "I still need you."
  - "Please come back" → "Come back to me. Please."
  - "want to go for a walk?" → "Can we go for a walk tonight?"
  - "No, sorry I am busy" → "Sorry, not today. I'm busy."
  - "Life feels colorless without you" → "Nothing has color without you."
  - "Will it ever stop hurting?" → "Does it ever stop hurting?"
  - "Nothing matters now." → "Everything feels so quiet now." This is softened so the ending reads as grief, not hopelessness.
