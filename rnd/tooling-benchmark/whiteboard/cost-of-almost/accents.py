"""Run in scratch space to regenerate effects.wav including the X and latch."""
import json
import sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root.parent / 'engine'))
from foley import render

sheet = json.loads((root/'cues.json').read_text())
render(sheet)
rate, pcm = wavfile.read('effects.wav')
track = pcm.astype(float)/32767
rng = np.random.default_rng(321)

def add(frame, effect):
    start = frame * rate // sheet['fps']
    track[start:start+len(effect)] += effect

def rasp(t, low, high):
    band = butter(2, [low, high], btype='bandpass', fs=rate, output='sos')
    return sosfilt(band, rng.standard_normal(len(t)))

# Two short strokes with a stronger second downbeat.
for frame, level in zip(sheet['slashFrames'], [.092, .122]):
    t = np.arange(4800)/rate
    grain = rasp(t, 1200, 6300)
    nib = np.sin(2*np.pi*(1520*t - 4400*t*t))
    add(frame, level*(grain+.16*nib)*np.sin(np.pi*t/.1)**.65)

t = np.arange(6900)/rate
metal = .13*np.sin(2*np.pi*1840*t)+.067*np.sin(2*np.pi*3170*t)
latch = .19*rasp(t, 1950, 9800)*np.exp(-155*t)+metal*np.exp(-62*t)
add(sheet['unlockFrame'], latch*np.minimum(1, t*1800))
assert len(track)==960000 and abs(track).max()<1
wavfile.write('effects.wav',rate,np.int16(track*32767))
