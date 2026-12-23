import subprocess as sp,sys,json,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
f=Path(sys.argv[1])
out=f.parent/'qc'
out.mkdir(exist_ok=True)
probe=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(f)]))
(out/'probe.json').write_text(json.dumps(probe,indent=2))
v,a=probe['streams']
print([(x['codec_name'],x['start_time'],x['duration']) for x in [v,a]],flush=True)
assert (v['width'],v['height'],v['avg_frame_rate'],v['r_frame_rate'],v['pix_fmt'])==(1080,1920,'60/1','60/1','yuv420p')
assert all(v[k]=='bt709' for k in ['color_space','color_transfer','color_primaries'])
assert all(float(x['start_time'])==0 and float(x['duration'])==120 for x in (v,a))
p=sp.Popen(['ffmpeg','-xerror','-v','error','-threads','3','-i',str(f),'-vf','scale=360:640','-pix_fmt','rgb24','-f','rawvideo','-'],stdout=sp.PIPE)
n=0
prev=None
sheet=Image.new('RGB',(2160,2304))
gallery=Image.new('RGB',(6*270,6*480))
moments=[120*i/36 for i in range(36)]
frames=[round(t*60) for t in moments]
repeat=[];flashes=[]
while True:
    raw=p.stdout.read(360*640*3)
    if not raw:break
    im=Image.frombytes('RGB',(360,640),raw)
    x=np.asarray(im)[:,:,1].astype('i2')
    assert x.max()>140
    if prev is not None:
        delta=abs(x-prev).mean()
        if delta>4:flashes.append((n,delta))
        if not delta:repeat.append(n)
    prev=x
    sheet.paste(im.resize((216,384),Image.Resampling.BILINEAR),(216*(n%10),384*((n%60)//10)))
    if n%60==59:sheet.save(out/f'{n//60:03}.jpg',quality=88)
    if n in frames:
        j=frames.index(n)
        gallery.paste(im.resize((270,480)),(j%6*270,j//6*480))
    n+=1
gallery.save(out/'gallery.jpg',quality=93)
print(n,'phone duplicates',len(repeat),'flashes',flashes[:6])
assert p.wait()==0 and n==7200
assert not repeat and not flashes
def audio(path):
    return sp.check_output(['ffmpeg','-v','error','-i',str(path),'-map','0:a','-c','copy','-f','hash','-'])
assert audio(f)==audio('master.m4a')
