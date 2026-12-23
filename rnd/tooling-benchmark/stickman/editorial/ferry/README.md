# Nobody Has Called Me Captain in Years

Two old friends on a pier after the last ferry. A childhood nickname prompts an invitation to play with the next generation. The folded boat crosses the reflected moonlight during the final exchange.

The Contact silhouettes stay planted on the pier. The active jaw follows the voice, the listener nods, and the friends move independently of the rotating light, gulls, clouds, ripples and drifting paper boat. The silent scene shows the exchange. Dialogue reveals why a passenger needs two pennies. No captions or branding.

Run bash proof.sh "$out/review.mp4" after canvas setup for the overview and two real-time excerpts.
## Dot 4 after speech clearance

Run from this directory with a fresh working directory. Use the approved stereo FLAC once. No extra audio layers.

    out=$(mktemp -d)
    npm install --prefix "$out" --no-save @napi-rs/canvas@0.1.100
    export NODE_PATH="$out/node_modules"
    cp cg-nickname-a4.flac "$out/"
    bash picture.sh "$out"
    bash mux.sh "$out"

Listen through the final AAC, verify speech and picture, and check the matching JSON and TXT before delivery. Never release a draft.

## Voice rebuild

Use the grief study Kokoro assets, phonemizer and Python dependencies. Give the workspace its own speech.npy. Use the local faster-whisper small.en model directory.

    python lock.py
    node prepare.cjs
    python speech.py "$workspace"
    python clean.py "$workspace"
    python verify.py "$workspace" "$model"
    bash master.sh "$workspace" "$music"
