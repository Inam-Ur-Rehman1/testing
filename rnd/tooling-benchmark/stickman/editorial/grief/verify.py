"""Run in the study directory after speech.py with a local faster-whisper small.en model."""
from pathlib import Path
import hashlib, json, os, runpy, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

lock = json.loads(Path('locked.json').read_text())
sync = json.loads(Path('sync.json').read_text())
gate = runpy.run_path(str(Path(__file__).resolve().parents[5] / 'scripts/dialogue-gates.py'))
norm = gate['norm']
voice = np.load(Path(sys.argv[1]) / 'speech.npy')
model = WhisperModel(sys.argv[2], device='cpu', compute_type='int8', cpu_threads=3)
assert len(voice)==lock['seconds']*24000
assert len(lock['scenes'])==len(sync['starts'])
cursor = 0
rows = []
words = 0
for i, scene in enumerate(lock['scenes']):
    at = scene['start']
    assert abs(at-cursor)<1e-6
    cursor = at + scene['duration_sec']
    cues = sync['starts'][i]
    assert len(cues)==len(scene['caption_text'].split()) and cues==sorted(set(cues))
    assert at*60-0.001<=cues[0]<=cues[-1]<cursor*60
    clip = voice[round(at*24000):round(cursor*24000)].astype('<f4')
    raw = subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar','24000','-ac','1','-i','-','-ar','16000','-f','f32le','-'],input=clip.tobytes())
    segs,_ = model.transcribe(np.frombuffer(raw,np.float32), beam_size=5, language='en',condition_on_previous_text=False)
    asr = ' '.join(s.text.strip() for s in segs)
    a,b,c = map(norm,[scene['tts_text'],asr,scene['caption_text']])
    words += len(a)
    assert not set(gate['BANNED']).intersection(a+c)
    ok = a==b and gate['spoken'](a)==gate['spoken'](c)
    print(scene['scene_id'],ok,asr,flush=True)
    rows.append(dict(scene_id=scene['scene_id'],transcript=asr,passed=ok))
assert cursor==lock['seconds'] and 105<=60*words/cursor<=175
assert 1<=len(lock['sips'])<=5
for s in lock['sips']:
    assert any(x['speaker']!=lock['cup'] and x['start']<=s and s+2.4<=x['start']+x['duration_sec'] for x in lock['scenes'])
report = dict(model='faster-whisper small.en int8',words=words,lock_sha256=hashlib.sha256(Path('locked.json').read_bytes()).hexdigest(),results=rows)
Path('transcript.json').write_text(json.dumps(report,indent=2)+'\n')
assert all(r['passed'] for r in rows)
