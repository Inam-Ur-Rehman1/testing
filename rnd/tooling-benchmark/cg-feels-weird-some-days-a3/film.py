"""Locked Drive plate, continuous camera, scene-specific light and weather."""
import json, math, random, subprocess, sys
from pathlib import Path
import cairocffi as ca
from PIL import Image
from math import sin, cos, pi

scene = next(Path('.').glob('0?.jpg'))
num = int(scene.stem)
length = json.load(open('preflight.json'))['seconds']
count = round(length*60)
takes = json.load(open('timing.json'))
# Time, magnification, optical centre in a 300-wide frame
keys = {
 5: [(0,1.025,150,270),(5.2,1.12,146,290),(14,1.24,139,307),(20.45,1.29,156,309),(26.5,1.16,153,294)],
 2: [(0,1.03,148,264),(11,1.17,133,250),(23.36,1.34,120,245),(33,1.24,126,242),(41.2,1.35,140,237),(49.57,1.39,120,238),(54,1.24,130,244)],
 4: [(0,1.04,149,274),(12,1.18,135,293),(25.3,1.29,143,312),(38.7,1.36,129,325),(53,1.28,137,319),(64.95,1.43,122,318),(68,1.41,122,319)]
}[num]
def camera(t):
    for a,b in zip(keys,keys[1:]):
        if t<=b[0]:
            w=.5-.5*cos(pi*(t-a[0])/(b[0]-a[0]))
            return [x+(y-x)*w for x,y in zip(a[1:],b[1:])]
rng=random.Random(901)
dust=[(rng.uniform(0,320),rng.uniform(0,560),rng.uniform(.25,1),rng.uniform(0,7)) for _ in range(96)]
lamps=[(122,354),(54,388),(75,413),(101,405),(114,402),(196,395),(210,399),(215,418),(45,431),(55,436),(67,466),(50,481),(94,491),(146,440),(214,476),(236,446)]
def glow(c,x,y,r,alpha):
    g=ca.RadialGradient(x,y,0,x,y,r)
    g.add_color_stop_rgba(0,1,.78,.41,alpha)
    g.add_color_stop_rgba(1,1,.62,.25,0)
    c.set_source(g)
    c.rectangle(x-r,y-r,2*r,2*r)
    c.fill()
def render(target,width):
    height=width*16//9
    raw=bytearray(Image.open(scene).convert('RGB').resize((1152,2048),Image.Resampling.LANCZOS).tobytes('raw','BGRX'))
    photo=ca.ImageSurface.create_for_data(raw,ca.FORMAT_RGB24,1152,2048)
    buf=bytearray(width*height*4)
    surface=ca.ImageSurface.create_for_data(buf,ca.FORMAT_RGB24,width,height)
    c=ca.Context(surface)
    cmd=f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr0 -s {width}x{height} -r 60 -i - -i master.m4a -vf scale=out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -threads 3 -preset veryfast -crf 15 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -c:a copy -movflags +faststart'
    enc=subprocess.Popen(cmd.split()+[target],stdin=subprocess.PIPE)
    for frame in range(count):
        t=frame/60
        z,x,y=camera(t)
        c.save()
        c.translate(width/2,height/2)
        c.scale(width*z/300,width*z/300)
        c.translate(-x,-y)
        c.save()
        c.scale(300/1152,300/1152)
        c.set_source_surface(photo)
        c.get_source().set_filter(ca.FILTER_BILINEAR)
        c.paint()
        c.restore()
        if num==4:
            for i,(u,v) in enumerate(lamps):
                a=.5+.22*sin(7*t+i)+.16*sin(13*t+i*7)+.1*sin(19*t+i*3)
                glow(c,u,v,7+6*a,.34*a)
                c.set_source_rgba(1,.93,.63,.83)
                c.move_to(u-.62,v+1)
                c.line_to(u+.55*sin(10*t+i),v-1-2*a)
                c.line_to(u+.62,v+1)
                c.fill()
                for k in range(4):
                    c.rectangle(u-2+sin(t*4+i+k),v+5+k*2,2+a*3,.34)
                    c.set_source_rgba(1,.72,.33,.32*a)
                    c.fill()
        if num==5:
            glow(c,217,167,42,.13+.02*sin(t*2))
        if num==2:
            glow(c,116,232,87,.11+.055*sin(.55*t))
        for u,v,d,p in dust:
            if num==4: break
            if num==5:
                xx=(u+6*d*t+6*sin(t*.84+p))%320-10
                yy=(v+(17+32*d)*t)%560-12
                c.set_source_rgba(.91,.96,1,.3+.35*d)
                c.arc(xx,yy,.24+d**3,0,2*pi)
            else:
                xx=(u+t*4*d)%320-10
                yy=315+v*.32-7*sin(p+t*.32)
                c.set_source_rgba(1,.96,.83,.22+.16*sin(t+p))
                c.arc(xx,yy,.3+d*.57,0,2*pi)
            c.fill()
        c.restore()
        surface.flush()
        enc.stdin.write(buf)
    enc.stdin.close()
    if enc.wait(): raise RuntimeError("encode failed")
if __name__=='__main__':
    render(sys.argv[1],1080)
