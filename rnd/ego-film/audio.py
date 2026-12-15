"""Run with path to Kokoro takes directory and FFmpeg executable."""
from pathlib import Path
import sys,json,subprocess,numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from hashlib import sha256
root=Path(__file__).resolve().parent
takes=Path(sys.argv[1])
ff=sys.argv[2]
lines=json.loads((takes/'lines.json').read_text())
rate=24000
y=np.zeros(round(40.5*rate))
def add(t,a):
    i=round(t*rate)
    y[i:i+len(a)]+=a
cues=[]
for i,(t,who,line) in enumerate(lines):
    sr,a=wavfile.read(takes/f'{i}.wav')
    assert sr==rate
    active=np.flatnonzero(abs(a)>.007)
    a=a[max(0,active[0]-650):active[-1]+900]
    budget=(lines[i+1][0] if i<len(lines)-1 else 40.1)-t-.075
    if len(a)>budget*rate:a=resample_poly(a,round(budget*100),round(len(a)/240))
    a=.82*np.tanh(.127*a/np.sqrt(np.mean(a**2)))
    a[:120]*=np.linspace(0,1,120);a[-180:]*=np.linspace(1,0,180)
    add(t,a)
    cues.append(dict(start=t,end=round(t+len(a)/rate,3),actor=who,line=line))
    print(i,t,cues[-1]['end'],line)
# Audio envelope plus high frequency energy for jaw and lip animation.
shape=[]
for f in range(2430):
    a=y[max(0,f*400-300):f*400+700]
    shape.append([round(float(min(1,np.sqrt(np.mean(a*a))*7.4)),3),round(float(np.mean(np.diff(np.sign(a))!=0)),3)])
(root/'performance.json').write_text(json.dumps(dict(lines=cues,shape=shape),separators=(',',':')))
wavfile.write(root/'dialogue.wav',rate,(y*32767).astype('int16'))
music=root.parent.parent/'public/audio/phonk-heavy-3.mp3'
print('music',sha256(music.read_bytes()).hexdigest())
def decode(path):
    return np.frombuffer(subprocess.check_output([ff,'-loglevel','error','-i',str(path),'-ar','24000','-ac','1','-f','f32le','-']),dtype='<f4')
m=decode(music)
while len(m)<len(y):
    u=np.linspace(0,1,12000)
    m=np.r_[m[:-12000],m[-12000:]*(1-u)+m[:12000]*u,m[12000:]]
m=m[:len(y)]
t=np.arange(len(y))/rate
g=np.interp(t,[0,.3,2,8,9,14,16,16.5,18,19,22,23,27.4,28,29.9,31,34.9,35.3,37,38.5,39.9,40.5],[.5,1,1,1,1.25,1.2,1,.18,.18,1,1.2,1.65,1.65,1,.28,.7,1.6,.5,1,.34,1,0])
y+=.025*g*m/np.sqrt(np.mean(m*m))
for name,ts,level in [('air-whoosh',[2,8.75,20,35.04,38.12],.085),('tap',[2.51,6.08,14.55,16.32,17.45,31.4],.14),('chime',[18.67,27.59,35.67],.115),('tick',[22.4,23.4,24.4,25.4,26.4,26.8,27.1],.125),('scribble',[12.2,15.98,17.25,18.34,24.6,31.81],.095)]:
    a=decode(music.parent.parent/'sfx'/(name+'.mp3'))
    for at in ts:add(at,level*a/max(abs(a)))
wavfile.write(root/'mix.wav',rate,(np.clip(y,-.98,.98)*32767).astype('int16'))
