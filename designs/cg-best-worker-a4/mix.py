"""Original contact sounds over the approved repository score. No network calls."""
import subprocess as sp, numpy as np, json
rate=48000
def ff(*args):
    return sp.run(['ffmpeg','-y','-nostats','-hide_banner',*args],check=True,stdout=sp.PIPE,stderr=sp.PIPE)
a=np.frombuffer(ff('-i','../../public/audio/score-cg-who-clapped-when-you-fell.mp3','-t','20','-ar',str(rate),'-ac','2','-f','f32le','-').stdout,'<f4').reshape(-1,2).copy()
a*=.12/np.std(a)
rng=np.random.default_rng(42)
def hit(time,hz,vol,d=.1,noise=.2):
    i=round(time*rate)
    x=np.arange(round(d*rate))/rate
    y=(np.sin(2*np.pi*hz*x)+noise*rng.normal(size=len(x)))*np.exp(-6*x/d)*np.minimum(1,x*1200)
    a[i:i+len(x)]+=vol*y[:,None]
for n in range(3,84):
    at=n/3 if n<=18 else 6+(n-18)/7
    if at<14: hit(at,360+n%4*70,.057,.045,.9)
for at in [2.67,3.06,8.02,8.41,14.35]: hit(at,119,.27,.24,.26)
for at in [4.18,4.28,12.48,14.35]: hit(at,2140,.105,.37,.04)
for at in [11.56,11.78,12,14.63,14.82,15.02]: hit(at,670,.038,.12,3)
hit(16.85,109,.009,1.2,3)
a[-48000:]*=np.linspace(1,0,48000)[:,None]
a.tofile('bed.raw')
gain=4.05
for _ in range(12):
    ff('-i','picture-final.mp4','-f','f32le','-ar','48000','-ac','2','-i','bed.raw','-af',f'volume={gain}dB,alimiter=limit=0.53:level=0:latency=1','-c:v','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-c:a','aac','-b:a','256k','-movflags','+faststart','cg-best-worker-a4.mp4')
    report=ff('-i','cg-best-worker-a4.mp4','-vn','-af','loudnorm=print_format=json','-f','null','-').stderr.decode()
    stats=json.loads(report[report.rindex('{'):report.rindex('}')+1])
    print(stats)
    if round(float(stats['input_i']),1)==-14 and float(stats['input_tp'])<=-2: break
    gain+=2*(-14-float(stats["input_i"]))
else: raise ValueError('Master outside limits')
