"""Master stereo at 48 kHz using BS.1770 K-weighting and a soft peak ceiling."""
from pathlib import Path
import subprocess
import sys
import json
import numpy as np
from scipy.io.wavfile import read
from scipy.signal import resample_poly, sosfilt

out = Path(sys.argv[1])
name = Path.cwd().name
rate, mono = read(out/(name+'.wav'))
assert rate == 24000 and len(mono) == json.loads(Path('script.json').read_text())[-1][1]*rate
sound = resample_poly(mono.astype(float),2,1)
k = [[1.53512486,-2.69169619,1.19839281,1,-1.69065929,.73248077],
     [1,-2,1,1,-1.99004745,.99007225]]


def loudness(samples):
    energy = (2*sosfilt(k,samples)**2).reshape(-1,4800).mean(axis=1)
    blocks = np.convolve(energy,np.ones(4)/4,'valid')
    absolute = blocks[blocks>10**((-70+.691)/10)]
    gated = absolute[absolute>absolute.mean()/10]
    return -.691+10*np.log10(gated.mean())


gain = 1.55
for _ in range(5):
    track = .67*np.tanh(sound*gain/.67)
    gain *= 10**((-14-loudness(track))/20)
# Small trim for the measured difference between the K filter and FFmpeg.
track *= 10**(.08/20)
target = out/(name+'.flac')
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','s16le','-ar','48000','-ac','1',
                '-i','-','-af','pan=stereo|c0=c0|c1=c0',str(target)],
               input=np.rint(track*32767).astype('<i2').tobytes(),check=True)
report = subprocess.run(['ffmpeg','-nostdin','-i',str(target),'-af',
    'loudnorm=I=-14:TP=-2:LRA=10:print_format=json','-f','null','-'],
    capture_output=True,text=True,check=True).stderr
result = json.loads(report[report.rindex('{'):report.rindex('}')+1])
print(result)
assert abs(float(result['input_i'])+14)<=.1 and float(result['input_tp'])<=-2
