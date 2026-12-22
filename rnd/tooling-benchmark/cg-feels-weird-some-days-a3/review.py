"""Render a phone-size review only. Dot 3 owns the release encode."""
import film as f
import subprocess as sp
from PIL import Image
import sys
p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','360x640','-r','60','-i','-','-i','master.m4a','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','copy',sys.argv[1]],stdin=sp.PIPE)
for j in range(1590):
 f.frame(j)
 p.stdin.write(Image.frombytes('RGB',(1080,1920),bytes(f.buf),'raw','BGRX').resize((360,640),Image.Resampling.BOX).tobytes())
p.stdin.close()
assert p.wait()==0
