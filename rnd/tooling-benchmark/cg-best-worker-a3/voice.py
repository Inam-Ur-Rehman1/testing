import sys,wave,numpy as np
from pathlib import Path
from kokoro_onnx import Kokoro
model,out=map(Path,sys.argv[1:])
k=Kokoro(str(model/'kokoro-v1.0.onnx'),str(model/'voices-v1.0.bin'))
lines=["Every keystroke made his boss richer.","His share?","Two coins.","So he worked harder.","Years went by.","His manager got a new car.","He got a trophy.","Best worker.","His kids grew up.","He missed it."]
for i,line in enumerate(lines):
    x,r=k.create(line,voice="am_michael",speed=.96,lang='en-us')
    nz=np.flatnonzero(abs(x)>.003)
    x=x[max(0,nz[0]-750):nz[-1]+1400]
    print(i,line,len(x)/r,flush=True)
    with wave.open(str(out/f'{i}.wav'),'wb') as w:
        w.setparams((1,2,r,0,'NONE','NONE'))
        w.writeframes((x.clip(-1,1)*30000).astype('int16').tobytes())
