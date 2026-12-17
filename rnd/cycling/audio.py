"""Build the isolated 48 kHz sound mix from the approved 20 voice clips and house library."""
from pathlib import Path
import numpy as np, json, subprocess, hashlib,sys
from scipy.signal import butter,sosfilt
from scipy.io import wavfile
root=Path(__file__).resolve().parents[2]
assets=root/'public'
mixdir=root/'output'/'cycle'
mixdir.mkdir(exist_ok=True,parents=True)
path=root/'config/fixtures/cycling-who-was-he-racing-for.json'
doc=json.loads(path.read_text())
vo=doc['race']['voiceover']
sr=48000
def run(*cmd):
    return subprocess.check_output(['ffmpeg','-nostdin','-v','error','-y',*map(str,cmd)])
def decode(src):
    return np.frombuffer(run('-i',src,'-ar',sr,'-ac','1','-f','f32le','-'),dtype='<f4').astype(float)
timing=[.05,2.65,4.25,6.01,8.07,9.65,11.26,13.36,15.09,16.99,18.67,21.03,23.94,26.26,28.44,30.15,32.02,34.19,36.28,38.54]
def conform():
    for i,(l,at,nxt) in enumerate(zip(vo,timing,timing[1:]+[41.53])):
        src=assets/'voiceovers'/l['file']
        budget=round(nxt-at-.33,3)
        if l['dur']>budget:
            tmp=mixdir/src.name
            tempo=round((l['dur']-.04)/(budget-.075),4)
            run('-i',src,'-af',f'atempo={tempo}','-b:a','160k',tmp)
            a=decode(tmp)
            dur=round(float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(tmp)])),3)
            assert dur<=budget+.019 and tempo<1.36,(src.name,dur,budget,tempo)
            l.update(source_duration=l['dur'],source_hash=hashlib.sha256(src.read_bytes()).hexdigest(),tempo=tempo,dur=dur)
            src.write_bytes(tmp.read_bytes())
        l['at']=at
        print(src.name,at,l['dur'],l.get('tempo',1))
        path.write_text(json.dumps(doc,indent=2)+'\n')
if '--conform' in sys.argv:conform()
N=2000000
t=np.arange(N)/sr
v=np.zeros(N);fx=np.zeros(N)
def place(buf,at,x):
    j=round(at*sr);end=min(N,j+len(x))
    buf[j:end]+=x[:end-j]
def rms(x):return np.sqrt(np.mean(x*x))
spoken=[]
for l in vo:
    x=decode(assets/'voiceovers'/l['file'])
    active=np.flatnonzero(np.abs(x)>np.max(abs(x))*.025)
    spoken.append([round(l['at']+active[k]/sr,3) for k in (0,-1)])
    place(v,l['at'],x*.134/rms(x))
gaps=[b[0]-a[1] for a,b in zip(spoken,spoken[1:])]
print('speech',spoken,'max gap',max(gaps),'tail',round(N/sr-spoken[-1][1],3))
assert spoken[0][0]<=.30 and max(gaps+[N/sr-spoken[-1][1]])<=2.5 and min(gaps)>.29
music=decode(assets/'audio'/doc['audio'])[:N]
env=np.interp(t,[0,5.45,6,9.5,11.1,15,18,20.9,22.8,23.96,24,29,32.5,33.15,33.32,34,35,37.9,38,40.6,41.66],[.92,1,.43,.28,.54,.35,.25,.22,.65,.40,1.3,1.05,1.3,1.4,.4,.8,.34,.32,.84,.68,0])
duck=np.ones(N)
for start,end in spoken:
    duck=np.minimum(duck,np.interp(t,[start-.11,start,end,end+.18],[1,.54,.54,1]))
music*=.095*env*duck/rms(music)
rng=np.random.default_rng(261)
def noise(a,b,low,high,vol,fade=.12):
    s=np.arange(round((b-a)*sr))/sr
    wave=sosfilt(butter(2,[low,high],fs=sr,btype='bandpass',output='sos'),rng.normal(size=len(s)))
    wave*=vol/(rms(wave)+1e-10)*np.clip(np.minimum(s,b-a-s)/fade,0,1)
    place(fx,a,wave)
def tone(at,hz,dur,vol):
    s=np.arange(round(dur*sr))/sr
    place(fx,at,vol*np.sin(2*np.pi*hz*s)*np.exp(-6*s/dur)*np.minimum(1,1000*s))
def effect(name,at,vol):
    x=decode(assets/'sfx'/('eleven-'+name+'.mp3'))
    place(fx,at,vol*x/max(abs(x)))
for a,b in [(0,5.95),(21,34.57)]:
    noise(a,b,340,1600,.01)
    for j,s in enumerate(np.arange(a,b,.068)):
        tone(s,1350+j%3*88,.023,.046 if j%5==0 else .022)
        if j%2:noise(s,s+.013,3000,7500,.009,.002)
for a,b in [(0,3.1),(24,27),(32,41.67)]:
    noise(a,b,410,1900,.019,.6)
    for i in range(28):
        start=rng.uniform(a,b-.55)
        tone(start,rng.uniform(470,1180),.55,.007)
for k in range(3):noise(21,24.06,80+1200*k,1900+2000*k,.015)
for s in np.arange(21,24,.018):tone(s,rng.uniform(2000,4400),.037,.013)
for start in [3.7,4.42,5.15,5.85,18.5,19.35,20.2,34.9,35.57,36.34,37.25]:
    tone(start,60,.225,.19);tone(start+.153,48,.20,.10)
for s in [1.94,2.48,5.82,20.86,23.82,32.6,33.89]:effect('air-whoosh',s,.11)
for s in [2.85,6.16,9.96,10.25,10.46,14.12,15.61,19.12,34.85,38.23]:effect('tap',s,.11)
for s in [10.24,10.46,10.57]:tone(s,2260,.21,.14)
for s in [13.04,33.1,39.1]:effect('chime',s,.093)
for s in [0,24,33.19,34.66]:effect('deep-hit',s,.15)
for s in np.arange(11.5,12.94,.032):tone(s,96+(s-11.5)*34,.065,.05)
noise(34.32,35.18,350,4100,.035)
x=(music+v+fx)*np.clip((N/sr-t)/.11,0,1)
wavfile.write(mixdir/'bed.wav',sr,np.int16(27700*x/max(abs(x))))
run('-i',mixdir/'bed.wav','-af','loudnorm=I=-14:TP=-2.2:LRA=9','-ar',sr,'-c:a','flac',assets/'race'/'cycling261.flac')
