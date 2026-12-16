# Reference-matched instrumental

Run **Reference-matched instrumental** once on the current video’s up-to-date
`codex/…` branch. It spends credits on one ElevenLabs Music v2 request after
checking the paid subscription. Use the fixture ID, its runtime in milliseconds,
and an original instrumental prompt describing the measured BPM, mood,
instruments, build and drop times. Use the assigned music prompt when provided.
Keep the branch idle until the generated commit lands.

Pull the branch. Set both `audio` and `race.music.track` to
`score-<video-id>.mp3`. The renderer plays this score once. Run
`python scripts/auto-generate-daily.py --check` and the slot dry run, then
listen to the mixed render and check the drops, narration and master levels.
The paid plan, instrumental request, duration and score digest are recorded
in `public/audio/race-tracks.json`. Scores stay out of the heavy-phonk rotation.

If processing or push fails, recover the original MP3 and any processed output
from the run artifact before considering another paid request. A rerun skips
generation. A separate dispatch can incur another charge if the score was
never committed. Never use a second dispatch to recover a failed push.
