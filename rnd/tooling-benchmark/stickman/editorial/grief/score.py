from pathlib import Path
import sys
import numpy as np
from scipy.io.wavfile import write

out = Path(sys.argv[1])
rate = 24000
from spacing import space
voice = space(np.load(out/'speech.npy'))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from official_music import mix
# The shared SIP animation contacts the lip at +0.98 and the desk at +2.12.
import json
import subprocess
lock = json.loads(Path('locked.json').read_text())
for effect, delta, peak in [('sip', .98, .036), ('mug-down', 2.12, .025)]:
    src = Path(__file__).resolve().parents[5] / 'public/sfx' / (effect + '.mp3')
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(src),'-ac','1','-ar',str(rate),'-f','f32le','-'])
    contact = np.frombuffer(raw, dtype='<f4')
    for cue in lock['sips']:
        pos = round((cue + delta) * rate)
        voice[pos:pos+len(contact)] += contact * (peak / np.max(np.abs(contact)))
write(out/'raw.wav',48000,mix(voice, sys.argv[2]).astype('float32'))
