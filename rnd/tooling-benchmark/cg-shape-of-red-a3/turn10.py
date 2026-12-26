"""Compare the original dry take and the exact isolated AAC window to the lock."""
import json, re, subprocess, sys, hashlib
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel
model=WhisperModel(sys.argv[1],device='cpu',compute_type='int8',cpu_threads=2)
expected=json.load(open('script.json'))[9]['tts_text']
results={}
for name in ('turn10.wav','master.m4a'):
    audio=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',name,'-ar','16000','-ac','1','-f','f32le','-']),dtype='f').copy()
    if name.endswith('m4a'):
        audio=audio[46*16000:round(49.539*16000)]
    row=results[name]={'sha256':hashlib.sha256(Path(name).read_bytes()).hexdigest()}
    for beam in (1,5):
        segments,_=model.transcribe(audio,language='en',beam_size=beam,temperature=0,condition_on_previous_text=False)
        heard=' '.join(s.text.strip() for s in segments)
        row[str(beam)]=heard
        assert re.findall('[a-z]+',heard.lower())==re.findall('[a-z]+',expected.lower()),heard
Path('turn10.json').write_text(json.dumps(results,indent=2)+'\n')
print(results)
