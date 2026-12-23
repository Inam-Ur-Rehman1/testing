"""Mix CoachFlow Official under dry dialogue and contact SFX without changing timing."""
import hashlib
from pathlib import Path
import subprocess

import numpy as np
from scipy.ndimage import maximum_filter1d, gaussian_filter1d
from scipy.signal import resample_poly


def mix(voice, path):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != '436b3bed4173cb373cba2fe07624cbda9b2b1a64c8a0cd35a6b3a543567bb730':
        raise ValueError('Expected the approved CoachFlow Official.mp3')
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2',
                                   '-ar', '48000', '-f', 'f32le', '-'])
    speech = resample_poly(voice, 2, 1)
    music = np.frombuffer(raw, '<f4').reshape(-1, 2)[:len(speech)].astype(float)
    if len(music) != len(speech):
        n = 2 * 48000
        ramp = np.linspace(0, 1, n)[:, None]
        music = np.vstack((music[:-n], music[-n:] * (1-ramp) + music[:n] * ramp, music[n:]))[:len(speech)]
    # Measure active dialogue at 10 ms intervals. Anticipate consonants and
    # hold through short breaths before lifting the bed by up to 4 dB.
    energy = np.mean(speech.reshape(-1, 480)**2, axis=1)
    active = energy > .014**2
    envelope = gaussian_filter1d(maximum_filter1d(active.astype(float), 37), 8)
    level = np.sqrt(energy[active].mean() / np.mean(music**2))
    gain = level * 10**((-16 - 4*envelope)/20)
    time = np.arange(len(speech)) / 48000
    fade = np.minimum(1, np.minimum(time/.45, (len(speech)/48000-time)/1.2))
    music *= (fade * np.interp(time*100, np.arange(len(gain)), gain))[:, None]
    return np.tanh(speech[:, None] + music)

if __name__ == '__main__':
    import sys
    stereo = mix(np.load(sys.argv[1]), sys.argv[2])
    assert stereo.shape == (120*48000,2)
    sys.stdout.buffer.write(stereo.astype('<f4').tobytes())
