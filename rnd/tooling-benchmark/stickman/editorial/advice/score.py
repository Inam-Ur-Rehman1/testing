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
import subprocess
from official import master

out = Path(sys.argv[2])
lock = json.loads(Path('locked.json').read_text())
phones = json.loads(Path('phones.json').read_text())
voice = np.zeros(rate * lock['seconds'])
starts = []
for scene, words in zip(lock['scenes'], phones, strict=True):
    assert len(words) == len(scene['tts_text'].split())
    name = 'am_echo' if scene['speaker'] == 'A' else 'am_michael'
    tokens = [vocab[c] for c in ' '.join(words)]
    bank = assets / 'node_modules/kokoro-js/voices' / (name + '.bin')
    style = np.fromfile(bank, dtype=np.float32).reshape(-1,256)[len(tokens)]
    size = scene['speech_frames'] * 400
    speed = .94
    for _ in range(3):
        audio, dur = session.run(None, dict(input_ids=np.array([[0,*tokens,0]],dtype=np.int64),
            style=style[None], speed=np.array([speed],dtype=np.float32)))
        audio = audio.flatten()
        active = np.flatnonzero(abs(audio)>.006)
        lo, hi = max(0,active[0]-600), min(len(audio),active[-1]+850)
        if abs((hi-lo)/size-1) < .04:
            break
        speed = np.clip(speed*(hi-lo)/size,.76,1.11)
    sample = audio[lo:hi].copy()
    sample *= .095/np.sqrt(np.mean(sample**2))
    raw = subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar','24000','-ac','1','-i','-',
        '-af',f'rubberband=tempo={(hi-lo)/size},apad,atrim=end_sample={size}','-f','f32le','-'],input=sample.tobytes())
    x = np.frombuffer(raw,'f').copy()
    x[:200] *= np.linspace(0,1,200)
    x[-240:] *= np.linspace(1,0,240)
    at = scene['start_frame']
    voice[at*400:at*400+size] = x
    cues = []
    pos = 1
    for word in words:
        onset = dur.flatten()[:pos].sum()/dur.sum()*len(audio)
        cues.append(at+round(float(max(0,onset-lo)*size/(hi-lo)/400)))
        pos += len(word)+1
    starts.append(cues)
    print(scene['scene_id'], speed, cues,flush=True)

env = np.sqrt(np.mean(voice.reshape(-1,400)**2,axis=1))
mouth = np.rint(np.clip(np.convolve(env,[.2,.6,.2],mode='same')*9,0,1)*15).astype(int)
(out/'sync.json').write_text(json.dumps(dict(starts=starts,mouth=mouth.tolist()))+'\n')
# The last reply is a memory. Keep the echo out of the mouth envelope.
reply = lock['scenes'][-2]
at = reply['start_frame']*400
x = voice[at:at+reply['speech_frames']*400].copy()
for ms, gain in [(94,.17),(186,.08),(276,.04)]:
    offset = at+ms*24
    voice[offset:offset+len(x)] += gain*x
master(voice, lock, Path(sys.argv[3]), out)
