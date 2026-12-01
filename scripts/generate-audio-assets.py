"""Synthesizes all royalty-free sound assets (deterministic, safe to run on every cloud build).
  public/sfx/soft-pop.mp3       warm muted tactile pop (140 Hz sine drop, 80 ms) — captions / bullets
  public/sfx/air-whoosh.mp3     smooth low-passed noise sweep (250 ms) — scene transitions
  public/sfx/deep-hit.mp3       cinematic 55 Hz sub pulse + soft chime (1.2 s) — final payoff line
  public/sfx/chime.mp3          soft bass-drop + glass chime — key realization line (if not the last scene)
  public/sfx/whoosh.mp3         same whoosh under the short name used by the artwork pipeline
  public/sfx/sub-drop.mp3       deep sub-bass drop (no chime) — final psychological reveal (artwork template)
  public/audio/default-ambient.mp3  dark slow pad, Dm9 -> Bbmaj7 — used when a video has no "audio"
Run: python scripts/generate-audio-assets.py   (numpy, scipy, ffmpeg or `npx remotion ffmpeg`)
"""
import os, shutil, subprocess
import numpy as np
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
rng = np.random.default_rng(42)  # deterministic output

def t_(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), "low"); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), "high"); return signal.lfilter(b, a, x)
def reverb(x, sec=2.5, mix=0.3, bright=6000):
    ir = rng.standard_normal(int(sec * SR)) * np.exp(-np.arange(int(sec * SR)) / SR * (6.9 / sec))
    ir = lp(ir, bright); w = signal.fftconvolve(x, ir)[: len(x)]
    w /= np.abs(w).max() + 1e-9; return x * (1 - mix) + w * mix * (np.abs(x).max() + 1e-9)
def fade(x, a=0.002, r=0.02):
    x = x.copy(); na, nr = int(a * SR), int(r * SR)
    if na: x[:na] *= np.linspace(0, 1, na)
    if nr: x[-nr:] *= np.linspace(1, 0, nr)
    return x
def norm(x, peak=0.89): return x / (np.abs(x).max() + 1e-9) * peak

def ffmpeg_cmd():
    if shutil.which("ffmpeg"): return ["ffmpeg"]
    return ["npx", "remotion", "ffmpeg"]
def save(x, rel, stereo_ms=8):
    path = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(path), exist_ok=True)
    st = np.stack([x, np.roll(x, int(stereo_ms / 1000 * SR))], 1) if stereo_ms else np.stack([x, x], 1)
    raw = (np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(ffmpeg_cmd() + ["-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
                                   "-c:a", "libmp3lame", "-b:a", "192k", path], input=raw, check=True, cwd=ROOT)
    print("wrote", rel)

def soft_pop():
    t = t_(0.08); f = 140 + 220 * np.exp(-t * 60)  # quick pitch drop to 140 Hz
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 45)
    click = lp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 400) * 0.25
    x = lp(x + click, 3000)
    return norm(fade(np.concatenate([x, np.zeros(int(0.05 * SR))]), 0.001, 0.01), 0.8)

def air_whoosh():
    d = 0.25; n = rng.standard_normal(int(d * SR)); out = np.zeros_like(n); blk = 256
    for i in range(0, len(n), blk):  # rising then falling low-pass cutoff
        u = i / len(n); fc = 300 + 2600 * np.sin(np.pi * u) ** 1.5
        seg = n[max(0, i - 2048): i + blk]; out[i: i + blk] = lp(seg, fc)[-len(n[i: i + blk]):]
    env = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 2
    x = hp(out * env, 120)
    return norm(fade(np.concatenate([x, np.zeros(int(0.1 * SR))]), 0.005, 0.03), 0.75)

def deep_hit():
    t = t_(1.2)
    sub = np.sin(2 * np.pi * np.cumsum(55 + 40 * np.exp(-t * 9)) / SR) * np.exp(-t * 2.6)
    harm = np.sin(2 * np.pi * 110 * t) * np.exp(-t * 4) * 0.25
    chime = sum(np.sin(2 * np.pi * 659.25 * r * t) * a * np.exp(-t * k) for r, a, k in [(1, 1, 2.2), (2.76, 0.35, 3.5), (4.1, 0.15, 5)])
    chime *= np.minimum(1, t / 0.006) * 0.22
    return norm(fade(reverb(sub + harm + chime, 1.6, 0.22), 0.002, 0.25))

def key_chime():
    t = t_(2.6)
    bass = np.sin(2 * np.pi * np.cumsum(45 + 45 * np.exp(-t * 6)) / SR) * np.exp(-t * 2.2) * 0.9
    bell = sum(np.sin(2 * np.pi * 880 * r * t) * a * np.exp(-t * k) for r, a, k in [(1, 1, 1.4), (2.76, 0.45, 2.2), (5.4, 0.2, 3.5), (1.5, 0.3, 1.8)])
    bell *= np.minimum(1, t / 0.004) * 0.35
    return norm(fade(reverb(bass + bell, 2.5, 0.3), 0.002, 0.4), 0.85)

def sub_drop():
    t = t_(1.8)
    sub = np.sin(2 * np.pi * np.cumsum(32 + 70 * np.exp(-t * 5)) / SR) * np.exp(-t * 1.9)
    body = np.tanh(2.2 * sub) * 0.8 + lp(rng.standard_normal(len(t)), 180) * np.exp(-t * 8) * 0.3
    return norm(fade(reverb(body, 1.2, 0.15, 900), 0.003, 0.3))

def default_ambient(dur=24.0):
    t = t_(dur)
    def hz(m): return 440 * 2 ** ((m - 69) / 12)
    chords = [[38, 45, 53, 57, 60, 64], [34, 41, 50, 53, 57, 62]]  # Dm9, Bbmaj7 (MIDI)
    seg = dur / 4; x = np.zeros_like(t)
    for k in range(4):
        notes = chords[k % 2]; s0 = int(k * seg * SR); s1 = min(len(t), int((k + 1) * seg * SR + 2.0 * SR))
        tt = t[: s1 - s0]; env = np.minimum(1, tt / 2.0) * np.minimum(1, np.maximum(0, (s1 - s0) / SR - tt) / 2.0)
        part = np.zeros_like(tt)
        for i, m in enumerate(notes):
            for det in (-0.1, 0.0, 0.09):
                part += np.sin(2 * np.pi * hz(m) * (1 + det / 100) * tt + i * 1.3) * (0.5 if m < 48 else 0.22)
        x[s0:s1] += part * env
    x = lp(x, 1400) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.04 * t))
    x += lp(rng.standard_normal(len(t)), 700) * 0.03
    x = reverb(x, 4.0, 0.45, 4000)
    return norm(fade(x, 1.5, 2.0), 0.8)

if __name__ == "__main__":
    save(soft_pop(), "public/sfx/soft-pop.mp3", 0)
    w = air_whoosh(); save(w, "public/sfx/air-whoosh.mp3", 6); save(w, "public/sfx/whoosh.mp3", 6)
    save(sub_drop(), "public/sfx/sub-drop.mp3", 0)
    save(deep_hit(), "public/sfx/deep-hit.mp3", 9)
    save(key_chime(), "public/sfx/chime.mp3", 9)
    save(default_ambient(), "public/audio/default-ambient.mp3", 11)
