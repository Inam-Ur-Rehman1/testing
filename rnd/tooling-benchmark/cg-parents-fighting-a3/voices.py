"""Generate dry US English dialogue takes with Kokoro-82M (Apache-2.0).
Run with the local ONNX model directory and an output directory as arguments.
"""
import json, sys, wave
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro

model, out = map(Path, sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
from locked import script
lines = script("tts_text")
assert all(a["end"] == b["start"] for a,b in zip(lines, lines[1:]))
voices = {"A": "am_fenrir", "B": "am_michael"}
import onnxruntime as ort
opt=ort.SessionOptions()
opt.intra_op_num_threads=2
k = Kokoro.from_session(ort.InferenceSession(str(model/"kokoro-v1.0.onnx"),opt), str(model/"voices-v1.0.bin"))
for i, line in enumerate(lines):
    parts = [line["words"]]
    if i == 10:
        parts = line["words"].split(" Then ")
        parts[1] = "Then " + parts[1]
    clips = []
    for part in parts:
        x, rate = k.create(part, voice=voices[line["speaker"]], speed=1.0, lang="en-us")
        if len(parts) > 1:
            active = np.flatnonzero(abs(x) > .003)
            x = x[max(0, active[0]-rate//50):active[-1]+rate//25]
        if clips:
            clips.append(np.zeros(round(.60*rate)))
        clips.append(x)
    x = np.concatenate(clips)
    active = np.flatnonzero(abs(x) > .003)
    x = x[max(0, active[0]-rate//25):active[-1]+rate//12]
    with wave.open(str(out/f"{i:02}.wav"), "wb") as w:
        w.setparams((1, 2, rate, 0, "NONE", "NONE"))
        w.writeframes((np.clip(x,-1,1)*31000).astype("<i2").tobytes())
    print(i, line["speaker"], round(len(x)/rate,3), line["end"]-line["start"], flush=True)
