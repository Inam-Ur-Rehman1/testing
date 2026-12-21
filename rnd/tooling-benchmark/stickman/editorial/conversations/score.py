"""Render the original felt piano and pad under the aligned dry dialogue."""
from pathlib import Path
import sys
import numpy as np
from scipy.io.wavfile import write

out = Path(sys.argv[1])
rate = 24000
name = Path.cwd().name
voice = np.load(out/(name+'.npy'))
length = len(voice)//rate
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


# Each story has a separate progression and pulse.
period, chords = {
    'chair': (4, [(36,55,60,64,71),(33,52,60,64,69),(41,53,57,60,67),(31,50,55,62,71)]),
    'sheets': (4.5, [(38,53,57,60,65),(34,50,57,62,69),(41,48,57,60,67),(36,52,55,62,64)]),
    'sorry': (3.5, [(40,55,59,62,66),(36,52,55,59,64),(31,50,55,59,69),(38,54,57,62,69)]),
}[name]
bars = round(length/period)
for bar in range(bars):
    bass, low, mid, high, top = chords[bar%4] if bar < bars-1 else chords[2]
    start = bar*length/bars
    for n in [bass,low,mid]:
        note(start,n,True)
    note(start,low)
    note(start+.11,mid)
    note(start+1.74,top if bar%3 else high)
    if start >= length-30:
        note(start+2.76,high)
        note(start+3.22,mid)
time = np.arange(len(voice))/rate
music *= (1+.46*np.clip((time-length+30)/21,0,1))*np.clip((length-time)/.8,0,1)
if name == 'sorry':
    # Give B's short question a quiet beat without a piano attack under it.
    fade = np.clip((np.abs(time-27)-1)/.35, 0, 1)
    music *= fade*fade*(3-2*fade)
mix = np.tanh(voice+music)
write(out/(name+'.wav'),rate,mix.astype('float32'))
