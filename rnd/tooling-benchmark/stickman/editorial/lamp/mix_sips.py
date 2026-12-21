"""Add the two listener cues to an existing stereo dialogue/score master."""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np

here = Path(__file__).resolve().parent
windows = json.loads((here / 'sips.json').read_text())
effect = here.parents[4] / 'public/sfx/sip.mp3'


def decode(path, channels):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                   '-ac', str(channels), '-ar', '48000', '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype='<f4').reshape(-1, channels).copy()


def measure(path):
    log = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af',
                          'loudnorm=I=-14:TP=-2:print_format=json', '-f', 'null', '-'],
                         check=True, capture_output=True, text=True).stderr
    report = json.loads(log[log.rindex('{'):log.rindex('}')+1])
    return float(report['input_i']), float(report['input_tp'])


def mix(story, source, output):
    bed = decode(source, 2)
    sip = decode(effect, 1)
    # Centre the loudest part of the recording inside the tilted hold.
    length = 24 * 800
    start = int(np.clip(abs(sip).argmax() - length // 2, 0, max(0, len(sip)-length)))
    sip = sip[start:start+length]
    fade = np.linspace(0, 1, 1200)[:, None]
    sip[:1200] *= fade
    sip[-1200:] *= fade[::-1]
    sip *= .014 / np.sqrt(np.mean(sip**2))
    for time in windows[story]:
        pos = (round(time * 60) + 48) * 800
        bed[pos:pos+len(sip)] += sip
    gain = 0.
    for _ in range(3):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', '48000',
                        '-ac', '2', '-i', '-', '-af', f'volume={gain}dB', '-c:a', 'flac',
                        '-sample_fmt', 's16', output], input=bed.tobytes(), check=True)
        level, peak = measure(output)
        print(story, level, peak, flush=True)
        if abs(level+14) < .04 and peak <= -2:
            return
        gain += -14-level
    raise ValueError('Rebalance the dialogue master before delivery')


if __name__ == '__main__':
    mix(*sys.argv[1:])
