import json,hashlib,subprocess as sp
from pathlib import Path
from PIL import Image
import numpy as np
from film import count,scene,length
f='review-only.mp4'
v,a=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',f]))['streams']
assert all(float(q['duration'])==length and float(q['start_time'])==0 for q in [v,a])
assert v['avg_frame_rate']==v['r_frame_rate']=='60/1' and v['pix_fmt']=='yuv420p'
assert all(v[k]=='bt709' for k in ['color_space','color_transfer','color_primaries'])
assert hashlib.sha256(Path('master.m4a').read_bytes()).hexdigest()==json.load(open('preflight.json'))['audio_sha256']
def audio(p):return sp.check_output(['ffmpeg','-v','error','-i',p,'-map','0:a','-c','copy','-f','hash','-'])
assert audio(f)==audio('master.m4a')
p=sp.Popen(['ffmpeg','-xerror','-v','error','-i',f,'-pix_fmt','rgb24','-f','rawvideo','-'],stdout=sp.PIPE)
sheet=Image.new('RGB',(4*180,320*2))
ix=list(np.linspace(0,count-1,8).astype(int))
delta=[]
for i in range(count):
 b=p.stdout.read(360*640*3)
 x=np.frombuffer(b,np.uint8).reshape(640,360,3)[:,:,1].astype('i2')
 assert x.max()>135
 if i:delta.append(abs(x-last).mean())
 last=x
 if i in ix:
  j=ix.index(i)
  sheet.paste(Image.frombytes('RGB',(360,640),b).resize((180,320)),(180*(j%4),320*(j//4)))
assert not p.stdout.read() and p.wait()==0
print(scene,count,delta.count(0),max(delta),flush=True)
sheet.save('proof.jpg',quality=95)
assert max(delta)<4 and min(delta)>0
