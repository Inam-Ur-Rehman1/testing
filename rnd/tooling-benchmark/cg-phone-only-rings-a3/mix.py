"""Run from this directory with the takes folder as argument. Use Xenova/wav2vec2-base-960h quantized ONNX as w2v.onnx."""
import numpy as np, re, json, subprocess as sp, sys
from pathlib import Path
from scipy import signal
from scipy.io import wavfile
import onnxruntime as ort
folder=Path(sys.argv[1])
opt=ort.SessionOptions()
opt.intra_op_num_threads=3
model=ort.InferenceSession(str(folder/'w2v.onnx'),opt)
R=24000
def align(x,words):
    # Forced alignment. Alternate a blank with each letter and allow skips between unlike letters.
    a=signal.resample_poly(x,2,3)
    logits=model.run(None,{model.get_inputs()[0].name:((a-a.mean())/a.std()).astype('f')[None]})[0][0]
    alphabet="____|ETAONIHSRD LUMWCFGYPBVK'XJQZ".replace(' ','')
    letters='|'.join(re.sub("[^A-Z']",'',w.upper()) for w in words)
    ids=np.zeros(2*len(letters)+1,int)
    ids[1::2]=[alphabet.index(c) for c in letters]
    val=np.full(len(ids),-1e9)
    val[0]=0
    hist=[]
    for row in logits:
        choices=np.array([val,np.r_[-1e9,val[:-1]],np.r_[-1e9,-1e9,val[:-2]]])
        choices[2,ids==np.roll(ids,2)]=-1e9
        hist.append(choices.argmax(0))
        val=choices.max(0)+row[ids]
    j=len(ids)-2+val[-2:].argmax()
    assert val[j]>-1e8
    path=[]
    for h in hist[::-1]:
        path.append(j)
        j-=h[j]
    return [round(np.argmax(np.array(path[::-1])>=2*m.start()+1)*.02,3) for m in re.finditer("[^|]+",letters)]
lines=json.load(open('dialogue.json'))
vo=np.zeros(90*R)
timing=[]
for i,l in enumerate(lines):
    start=l['start']+{7:-.36,5:-.36}.get(i,.06)
    duration=l['end']-start-.12
    rate,x=wavfile.read(folder/f'{i:02}.wav')
    speed=max(.91,len(x)/rate/duration)
    x=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(folder/f'{i:02}.wav'),'-af',f'atempo={speed},highpass=f=80','-f','f32le','-']),np.float32).copy()
    x*=.105/np.sqrt(np.mean(x*x))
    x=np.tanh(x*1.4)/1.4
    x[:120]*=np.linspace(0,1,120)
    x[-240:]*=np.linspace(1,0,240)
    p=round(start*R)
    assert not vo[p:p+len(x)].any()
    vo[p:p+len(x)]=x
    words=l['words'].split()
    ts=align(x,words)
    print(i,round(start,3),round(start+len(x)/R,3),ts,flush=True)
    timing.append(dict(i=i,start=start,end=start+len(x)/R,times=[round(start+t,3) for t in ts]))
json.dump(timing,open('timing.json','w'),indent=1)
env=np.sqrt((vo.reshape(-1,400)**2).mean(1))
json.dump(np.round(np.clip((np.convolve(env,[.17,.66,.17],'same')-.006)*7,0,1),3).tolist(),open('mouth.json','w'))
rng=np.random.default_rng(42)
for t in [31.57,79.85]:
    u=np.arange(8400)/R
    breath=signal.sosfilt(signal.butter(2,[420,2000],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(u)))
    vo[int(t*R):int(t*R)+len(u)]+=.017*breath*np.sin(np.pi*u/.35)**2
bed=np.zeros((len(vo),2))
def note(t,key,amp,pad=False):
    p=round(t*R)
    u=np.arange(min(len(vo)-p, R*(8 if pad else 5)))/R
    w=2*np.pi*440*2**((key-69)/12)*u
    if pad:
        a=np.sin(np.pi*u/8)**2
        y=a*(np.sin(w+.2*np.sin(3*u))+.31*np.sin(w*2.001))
    else:
        y=(1-np.exp(-u*220))*sum(v*np.sin(w*h*(1+.00012*h*h))*np.exp(-u*h*.66) for h,v in enumerate([0,1,.42,.16,.09,.035]) if h)
    pos=(key-55)/70
    bed[p:p+len(u)]+=amp*y[:,None]*[1-pos,1+pos]
chords=[[38,45,53,57,64],[34,41,53,57,62],[41,48,52,57,60],[36,43,52,55,62],[38,45,53,60,65],[34,41,50,57,60],[31,38,50,53,57],[33,40,52,55,61]]
for i in range(22):
    c=chords[i%8] if i<20 else [[34,41,53,57,62],[41,48,53,57,60]][i-20]
    for k in c[:4]: note(4*i,k,.004,True)
    for j,k in enumerate([0,2,3,4]):
        if i==21:note(87.8,65,.008);break
        if j==3 and i%3==0:continue
        note(4*i+[0,.74,1.48,2.62][j],c[k],.013 if j==0 else .009)
    if i in [0,4,8,14,19,21]:
        for j,k in enumerate([69,67,65]):note(i*4+.18+1.24*j,k,.006)
t=np.arange(len(vo))/R
bed*=((.85+.49*np.clip((t-67)/17,0,1))*np.minimum(1,(90-t)/.21))[:,None]
# Two quiet draws through the rim, both during A lines.
for t in [7.28,21.32]:
    u=np.arange(8800)/R
    sip=signal.sosfilt(signal.butter(2,[730,3200],fs=R,btype="bandpass",output="sos"),rng.normal(size=len(u)))
    sip=.011*sip*np.sin(np.pi*u/u[-1])**2*(1+.4*np.sin(u*124))
    bed[round(t*R):round(t*R)+len(u)]+=sip[:,None]*[.85,1]
mix=bed+vo[:,None]
wavfile.write(folder/'mix.wav',48000,signal.resample_poly(mix,2,1,axis=0).astype('f'))
