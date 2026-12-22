"""Render a phone-size review only. Dot 3 owns the release encode."""
import film as f
import subprocess as sp
from PIL import Image
import sys
p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr0','-s','1080x1920','-r','60','-i','-','-i','master.m4a','-vf','scale=360:640:flags=fast_bilinear','-c:v','libx264','-threads','3','-preset','ultrafast','-crf','16','-pix_fmt','yuv420p','-c:a','copy',sys.argv[1]],stdin=sp.PIPE)
for j in range(4080):
 f.frame(j)
 p.stdin.write(f.buf)
p.stdin.close()
assert p.wait()==0
