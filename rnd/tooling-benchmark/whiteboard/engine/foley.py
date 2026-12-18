"""Synthesize a 48 kHz mono board stem from frame intervals [start, end)."""
import json
import sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import write


def render(sheet):
    rate = 48000
    sample = lambda frame: round(frame * rate / sheet['fps'])
    track = np.zeros(sample(sheet['frames']))
    rng = np.random.default_rng(734)
    for kind, intervals in sheet['effects'].items():
        for start, end in intervals:
            i, j = sample(start), sample(end)
            t = np.arange(j-i)/rate
            u = t*rate/(j-i)
            def noise(lo, hi):
                filt = butter(2, [lo, hi], fs=rate, btype='bandpass', output='sos')
                return sosfilt(filt, rng.normal(size=len(t)))
            def tone(hz):
                return np.sin(2*np.pi*hz*t)
            if kind == 'pen':
                x = noise(970, 3650)*.062*(.65+.3*tone(11))*np.sin(np.pi*u)**.28
                for a,b,_ in sheet['voice']:
                    clock = t+i/rate
                    r = np.clip(np.minimum(1+(clock-a/sheet['fps'])/.05,
                                           1+(b/sheet['fps']-clock)/.11),0,1)
                    x *= 10**(-3*r*r*(3-2*r)/20)
            elif kind in ('air','glide','roll','wipe'):
                lo,hi,gain = {'air':(110,380,.018),'glide':(160,760,.046),
                              'roll':(85,460,.073),'wipe':(240,1650,.18)}[kind]
                x = noise(lo,hi)*gain*np.sin(np.pi*u)**1.4
                if kind == 'wipe':
                    x *= .7-.3*np.cos(6*np.pi*u)
            elif kind == 'brake':
                x = .025*np.sin(2*np.pi*(590*t-370*t*t))*np.sin(np.pi*u)**2
            elif kind == 'impact':
                x = (.19*np.sin(2*np.pi*(76*t-24*t*t))+.13*noise(110,740))*np.exp(-7*u)
            elif kind == 'click':
                x = (.11*tone(226)+.16*noise(450,2400))*np.exp(-10*u)
            elif kind == 'shimmer':
                x = .06*(tone(880)+.55*tone(1320)+.24*tone(1760))*np.exp(-5*u)
            else:
                raise ValueError(kind)
            track[i:j] += x*np.minimum(1,t*250)*np.minimum(1,(j-i-t*rate)/480)
    assert np.isfinite(track).all() and 0 < np.max(abs(track)) < 1
    write('effects.wav',rate,np.int16(track*32767))


if __name__ == '__main__':
    render(json.loads(Path(sys.argv[1]).read_text()))
