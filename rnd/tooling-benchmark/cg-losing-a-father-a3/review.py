"""Render a phone-size review only. Dot 3 owns the release encode."""
import film as f
import subprocess as sp
from PIL import Image
import sys
f.bg=f.bg[1::3,1::3].copy()
f.buf=f.bg.copy()
f.surf=f.ca.ImageSurface.create_for_data(f.buf,f.ca.FORMAT_RGB24,360,640)
f.c=f.ca.Context(f.surf)
f.c.scale(1/3,1/3)
f.c.set_line_cap(f.ca.LINE_CAP_ROUND)
p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr0','-s','360x640','-r','60','-i','-','-i','master.m4a','-vf','scale=out_color_matrix=bt709,format=yuv420p','-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709','-c:v','libx264','-threads','3','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','copy',sys.argv[1]],stdin=sp.PIPE)
for j in range(7200):
 f.frame(j)
 p.stdin.write(f.buf)
p.stdin.close()
assert p.wait()==0
