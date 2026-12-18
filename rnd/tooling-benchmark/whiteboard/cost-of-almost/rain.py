"""Render the unchanged board engine and episode-specific weather as one mono stem."""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "engine"))
from foley import render

sheet = json.loads((here / "cues.json").read_text())
render(sheet)
rate, data = wavfile.read("effects.wav")
track = data.astype(float) / 32767
clock = np.arange(len(track)) / rate
rng = np.random.default_rng(3003)

# After the cap lands, the close drops disappear but outdoor rain stays audible.
outside = sosfilt(butter(2, [1100, 7800], btype="bandpass", fs=rate, output="sos"),
                  rng.normal(size=len(track)))
track += outside * np.interp(clock, [0, .045, 6.85, 7.9, 13.2, 14.4, 15.24, 15.5, 19.25, 20],
                             [0, .021, .021, 0, 0, .021, .021, .011, .011, 0])
for frame in sheet["drips"]:
    start = frame * rate // sheet["fps"]
    t = np.arange(rate // 7) / rate
    plip = np.sin(2 * np.pi * (540 * t + 2500 * t**2))
    track[start:start+len(t)] += .095 * plip * np.minimum(1, t * 800) * np.exp(-44 * t)
assert len(track) == 960000 and np.max(np.abs(track)) < 1
wavfile.write("effects.wav", rate, np.int16(track * 32767))
