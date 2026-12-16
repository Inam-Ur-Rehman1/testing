"""Synthesize the three original foley clips used by this scene."""
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

RATE = 48000
TARGET = Path(__file__).resolve().parents[2] / "public" / "sfx"


def voice(kind, t, noise, previous):
    if kind == "chop":
        return (
            math.sin(2 * math.pi * 137 * t) * math.exp(-40 * t) * 0.66
            + (noise - previous * 0.25) * math.exp(-55 * t) * 0.43
        )
    if kind == "stone":
        attack = min(1.0, t * 280)
        envelope = attack * math.exp(-8 * t)
        return envelope * ((noise - previous) * 0.30 + math.sin(2 * math.pi * 1300 * t) * 0.09)
    tail_t = max(0.0, t - 0.046)
    return (
        noise * math.exp(-36 * t) * 0.67
        + math.sin(2 * math.pi * 101 * t) * math.exp(-25 * t) * 0.42
        + (noise - previous) * math.exp(-45 * tail_t) * min(1.0, tail_t * 1700) * 0.37
    )


def main():
    for kind, seconds in {"chop": 0.24, "stone": 0.36, "split": 0.32}.items():
        generator = random.Random(491)
        samples = bytearray()
        previous = 0.0
        for index in range(round(seconds * RATE)):
            t = index / RATE
            noise = generator.uniform(-1, 1)
            sample = voice(kind, t, noise, previous) * min(1.0, (seconds - t) * 125)
            samples.extend(struct.pack("<h", round(max(-0.98, min(0.98, sample)) * 32767)))
            previous = noise
        temporary = TARGET / f"axe-sharpen-{kind}.wav"
        with wave.open(str(temporary), "wb") as audio:
            audio.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            audio.writeframes(samples)
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(temporary), "-codec:a", "libmp3lame",
             "-b:a", "128k", str(temporary.with_suffix(".mp3"))],
            check=True,
        )
        temporary.unlink()


if __name__ == "__main__":
    main()
