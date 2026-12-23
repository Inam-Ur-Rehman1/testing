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
from locked import script
lines=script('tts_text')
vo=np.zeros(round(120*R))
timing=[]
for i,l in enumerate(lines):
    start=l['start']+.06
    duration=l['end']-start-(1.55 if i==22 else .36)
    rate,x=wavfile.read(folder/f'{i:02}.wav')
    speed=max(.87,len(x)/rate/duration)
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
bed=np.zeros((len(vo),2))
t=np.arange(len(vo))/R
rain=signal.sosfilt(signal.butter(2,[200,2200],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(vo)))
bed+=rain[:,None]*.0007
bed*=np.minimum(1,(120-t)/.43)[:,None]
# Water sip between turns 15 and 16, deck controls and reverse transport.
for at,seconds in [(76.05,.4),(115.7,.1),(118.24,.1)]:
    p=round(at*R); u=np.arange(round(seconds*R))/R
    hiss=signal.sosfilt(signal.butter(2,[730,3300],fs=R,btype="bandpass",output="sos"),rng.normal(size=len(u)))
    if at<80:
        y=(.031*hiss+.012*np.sin(2*np.pi*(440*u+170*u*u)+2*np.sin(72*u)))*np.sin(np.pi*u/seconds)**2
    else:
        y=(.071*hiss+.055*np.sin(2*np.pi*790*u))*np.exp(-75*u)
    bed[p:p+len(u)]+=y[:,None]
u=np.arange(round(2.54*R))/R
bed[round(115.7*R):round(115.7*R)+len(u)]+=(.009*np.sin(2*np.pi*(170*u+56*u*u))*np.sin(np.pi*u/2.54)**2)[:,None]
import hashlib
music=folder/'official.mp3'
assert hashlib.sha256(music.read_bytes()).hexdigest()=='436b3bed4173cb373cba2fe07624cbda9b2b1a64c8a0cd35a6b3a543567bb730'
src=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(music),'-ar','48000','-ac','2','-f','f32le','-']),np.float32).reshape(-1,2)
dry=signal.resample_poly(bed+vo[:,None],2,1,axis=0).astype('f')
cross=48000*2
w=np.linspace(0,np.pi/2,cross)[:,None]
loop=np.concatenate([src[:-cross],src[-cross:]*np.cos(w)+src[:cross]*np.sin(w),src[cross:]])[:len(dry)]
t=np.arange(len(dry))/48000
duck=np.interp(t,np.arange(len(env))/60,signal.fftconvolve((env>.011).astype(float),np.ones(25)/25,mode='same'))
gain=.009*(1.42-.47*np.clip(duck*1.7,0,1))*np.clip(t/.5,0,1)*np.clip((len(dry)/48000-t)/1.25,0,1)
mix=dry+loop*gain[:,None]/np.sqrt(np.mean(src**2))
wavfile.write(folder/'mix.wav',48000,mix.astype('f'))
