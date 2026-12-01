"""Creates public/sfx/chime.mp3 — original soft bass-drop + glass chime for the key realization line."""
import numpy as np, subprocess
from scipy import signal
SR = 44100; D = 3.0; t = np.arange(int(SR * D)) / SR
rng = np.random.default_rng(4)
bass = np.sin(2 * np.pi * np.cumsum(45 + 45 * np.exp(-t * 6)) / SR) * np.exp(-t * 2.2) * 0.9
bell = sum(np.sin(2 * np.pi * 880 * r * t) * a * np.exp(-t * dcy) for r, a, dcy in [(1, 1, 1.4), (2.76, .45, 2.2), (5.4, .2, 3.5), (1.5, .3, 1.8)])
bell *= np.minimum(1, t / 0.004) * 0.35
x = bass + bell
ir = rng.standard_normal(int(2.5 * SR)) * np.exp(-np.arange(int(2.5 * SR)) / SR * 2.6)
b, a = signal.butter(2, 6000 / (SR / 2)); ir = signal.lfilter(b, a, ir)
wet = signal.fftconvolve(x, ir)[:len(x)]; wet /= np.abs(wet).max()
x = x / np.abs(x).max() * 0.7 + wet * 0.3
x[-int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR)); x = x / np.abs(x).max() * 0.85
st = np.stack([x, np.roll(x, int(0.009 * SR))], 1)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "192k", "public/sfx/chime.mp3"],
               input=(st * 32767).astype(np.int16).tobytes(), check=True)
print("wrote public/sfx/chime.mp3")
