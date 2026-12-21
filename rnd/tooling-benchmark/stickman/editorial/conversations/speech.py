"""Build the 24 kHz dialogue and frame cues from Kokoro's actual phoneme durations."""
import json
import hashlib
import sys
import subprocess
from pathlib import Path
import numpy as np
import onnx
import onnxruntime as ort

assets = Path(sys.argv[1])
rate = 24000
model = assets / 'k.onnx'
assert hashlib.sha256(model.read_bytes()).hexdigest() == 'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478'
net = onnx.load(model)
net.graph.output.append(next(t for t in net.graph.value_info if t.name == '/encoder/Clip_output_0'))
options = ort.SessionOptions()
options.intra_op_num_threads = 3
session = ort.InferenceSession(net.SerializeToString(), options, providers=['CPUExecutionProvider'])
vocab = json.loads((assets / 'vocab.json').read_text())['vocab']
lines = json.loads(Path('script.json').read_text())
phones = json.loads(Path('phones.json').read_text())
voice = np.zeros(round(rate * lines[-1][1]))
starts = []
for i, ((start, end, speaker, text), words) in enumerate(zip(lines, phones, strict=True)):
    assert len(text.split()) == len(words)
    name = 'am_michael' if speaker == 'A' else 'am_echo'
    tokens = [vocab[c] for c in ' '.join(words)]
    bank = assets / 'node_modules/kokoro-js/voices' / (name + '.bin')
    style = np.fromfile(bank, dtype=np.float32).reshape(-1,256)[len(tokens)]
    lead = .055
    budget = (end-start-lead-.045)*rate
    speed = .88 if len(words) < 9 else .94
    for _ in range(2):
        audio, dur = session.run(None, dict(input_ids=np.array([[0,*tokens,0]],dtype=np.int64),
            style=style[None], speed=np.array([speed],dtype=np.float32)))
        audio = audio.flatten()
        active = np.flatnonzero(abs(audio)>.008)
        lo, hi = max(0,active[0]-700), min(len(audio),active[-1]+900)
        if hi-lo <= budget: break
        speed *= (hi-lo)/budget*1.08

    offset = round((start+lead)*rate)
    sample = audio[lo:hi].copy()
    stretch = 1.
    if len(sample) > budget:
        # Leave a short margin for atempo's overlap-add windows.
        stretch = len(sample)/(budget-1600)
        result = subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','24000','-i','-',
            '-af',f'atempo={stretch}','-f','f32le','-'],input=sample.tobytes(),capture_output=True,check=True)
        sample = np.frombuffer(result.stdout,dtype=np.float32).copy()
    assert len(sample) <= budget, i
    fade = np.linspace(0,1,240)
    sample[:240] *= fade
    sample[-240:] *= fade[::-1]
    sample *= (.112 if speaker=='A' else .097)/np.sqrt(np.mean(sample**2))
    voice[offset:offset+len(sample)] = sample
    dur = dur.flatten()
    assert len(dur)==len(tokens)+2
    pos = 1
    cues = []
    for word in words:
        onset = dur[:pos].sum()/dur.sum()*len(audio)
        cues.append(round(float((offset+max(0,onset-lo)/stretch)/400)))
        pos += len(word)+1
    starts.append(cues)
    print(i,round(speed,2),round(len(sample)/rate,2),cues,flush=True)
env = np.sqrt(np.mean(voice.reshape(-1,400)**2, axis=1))
levels = np.clip(np.convolve(env,[.2,.6,.2],mode='same')*8,0,1)
Path('sync.json').write_text(json.dumps(dict(starts=starts, mouth=np.rint(levels*15).astype(int).tolist())))
np.save(Path(sys.argv[2]) / (Path.cwd().name + '.npy'),voice)
