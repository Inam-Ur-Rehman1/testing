"""Apply after clean.py. Preserve the vowel attacks, score and every timeline offset."""
import sys
import json
from pathlib import Path
import numpy as np

path = Path(sys.argv[1]) / 'speech.npy'
audio = np.load(path)
scenes = json.loads(Path('locked.json').read_text())['scenes']
for number, delay_ms, word in [(4, 202, 'And'), (22, 198, 'I')]:
    row = scenes[number - 1]
    assert row['speaker'] == 'B' and row['tts_text'].split()[0] == word
    start = round(row['start'] * 24000)
    attack = start + delay_ms * 24
    audio[start:attack] = 0
    audio[attack:attack+432] *= np.sin(np.linspace(0, np.pi/2, 432))**2
np.save(path, audio)
