"""Eleven Seconds of Silence. Coordinates in a 360 by 640 aperture."""
import sys,random,subprocess
from math import sin,cos,pi
import cairocffi as ca
from PIL import Image
import numpy as np
length=55
count=3300
scene="After hours at the ridge transmitter"
rng=random.Random(75)
def rgb(h):return tuple(x/255 for x in bytes.fromhex(h))
def color(h,a=1):c.set_source_rgba(*rgb(h),a)
def box(x,y,w,h,col,a=1):
    color(col,a);c.rectangle(x,y,w,h);c.fill()
def line(x,y,u,v,w,col,a=1):
    color(col,a);c.set_line_width(w);c.move_to(x,y);c.line_to(u,v);c.stroke()
def dot(x,y,r,col,a=1):
    color(col,a);c.arc(x,y,r,0,2*pi);c.fill()
def glow(x,y,r,col,a):
    g=ca.RadialGradient(x,y,0,x,y,r)
    for k,j in [(0,1),(.26,.48),(1,0)]:g.add_color_stop_rgba(k,*rgb(col),a*j)
    c.set_source(g);c.rectangle(x-r,y-r,2*r,2*r);c.fill()
def grad(y,h,colors):
    g=ca.LinearGradient(0,y,0,y+h)
    for i,col in enumerate(colors):g.add_color_stop_rgb(i/(len(colors)-1),*rgb(col))
    c.set_source(g);c.rectangle(-20,y,400,h);c.fill()
def background():
    grad(0,370,['060c21','102843','367083','ebad80','623856'])
    glow(173,307,139,'ffd28c',.8)
    for i in range(140):
        x,y=rng.uniform(0,360),rng.uniform(80,277)
        c.save();c.translate(x,y);c.scale(1,.07);glow(0,0,rng.randrange(30,155),'112041',.17);c.restore()
    for j,col in enumerate(['67536b','414765','223450','102139']):
        for x in range(360):
            y=260+23*j+35*sin(x*.012)+6*sin(x*.054+j)+2*sin(x*.15+j)+rng.random()*2
            box(x,y,1,380-y,col)
    for i in range(160):
        x=rng.randrange(360);y=rng.randrange(306,381)-abs(180-x)*.18
        w=rng.randrange(3,15);box(x,y,w,115,rng.choice(['16263c','203449','101d32']))
        for j in range(12):
            if rng.random()<.38:box(x+1+(j%3)*w/3,y+2+j//3*4,1.1,.8,rng.choice(['ffb364','ffdb9a','8ed3dd']),.85)
    for side in [-1,1]:
        line(285,133,285+side*15,310,1.5,'16243a')
        line(285,150,285+side*85,315,.48,'20314a')
        for j in range(12):
            line(285+side*j,145+j*13,285-side*(j+1),158+j*13,.7,'16243a')
    for y in [158,176,196]:box(278,y,14,2,'17263a')
    box(284.3,114,1.4,31,'16243a')
    for x in [14,325]:
        box(x,0,16,390,'081121');box(x+1,0,1,390,'515262')
    grad(0,76,['030919','0e1627','302538'])
    box(0,75,360,8,'050d1b')
    for y in [87,96,105,114]:box(0,y,360,5,'0c1326',.86)
    box(0,364,360,276,'060c19')
    grad(379,90,['5a3031','201829','060c19'])
    for x in range(0,360,12):line(x,379,x*1.4-72,472,.6,'080d1e',.62)
    box(0,378,360,1,'ffb255')
    # Acoustic ceiling and suspended tungsten fixture
    line(181,0,181,231,1.6,'090f19')
    box(175,226,12,16,'141927')
    c.move_to(176,233);c.line_to(186,233);c.line_to(205,247);c.line_to(157,247);c.close_path();color('101526');c.fill()
    box(157,247,48,1.5,'ffc068');dot(181,250,5,'fff4ba')
    glow(181,256,67,'ffad49',.55)
    # Tape machine and console
    box(120,393,120,62,'110f19');box(122,394,116,56,'5b433b')
    box(123,396,114,52,'241e28')
    for x in [130,230]:
        for y in [402,442]:dot(x,y,1,'ac8565')
    for x in [35,252]:
        box(x,404,70,41,'161426')
        for j in range(7):
            u=x+6+j*9;box(u,411,2,28,'050813')
            box(u-2,412+rng.randrange(20),6,5,'80595a');box(u-2,412+rng.randrange(20),5,.6,'ffbc70')
    box(0,450,360,5,'090d18')
    line(0,455,360,455,.6,'ad6c4c')
    # Two boom microphones
    for s in [-1,1]:
        x=180+s*13
        line(x,378,x,348,2,'171527')
        line(x-6,378,x+6,378,3,'13121e')
        line(x,348,x+s*5,336,3,'11111b')
        c.save();c.translate(x+s*5,336);c.rotate(-s*.73)
        box(-4,-10,8,12,'0d1121');dot(0,-10,4,'0d1121')
        for j in range(4):box(-3,-10+j*2,6,.6,'84615a')
        c.restore()
# Preserve both original reference outlines, including hair and hand positions.
src=np.asarray(Image.open('identity.jpg').convert('RGB'))[350:540,60:400]
mask=np.clip((120-src[:,:,0].astype(float))*4,0,255).astype('uint8')
mask[:,:16]=0;mask[138:143,:17]=0
mask[:,310:]=0
data=bytearray(mask.tobytes())
actors=ca.ImageSurface.create_for_data(data,ca.FORMAT_A8,340,190)
rain=[(rng.random()*360,rng.random()*360,rng.uniform(.3,1)) for i in range(165)]
def ease(t,a,b):return .5-.5*cos(pi*max(0,min(1,(t-a)/(b-a))))
def frame(t):
    c.save()
    z=1.025+.12*ease(t,0,13)+.155*ease(t,15,33)-.19*ease(t,40,55)
    c.translate(180,320);c.scale(z,z);c.translate(-180+11*sin(t*.175)*(z-1)*4,-320)
    c.set_source_surface(back);c.get_source().set_filter(ca.FILTER_BILINEAR);c.paint()
    pulse=max(0,cos(3.3*t))**8
    glow(285,114,11,'ff372e',pulse);dot(285,114,1.3,'ff5741',.4+.6*pulse)
    for u,v,d in rain:
        y=118+(v+t*150*d)%242;x=31+(u-t*22*d)%293
        line(x,y,x-1.2*d,y+7*d,.6,'b9ebff',.32*d)
    glow(180,331,88,'ffb35b',.26+.15*ease(t,32,48))
    c.save();c.translate(54,238);c.scale(.74,.74)
    color('ffbf76',.94);c.mask_surface(actors,.35,-1.05)
    color('0e0d20');c.mask_surface(actors,0,0);c.restore()
    box(48,378,264,4,'120f1b')
    for x in (153,207):
        c.save();c.translate(x,420);c.rotate(t*1.5+8*ease(t,47,52))
        dot(0,0,21,'080b17');dot(0,0,19,'95705b');dot(0,0,18,'3b3040')
        for j in range(3):
            c.rotate(2*pi/3);dot(0,11,5,'0c101b')
        dot(0,0,4,'ba8e6c');dot(0,0,2,'100d1b');c.restore()
    dot(180,437,1.7,'ff6a36');glow(180,437,8,'ff732e',.6)
    c.restore()
def render(target,width):
    global c,back
    back=ca.ImageSurface(ca.FORMAT_RGB24,1440,2560)
    c=ca.Context(back);c.scale(4,4);background()
    height=width*16//9
    surf=ca.ImageSurface(ca.FORMAT_RGB24,width,height)
    c=ca.Context(surf);c.scale(width/360,width/360)
    back.set_device_scale(4,4)
    cmd=f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr0 -s {width}x{height} -r 60 -i - -i master.m4a -vf scale=out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -threads 3 -preset veryfast -crf 15 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -c:a copy -movflags +faststart'
    enc=subprocess.Popen(cmd.split()+[target],stdin=subprocess.PIPE)
    for i in range(count):
        frame(i/60);surf.flush();enc.stdin.write(surf.get_data())
    enc.stdin.close()
    assert enc.wait()==0
if __name__=='__main__':render(sys.argv[1],1080)
