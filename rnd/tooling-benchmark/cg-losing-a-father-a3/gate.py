"""Preflight the exact AAC and compare ASR with both tracks of the locked script.
Run python3 gate.py WHISPER_MODEL_DIR. Use a local faster-whisper model."""
import difflib,hashlib,json,re,subprocess as sp,sys
from pathlib import Path
from locked import script
import numpy as np
from faster_whisper import WhisperModel
def words(s):
    s=s.lower().replace('’',"'")
    for a,b in [('12','twelve'),('20','twenty'),('24','twenty four'),('over cooks','overcooks')]:
        s=re.sub(r'\b'+a+r'\b',b,s)
    return re.findall("[a-z]+(?:'[a-z]+)?",s)
def digest(f):
    return hashlib.sha256(Path(f).read_bytes()).hexdigest()
speech=script('tts_text')
captions=script('caption_text')
duration=speech[-1]['end']
assert all(words(a['words'])==words(b['words']) for a,b in zip(speech,captions))
track='master.m4a'
probe=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',track]))['streams'][0]
assert float(probe['start_time'])==0 and float(probe['duration'])==duration and probe['channels']==2
log=sp.run(['ffmpeg','-nostats','-i',track,'-af','silencedetect=noise=-60dB:d=1.5,loudnorm=print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
levels=json.loads(log[log.rindex('{'):log.rindex('}')+1])
assert round(float(levels['input_i']),1)==-14 and float(levels['input_tp'])<=-2 and 'silence_start' not in log
x=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',track,'-ar','16000','-ac','1','-f','f32le','-']),dtype='f').copy()
model=WhisperModel(sys.argv[1],device='cpu',compute_type='int8',cpu_threads=1)
def hear(samples):
    return ' '.join(s.text.strip() for s in model.transcribe(samples,language='en',beam_size=int(sys.argv[2]) if len(sys.argv)>2 else 3,temperature=0,condition_on_previous_text=False)[0])
text=hear(x)
a=[w for s in speech for w in words(s['words'])]
b=words(text)
bad=[]
for op,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
    if op!='equal':bad.append([i,j,a[i:j],b[k:l]])
print(text,bad,flush=True)
report=dict(script_sha256=digest('script.json'),audio_sha256=digest(track),seconds=duration,words=len(a),wpm=round(len(a)*60/duration,2),lufs=levels['input_i'],peak=levels['input_tp'],silence_over_1_5s=False,caption_match=True,transcript=text,differences=bad,isolated=[])
offset=0
for s in speech:
    tokens=words(s['words'])
    if any(offset<=i<offset+len(tokens) for i,j,*_ in bad):
        heard=hear(x[round(s['start']*16000):round(s['end']*16000)])
        report['isolated'].append([s['start'],s['words'],heard,words(heard)==tokens])
    offset+=len(tokens)
print(report['isolated'],flush=True)
Path('preflight.json').write_text(json.dumps(report,indent=2)+'\n')
assert not bad or (report['isolated'] and all(v[-1] for v in report['isolated']))
