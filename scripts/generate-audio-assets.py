"""Synthesizes all royalty-free sound assets (deterministic, safe to run on every cloud build).
  public/sfx/soft-pop.mp3       warm muted tactile pop (140 Hz sine drop, 80 ms) — captions / bullets
  public/sfx/air-whoosh.mp3     smooth low-passed noise sweep (250 ms) — scene transitions
  public/sfx/deep-hit.mp3       cinematic 55 Hz sub pulse + soft chime (1.2 s) — final payoff line
  public/sfx/chime.mp3          soft bass-drop + glass chime — key realization line (if not the last scene)
  public/sfx/whoosh.mp3         same whoosh under the short name used by the artwork pipeline
  public/sfx/sub-drop.mp3       deep sub-bass drop (no chime) — final psychological reveal (artwork template)
  public/audio/default-ambient.mp3  dark slow pad, Dm9 -> Bbmaj7 — used when a video has no "audio"
  public/audio/cinematic-rise.mp3   rising tense pulse for the viral archetypes, 30 s: the build peaks at 20.0 s (lined up
                                     with the Day 100 payoff in Remotion), then the bed carries on at a steady level — no
                                     hard cut — and Remotion fades it out over the last 0.5 s of the video
  public/sfx/day100-drop.mp3     heavy cinematic bass drop + impact for the payoff line
  public/sfx/tap.mp3, scribble.mp3, tick.mp3   small work sounds (hammer/brick tap, marker scribble, clock tick)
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
def bp_(x, lo, hi): b, a = signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], "band"); return signal.lfilter(b, a, x)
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

def cinematic_rise(dur=30.0, peak=20.0, sustain=0.7, settle=0.35):
    """Rising tense pulse for the viral archetypes. The build peaks at `peak` s — Remotion lines that moment up with the
    payoff frame — and then the same bed carries on, settling smoothly (`settle` s) to a steady `sustain` level: no hard
    cut, so it runs under the payoff and the COACHFLOW sting, and Remotion fades it out over the last 0.5 s of the video.
    `dur` covers any video up to 25 s (user, 2026-12-02). The shared random draws happen in the same order as the old
    hard-cut version, so every other asset this script writes stays byte-identical."""
    t = t_(dur); x = np.zeros_like(t); n = len(t); n_peak = int(peak * SR)
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    bpm = 108; beat = 60 / bpm; u = np.minimum(t / peak, 1.0)                          # 0..1 build, then holds at the peak
    # sub drone + slowly rising low strings
    x += np.sin(2 * np.pi * hz(26) * t) * (0.25 + 0.35 * u)
    for m, a in [(50, .5), (53, .35), (57, .3)]:
        f = hz(m) * 2 ** (np.minimum(np.floor(u * 4), 3) / 12)                         # a semitone up every quarter, then holds
        for det in (-0.12, 0.0, 0.1):
            x += signal.sawtooth(2 * np.pi * f * (1 + det / 100) * t) * a * 0.05 * (0.3 + 0.7 * u)
    # staccato pulse on eighths, filter opening as it builds (fully open from the peak on)
    pulse = np.zeros(n); step = beat / 2; k = 0
    while k * step < dur:
        s0 = int(k * step * SR); L = int(0.11 * SR); seg = np.arange(min(L, n - s0)) / SR
        m = 38 if (k % 8) not in (3, 7) else 41
        pulse[s0:s0 + len(seg)] += signal.sawtooth(2 * np.pi * hz(m) * seg) * np.exp(-seg * 26) * (0.35 + 0.65 * min(k * step / peak, 1))
        k += 1
    blocks = []
    for i in range(0, n, 2205):
        fc = 300 + 3200 * min(i / n_peak, 1) ** 1.6
        blocks.append(lp(pulse[max(0, i - 2000): i + 2205], fc)[-len(pulse[i:i + 2205]):])
    x += np.concatenate(blocks) * 0.5
    # ticking clock that gets denser into the peak: quarters → eighths → sixteenths
    for i in range(int(peak / (beat / 4))):
        tt = i * beat / 4; dens = 4 if tt < peak * 0.4 else 2 if tt < peak * 0.75 else 1
        if i % dens: continue
        s0 = int(tt * SR); L = int(0.03 * SR); seg = np.arange(L) / SR
        x[s0:s0 + L] += hp(rng.standard_normal(L), 3500) * np.exp(-seg * 300) * (0.12 + 0.2 * tt / peak)
    # noise riser into the peak, then it falls away over 0.8 s instead of stopping dead
    r0, r1 = int((peak - 3.0) * SR), min(n, n_peak + int(0.8 * SR))
    x[r0:n_peak] += hp(rng.standard_normal(n_peak - r0), 1500) * np.linspace(0, 1, n_peak - r0) ** 2.2 * 0.22
    tail = np.random.default_rng(20261202).standard_normal(r1 - n_peak)                # own seed: shared draws unchanged
    x[n_peak:r1] += hp(tail, 1500) * np.linspace(1, 0, r1 - n_peak) ** 2 * 0.22
    x = reverb(x, 1.8, 0.2, 5000)
    # after the peak the bed eases down to a steady level that carries the payoff line and the COACHFLOW sting
    g = np.ones(n); ns = int(settle * SR)
    g[n_peak:n_peak + ns] = sustain + (1 - sustain) * 0.5 * (1 + np.cos(np.linspace(0, np.pi, ns)))
    g[n_peak + ns:] = sustain
    return norm(fade(x * g, 0, 0.5))                                                    # 0.5 s safety fade at the file's end

def day100_drop():
    t = t_(3.2)
    sub = np.sin(2 * np.pi * np.cumsum(28 + 90 * np.exp(-t * 7)) / SR) * np.exp(-t * 1.3)
    impact = lp(rng.standard_normal(len(t)), 1400) * np.exp(-t * 14) * 0.6
    boom = np.tanh(2.5 * sub) * 0.9 + impact
    return norm(fade(reverb(boom, 2.2, 0.25, 2500), 0.001, 0.5))

def tap():
    t = t_(0.12); x = np.sin(2 * np.pi * np.cumsum(220 + 400 * np.exp(-t * 80)) / SR) * np.exp(-t * 60)
    x += bp_(rng.standard_normal(len(t)), 1800, 5000) * np.exp(-t * 120) * 0.5
    return norm(fade(np.concatenate([x, np.zeros(int(0.05 * SR))]), 0.0005, 0.01), 0.8)

def scribble():
    t = t_(0.45); n = bp_(rng.standard_normal(len(t)), 2500, 7000)
    am = 0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t)); x = n * am * np.sin(np.pi * t / 0.45) ** 0.7
    return norm(fade(x, 0.005, 0.03), 0.5)

def tick():
    t = t_(0.06); x = hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 260) + np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 200) * 0.4
    return norm(fade(np.concatenate([x, np.zeros(int(0.04 * SR))]), 0.0005, 0.005), 0.7)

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
    save(cinematic_rise(), "public/audio/cinematic-rise.mp3", 10)
    save(day100_drop(), "public/sfx/day100-drop.mp3", 0)
    save(tap(), "public/sfx/tap.mp3", 0)
    save(scribble(), "public/sfx/scribble.mp3", 4)
    save(tick(), "public/sfx/tick.mp3", 0)
