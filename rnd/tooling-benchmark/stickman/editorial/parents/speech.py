"""Build the 24 kHz dialogue and frame cues from Kokoro's actual phoneme durations."""
import json
import hashlib
import sys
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
lock = json.loads(Path('locked.json').read_text())
lines = [(x['start'], x['start'] + x['duration_sec'], x['speaker'], x['tts_text']) for x in lock['scenes']]
phones = json.loads(Path('phones.json').read_text())
voice = np.zeros(rate * 146)
starts = []
for i, ((start, end, speaker, text), words) in enumerate(zip(lines, phones, strict=True)):
    assert len(text.split()) == len(words)
    name = 'am_onyx' if speaker == 'A' else 'am_liam'
    tokens = [vocab[c] for c in ' '.join(words)]
    bank = assets / 'node_modules/kokoro-js/voices' / (name + '.bin')
    style = np.fromfile(bank, dtype=np.float32).reshape(-1,256)[len(tokens)]
    lead = .42 if start in [46,112] else .055
    budget = (end-start-lead-.045)*rate
    speed = .82 if start in [6,46,112,97] else .90
    for _ in range(4):
        audio, dur = session.run(None, dict(input_ids=np.array([[0,*tokens,0]],dtype=np.int64),
            style=style[None], speed=np.array([speed],dtype=np.float32)))
        audio = audio.flatten()
        active = np.flatnonzero(abs(audio)>.008)
        lo, hi = max(0,active[0]-700), min(len(audio),active[-1]+900)
        if hi-lo <= budget: break
        speed *= (hi-lo)/budget*1.02
    assert hi-lo <= budget, i
    offset = round((start+lead)*rate)
    sample = audio[lo:hi].copy()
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
        cues.append(round(float((offset+max(0,onset-lo))/400)))
        pos += len(word)+1
    starts.append(cues)
    print(i,round(speed,2),round(len(sample)/rate,2),cues,flush=True)
# Keep room for the listener between sentences instead of after the turn.
pauses = {
    6: [(12,22),(14,20)],
    12: [(5,33),(12,47),(16,21)],
    22: [(3,28),(7,44),(9,27),(12,36),(21,52)],
    24: [(1,28),(6,46),(13,67)],
    26: [(11,48)],
    27: [(8,54)],
    31: [(9,33),(19,30)]
}
for turn, gaps in pauses.items():
    end_frame = round(lines[turn][1]*60)
    slack = end_frame - np.flatnonzero(voice[:end_frame*400])[-1]//400 - 18
    scale = min(1, slack / sum(n for _, n in gaps))
    for word, pause in reversed(gaps):
        extra = int(pause*scale)
        if extra <= 0:
            continue
        onset = starts[turn][word]
        candidates = range(max(starts[turn][word-1]+5, onset-15), onset-1)
        cut = min(candidates, key=lambda f: np.mean(voice[f*400-240:f*400+240]**2))*400
        end = end_frame*400
        voice[cut+extra*400:end] = voice[cut:end-extra*400].copy()
        voice[cut:cut+extra*400] = 0
        voice[cut-120:cut] *= np.linspace(1,0,120)
        voice[cut+extra*400:cut+extra*400+120] *= np.linspace(0,1,120)
        for j in range(word, len(starts[turn])):
            starts[turn][j] += extra

env = np.sqrt(np.mean(voice.reshape(-1,400)**2, axis=1))
levels = np.clip(np.convolve(env,[.2,.6,.2],mode='same')*8,0,1)
Path('sync.json').write_text(json.dumps(dict(starts=starts, mouth=np.rint(levels*15).astype(int).tolist())))
np.save(assets/'speech.npy',voice)
