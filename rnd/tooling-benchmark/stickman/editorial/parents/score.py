"""Render the original felt piano and pad under the aligned dry dialogue."""
from pathlib import Path
import sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import write

out = Path(sys.argv[1])
rate = 24000
from spacing import space
voice = space(np.load(out/'speech.npy'))
music = np.zeros_like(voice)
rng = np.random.default_rng(53)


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


# A minor ninth, F major seventh, C major ninth, G sus.
chords = [(33,48,55,59,64),(41,48,57,60,64),(36,52,55,62,67),(31,50,55,60,62)]
for bar in range(37):
    bass, low, mid, high, top = chords[(bar+2)%4] if bar < 36 else chords[2]
    start = bar*4
    for n in [bass,low,mid]:
        note(start,n,True)
    note(start,low)
    note(start+.38,mid)
    note(start+1.84,top if bar%3 else high)
    if bar>=26:
        note(start+2.65,high)
        note(start+3.22,mid)
time = np.arange(len(voice))/rate
music *= (1+.46*np.clip((time-111)/21,0,1))*np.clip((146-time)/.8,0,1)
for start in (46,112):
    size = int(.38*rate)
    air = sosfilt(butter(3,[330,1850],fs=rate,btype='band',output='sos'),rng.normal(size=size))
    voice[start*rate:start*rate+size] += air*.042*np.sin(np.linspace(0,np.pi,size))**2
# The shared SIP animation contacts the lip at +0.98 and the desk at +2.12.
import json
import subprocess
lock = json.loads(Path('locked.json').read_text())
for effect, delta, peak in [('sip', .98, .036), ('mug-down', 2.12, .025)]:
    src = Path(__file__).resolve().parents[5] / 'public/sfx' / (effect + '.mp3')
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(src),'-ac','1','-ar',str(rate),'-f','f32le','-'])
    contact = np.frombuffer(raw, dtype='<f4')
    for cue in lock['sips']:
        pos = round((cue + delta) * rate)
        music[pos:pos+len(contact)] += contact * (peak / np.max(np.abs(contact)))
mix = np.tanh(voice+music)
write(out/'raw.wav',rate,mix.astype('float32'))
