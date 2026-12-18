"""Render the isolated pilot effects at 48 kHz."""
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import write

rate = 48000
rng = np.random.default_rng(34)
track = np.zeros(rate * 20)

# Guide VO phrase boundaries. Ease the pen down before each line and back up after it.
speech = [(.09, 1.32), (1.69, 2.79), (3.14, 5.59), (6.09, 6.79), (7.32, 8.55),
          (8.88, 11.02), (11.50, 12.80), (13.09, 13.84), (14.25, 15.47), (16.30, 18.77)]

def cue(at, duration, kind):
    i = round(at * rate)
    t = np.arange(round(duration * rate)) / rate
    u = t / duration
    def noise(lo, hi):
        return sosfilt(butter(2, [lo, hi], fs=rate, btype='bandpass', output='sos'),
                       rng.normal(size=len(t)))
    if kind == 'pen':
        x = noise(1250, 4900) * (.6 + .35*np.sin(71*t+2*np.sin(25*t)))
        x *= .12*np.sin(np.pi*u)**.3
    elif kind == 'wipe':
        x = noise(240, 1900)*.34*np.sin(np.pi*u)**2
    elif kind == 'check':
        x = .08*(np.sin(2*np.pi*880*t)+.56*np.sin(2*np.pi*1320*t))*np.exp(-5*u)
    else:
        x = (.18*np.sin(2*np.pi*(74*t-19*t*t))+.2*noise(120,900))*np.exp(-8*u)
    if kind == "pen" and at in (7.35, 16.25):
        x *= 10 ** (-6 / 20)
        # Preserve the random sequence for the other effects.
        if at == 16.25:
            x *= np.clip((19.195 - at - t) / .015, 0, 1)
    if kind == "pen":
        clock = t + at
        for start, end in speech:
            ramp = np.clip(np.minimum(1 + (clock-start)/.06, 1 + (end-clock)/.16), 0, 1)
            x *= 10 ** (-3 * ramp**2 * (3 - 2*ramp) / 20)
    if kind == 'pen' and at in (1.25,14.42):
        end = 2.16 if at == 1.25 else 15.10
        x *= np.clip((end-at-t)/.015,0,1)
    if kind == 'wipe':
        # Reuse the seeded noise. Normal glides get a quiet low air sound only.
        if at == 10.88:
            at, duration = 10.82, .86
        else:
            at, duration = {2.63:(2.17,1.),6.83:(6.31,1.10),15.73:(15.10,1.23)}[at]
            x = .17*sosfilt(butter(2, 850, fs=rate, output='sos'),x)
        i = round(at*rate)
        t = np.arange(round(duration*rate))/rate
        x = np.interp(t/duration,u,x)
    track[i:i+len(t)] += x*np.minimum(1,t*400)*np.minimum(1,(duration-t)*150)

for a,b in [(.06,.48),(.69,1.12),(1.25,2.27),(3.15,6.56),(7.35,10.79),
            (11.4,13.26),(13.65,14.29),(14.42,15.27),(16.25,19.54)]:
    cue(a,b-a,'pen')
for a in [2.63,6.83,10.88,15.73]:
    cue(a,.52,'wipe')
for a in [.44,10.05]:
    cue(a,.58,'hit')
for a in [14.125,14.65,15.175,15.7]:
    cue(a,.16,'step')
cue(18.6,1.35,'check')
write('effects.wav',rate,np.int16(np.clip(track,-1,1)*32767))
