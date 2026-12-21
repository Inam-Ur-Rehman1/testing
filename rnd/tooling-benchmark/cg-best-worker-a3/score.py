from scipy.io import wavfile
from scipy import signal
import numpy as np,sys
from pathlib import Path
R=24000
vo=np.zeros(20*R)
fx=vo.copy()
music=vo.copy()
rng=np.random.default_rng(234)
for i,t in enumerate([.08,2.54,3.64,5.32,8.37,10.34,12.89,14.43,16.56,18.49]):
    r,x=wavfile.read(Path(sys.argv[1])/f'{i}.wav')
    x=signal.sosfilt(signal.butter(2,75,'highpass',fs=R,output='sos'),x*1.)
    x=np.tanh(.153*x/np.sqrt(np.mean(x*x)))*.7
    p=round(R*t)
    assert not vo[p:p+len(x)].any()
    vo[p:p+len(x)]=x
def cue(t,d,hz,v,mode='key'):
    p=round(t*R)
    u=np.arange(min(len(vo)-p,round(d*R)))/R
    w=2*np.pi*u*hz
    if mode=='brush':
        y=signal.sosfilt(signal.butter(2,[hz,hz+1200],fs=R,btype="bandpass",output='sos'),rng.normal(size=len(u)))
        y*=np.sin(np.pi*u/d)**2*(1+.34*np.sin(57*u))
    elif mode=='strings':
        y=np.sin(np.pi*u/d)**2*(np.sin(w)+.5*np.sin(1.004*w)+.2*np.sin(2*w))
    else:
        y=(np.sin(w)+.45*np.sin(w*2.002)+.18*np.sin(w*3.003))*np.exp(-4*u/d)*(1-np.exp(-u*600))
    stem=music if mode in ['piano','strings'] else fx
    stem[p:p+len(u)]+=y*v
for t,notes in [(0,[146.83,220,329.63]),(3,[116.54,174.61,293.66]),(5.3,[98,196,233.08]),(7.8,[110,220,277.18]),(10.4,[146.83,220,349.23]),(12.8,[116.54,174.61,261.63]),(15.6,[87.31,174.61,220,329.63]),(18.1,[87.31,174.61,261.63])]:
    for j,h in enumerate(notes):
        cue(t+j*.27,4,h,.034,'piano')
        if t>4:cue(t-.4,4,h/2,.011 if t<15 else .022,'strings')
for t in np.r_[np.arange(.08,2.7,.165),np.arange(5.9,10.35,.088)]:
    cue(t,.06,rng.uniform(370,650),.037);cue(t,.04,1500,.05,'brush')
for t in [3.77,4.03,11.68,11.8,14.1]:
    cue(t,.36,1360,.048);cue(t,.18,2290,.02)
for t in [1.58,2.22,5.95,7.3,10.28,12.3,15.6]:
    cue(t,.38,230,.028,'brush')
for t in [.06,5.05,8.05,13.85,16.7,17.02]:
    cue(t,.49,970,.018,'brush')
for t in [3.75,14.09,17.4]:cue(t,1,62,.063)
for j in range(4):cue(17.24+.085*j,2,659*2**(j/4),.009)
duck=1-.33*np.minimum(1,signal.fftconvolve(abs(vo),np.ones(4800)/340,mode='same'))
out=vo+fx+music*duck
out[-3500:]*=np.linspace(1,0,3500)
wavfile.write(str(Path(sys.argv[1])/'score.wav'),48000,signal.resample_poly(out,2,1).astype('f'))
