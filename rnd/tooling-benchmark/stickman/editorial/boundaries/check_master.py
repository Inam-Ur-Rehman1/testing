"""Check the audio and delivery copy before handing the composition to Dot 4."""
import hashlib
import json
from pathlib import Path
import subprocess

lock = json.loads(Path('locked.json').read_text())
audio, = Path('.').glob('cg-*.flac')
meta = json.loads(audio.with_suffix('.json').read_text())
assert meta['filename'] == audio.with_suffix('.mp4').name
copy = audio.with_suffix('.txt').read_text().strip()
sections = ['title', 'caption', 'description', 'hashtags', 'pinned_comment']
meta['hashtags'] = ' '.join('#' + tag for tag in meta['tags'])
assert copy == '\n\n'.join(key.upper().replace('_',' ') + '\n' + meta[key] for key in sections)
assert '#shorts' not in copy.lower()
info = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',audio]))
stream, = info['streams']
assert stream['codec_name'] == 'flac' and stream['channels'] == 2
assert int(stream['sample_rate']) == 48000 and float(stream['duration']) == lock['seconds']
log = subprocess.run(['ffmpeg','-nostdin','-xerror','-i',audio,'-af',
    'silencedetect=n=-50dB:d=1.5,loudnorm=I=-14:TP=-2:LRA=10:print_format=json',
    '-f','null','-'],capture_output=True,text=True,check=True).stderr
assert 'silence_start' not in log
data = json.loads(log[log.rindex('{'):log.rindex('}')+1])
assert abs(float(data['input_i'])+14) <= .1 and float(data['input_tp']) <= -2
print(audio, stream['duration'], data['input_i'], data['input_tp'], hashlib.sha256(audio.read_bytes()).hexdigest())
