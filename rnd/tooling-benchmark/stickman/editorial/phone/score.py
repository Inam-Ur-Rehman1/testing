"""Render the original felt piano and pad under the aligned dry dialogue."""
from pathlib import Path
import sys
import numpy as np
from scipy.io.wavfile import write

out = Path(sys.argv[1])
rate = 24000
voice = np.load(out/'speech.npy')
music = np.zeros_like(voice)


def note(start, midi, pad=False):
    pos = int(start*rate)
    dst = music[pos:pos+rate*7]
    t = np.arange(len(dst))/rate
    w = 2*np.pi*440*2**((midi-69)/12)*t
    if pad:
        shape = np.minimum(1,t/1.3)*np.minimum(1,(7-t)/3)
        dst += .005*shape*(np.sin(w)+.57*np.sin(1.003*w)+.24*np.sin(2*w))
    else:
        tone = sum(g*np.sin(w*h)*np.exp(-t*k) for g,h,k in
                   [(1,1,.89),(.38,2.001,1.4),(.16,3.005,2.5),(.08,4.01,4)])
        dst += .024*np.minimum(1,t/.009)*tone*np.minimum(1,7-t)


# Am add nine, F major seventh, C add nine and G.
chords = [(33,52,60,64,71),(41,53,57,60,64),(36,52,55,62,67),(31,50,55,59,62)]
for bar in range(22):
    bass, low, mid, high, top = chords[bar%4] if bar < 21 else chords[2]
    start = bar*4
    for n in [bass,low,mid]:
        note(start,n,True)
    note(start,low)
    note(start+.11,mid)
    note(start+1.74,top if bar%3 else high)
    if bar>=15:
        note(start+2.76,high)
        note(start+3.22,mid)
time = np.arange(len(voice))/rate
music *= (1+.46*np.clip((time-61)/21,0,1))*np.clip((90-time)/.8,0,1)
mix = np.tanh(voice+music)
write(out/'raw.wav',rate,mix.astype('float32'))
