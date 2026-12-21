"""Generate dry US English dialogue takes with Kokoro-82M (Apache-2.0).
Run with the local ONNX model directory and an output directory as arguments.
"""
import json, sys, wave
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro

model, out = map(Path, sys.argv[1:])
out.mkdir(parents=True, exist_ok=True)
lines = json.loads(Path(__file__).with_name("dialogue.json").read_text())
assert len(lines) == 22 and lines[0]["start"] == 0 and lines[-1]["end"] == 90
assert all(a["end"] == b["start"] for a,b in zip(lines, lines[1:]))
voices = {"A": "am_fenrir", "B": "am_michael"}
k = Kokoro(str(model/"kokoro-v1.0.onnx"), str(model/"voices-v1.0.bin"))
for i, line in enumerate(lines):
    x, rate = k.create(line["words"], voice=voices[line["speaker"]], speed=1.0, lang="en-us")
    active = np.flatnonzero(abs(x) > .003)
    x = x[max(0, active[0]-rate//25):active[-1]+rate//12]
    with wave.open(str(out/f"{i:02}.wav"), "wb") as w:
        w.setparams((1, 2, rate, 0, "NONE", "NONE"))
        w.writeframes((np.clip(x,-1,1)*31000).astype("<i2").tobytes())
    print(i, line["speaker"], round(len(x)/rate,3), line["end"]-line["start"], flush=True)

# Separate the emphatic answer and articulate the possessive.
for i,parts in [(4,['Never.', 'Not even the midnight airport pickup.']),(8,['Asking if I still had HIS spare cable.'])]:
    clips=[]
    for phrase in parts:
        x,rate=k.create(phrase,voice=voices['A'],speed=.92,lang='en-us')
        active=np.flatnonzero(abs(x)>.003)
        clips.append(x[max(0,active[0]-960):active[-1]+1920])
    if i==4:clips.insert(1,np.zeros(6400))
    with wave.open(str(out/f"{i:02}.wav"),"wb") as w:
        w.setparams((1,2,rate,0,"NONE","NONE"))
        w.writeframes((np.clip(np.concatenate(clips),-1,1)*31000).astype("<i2").tobytes())
