import json
import sys
from pathlib import Path
import numpy as np

path = Path(sys.argv[1]) / 'speech.npy'
audio = np.load(path)
for row in json.loads(Path('locked.json').read_text())['scenes']:
    if row['speaker'] == 'B':
        start = round(row['start'] * 24000)
        # Liam emits a spurious sibilant before the first phone.
        cut = start + round(.178 * 24000)
        audio[start:cut] = 0
        audio[cut:cut+600] *= np.linspace(0, 1, 600)
np.save(path, audio)
