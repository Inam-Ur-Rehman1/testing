from pathlib import Path
import sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io.wavfile import write

out = Path(sys.argv[1])
rate = 24000
from spacing import space
voice = space(np.load(out/'speech.npy'))
# Remove a stray voiced hiss before the first word at 11 s without moving its cue.
start = 11 * rate
voice[start:start+3840] = 0
voice[start+3840:start+4800] *= np.linspace(0, 1, 960)
# Keep the t release in "that" but trim the spurious trailing s.
end = 12 * rate
voice[end+240:end+840] *= np.linspace(1, 0, 600)
voice[end+840:end+4800] = 0
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from official_music import mix
rng = np.random.default_rng(53)
for start in (50,98):
    size = int(.38*rate)
    air = sosfilt(butter(3,[330,1850],fs=rate,btype='band',output='sos'),rng.normal(size=size))
    voice[start*rate:start*rate+size] += air*.042*np.sin(np.linspace(0,np.pi,size))**2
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
