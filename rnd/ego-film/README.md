# EGO vs TALENT • The lunch bet

Private review build on codex/ego-talent, based on dcda0a3. This is a new performance of the classroom episode. It does not edit scheduling, daily renders, secrets or publishing.

## Cast and direction

Use the all-male rooftop lineup as the visual reference. EGO wears the second man's black training top with red stripes and has his dark buzz cut. TALENT wears the fourth man's yellow jacket with headphones and has his curls, stud and facial hair. Keep the other designs for future episodes. The owner's appearance revision applied only to Discipline. No additional characters enter this story. The four established original local voice presets are am_michael for Discipline, am_eric for Obsession, am_puck for Madness and am_liam for Motivation. This episode casts am_eric for EGO and am_liam for TALENT. The performances are synthetic and use no cloned reference audio.

The reference's editing principle is claim, visible evidence, reaction. Open on the lunch bet, widen to the sleeping student, alternate scores and close-ups, raise the stakes to five lunches, invite a mental answer before correcting 54, compress the one-minute drill, then reveal the A++ and pay off the extra chips. The 60/60 is a practice score. The retest is a different paper. Keep future scripts conversational, with an early challenge and a visible payoff. Treat this as the new creative direction. Existing scheduled episodes have not been migrated.

## Rebuild

From rnd/ego-film, with Node 24, npm, Arial or compatible sans-serif fonts and FFmpeg with x264 and AAC on PATH:

    npm install
    npm test
    npm run build

This is an offline frame render after installation. It reads the committed mix and performance, hashes scene inputs and resumes complete numbered JPEG frames under cache. Budget several GB. Set JOBS to the number of processes (default 7). Set FFMPEG to the absolute executable path when needed. Optional native acceleration on Windows from a Visual Studio x64 tools shell:

    cl /std:c++17 /O2 /fp:fast /LD /EHsc pixels.cpp /link /OUT:pixels.dll
    set PIXELS=%CD%\pixels.dll

Without PIXELS the portable JavaScript path uses the same geometry with slightly different lighting and antialiasing. The default output within a repository checkout is public/ego-review/Ego-vs-Talent.mp4, ignored by Git. For a standalone copy set FILM_OUT to an absolute MP4 path. After building, load rnd/tooling-benchmark/index.ts and select rnd-ego-talent. The previous layout is rnd-ego-talent-blocking. Example stills in seconds:

    node film.cjs 540 0.6 2.7 6.7 8.3 15 17.9 19 21 28 36 37.7 39

## Editing

- classroom.cjs sets the camera, cuts, timelines, body poses and prop positions. film.cjs draws English titles and captions. Keep this scene independent of the legacy stick-figure renderer.
- cast.cjs, heads.cjs and wardrobe.cjs construct the body and fitted 3D head, mouth and clothing meshes. cast-map.png and wardrobe.png are purpose-made texture atlases from the approved lineup. Regenerating the atlases requires refitting their pixel profiles. stage.cjs handles geometry and lettering. raster.cjs and pixels.cpp are the depth-buffer renderer.
- performance.json contains 21 timed lines, actor indices 0/1 and the 60 Hz jaw envelope. dialogue.wav and mix.wav are full-length 24 kHz stems. For changes use voices.mjs with kokoro-js 1.2.1 and the local onnx-community/Kokoro-82M-v1.0-ONNX q8 files. Run python audio.py takes PATH_TO_FFMPEG with NumPy, SciPy and the repository audio library present. Match each new line to its cut and listen again. The phonk-heavy-3 track and short effects come from the existing project.
- Test the grade, timer and card inserts on a phone. Check wrist positions, pen grip, crossed-out maths, book opening, sleepy posture, neck joins, mouth closures and the final two-person shot. This is a review build. The stylised hands, compressed card sweep, book motion and audio-driven mouth are approximations. No release or final continuity sign-off is implied.

### Linux review build

Use Node 24, FFmpeg with libx264, a C++17 compiler and a compatible sans-serif font.
Run these commands from this directory.

```sh
npm ci
npm test
g++ -std=c++17 -O3 -march=native -fPIC -shared pixels.cpp -o /tmp/ego-pixels.so
PIXELS=/tmp/ego-pixels.so JOBS=2 npm run build
```

The audio gain and oversampled limiter are calibrated for the checked-in mix.
Measure the decoded AAC again after any sound change. The target is −14 LUFS
integrated with true peak at or below −1.5 dBTP. The remixed file stays private.
