"""The Shape of Red. Coordinates in a 360 by 640 aperture."""
import sys,random,subprocess
from math import sin,cos,pi
import cairocffi as ca
from PIL import Image
import numpy as np
length=120
count=7200
scene="After hours in the darkroom"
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
    grad(0,640,['090e1c','311524','993037','ef7144','4f1724','160f20','070c18'])
    for y in range(0,380,18):
        line(0,y,360,y,.6,'180f24',.45)
        for x in range(0,360,48):
            u=x+24*(y//18%2)
            line(u,y,u,y+18,.5,'1e0b1c',.34)
    glow(180,290,214,'ffae68',.93)
    glow(180,290,120,'ffe897',.5)
    for x in [0,308]:
        box(x,0,52,380,'100e1b',.76)
        for y in (130,200,270,340):
            box(x,y,52,6,'0a0d18')
            for j in range(3):
                u=x+j*17+2;h=rng.randrange(21,47)
                box(u,y-h,13,h,'160e1d');box(u+3,y-h-6,7,7,'110f18')
                box(u+11,y-h+2,.8,h-5,'ff9551',.5)
                box(u,y-h*.74,13,10,'753033',.7)
    line(180,0,180,185,2,'0b0c16')
    box(171,177,18,24,'150d18')
    dot(180,210,14,'ff422b')
    c.arc(180,208,32,pi,2*pi);color('130d1b');c.fill()
    box(146,207,68,4,'290e17')
    line(148,211,212,211,1.5,'ff7541')
    glow(180,218,78,'ff381c',.97);dot(180,216,6,'ffce87')
    grad(378,262,['a54a3a','371725','16101b','080d19'])
    for x in range(-200,561,40):line(x,378,x*2-180,640,.8,'130c1c',.65)
    for y in (395,425,475,553):line(0,y,360,y,1,'180d19',.6)
    for x in [2,270]:
        box(x,408,88,58,'141220');box(x+3,410,82,52,'80413a')
        box(x+5,412,78,47,'391326')
    for x,y in [(53,512),(295,555)]:
        c.save();c.translate(x,y);c.rotate(.35 if x<180 else -.6)
        box(-140,0,280,34,'080b16')
        for j in range(-140,140,5):
            for k in [2,29]:box(j,k,3,2,'7e3731')
            if j%30==0:box(j,6,27,21,'57242a')
        c.restore()
from actors import draw
dust=[(rng.random()*360,rng.random()*360,rng.uniform(.3,1)) for i in range(65)]
def ease(t,a,b):return .5-.5*cos(pi*max(0,min(1,(t-a)/(b-a))))
def photo(x,y,s):
    c.save();c.translate(x,y);c.scale(s,s)
    box(-70,0,140,88,'fff1dc')
    box(-66,4,132,79,'b5a7a0')
    for i in range(50):
        u=(i*59)%124-60;v=(i*21)%52+5
        line(u,v,u-3,v+9,.6,'fff5de',.7)
    # Outer pairs recede behind the central figure. Palms wrap the shaft,
    # knuckles cross it, and a sliver of background separates the two wrists.
    for u,v,k in [(-50,26,.55),(49,25,.56),(-32,39,.69),(34,38,.70),(0,24,1.28)]:
        c.save();c.translate(u,v);c.scale(k,k)
        ink='221e28'
        c.set_line_cap(ca.LINE_CAP_ROUND)
        c.save();c.scale(1,.63);c.arc(0,0,23,pi,2*pi);c.restore();color('19151e');c.fill()
        line(3,-3,3,36,1.25,'0d1018')
        c.arc(5.5,36,2.5,0,pi);c.stroke()
        dot(-10,8,6,ink)
        line(-10,12,-10,17,4,ink)
        coat='655b62' if u else 'f6e7d8'
        box(-17,16,14,(83-v)/k-16,coat)
        c.arc(-10,19,7,pi,2*pi);color(coat);c.fill()
        line(-14,14,-10,20,1.6,'94878a');line(-10,20,-6,14,1.6,'94878a')
        def grip(y,pinky=False):
            # Three flexed fingers, visible thumb and a separate tapered little finger.
            dot(1,y,3.1,ink)
            line(-1,y-.6,1.6,y-3.5,1.65,ink)
            for j,w in enumerate([4.6,5.1,4.7] if pinky else [4.6,5.1,4.7,4.1]):
                h=y-2.4+j*1.55
                line(1.2,h,w,h+.2,1.32,ink)
                if j:line(2,h-.73,w-.1,h-.53,.28,'b5a7a0')
            if pinky:
                c.move_to(.2,y+1.5)
                c.curve_to(2,y+1,3,y+3.3,5,y+3.6)
                c.curve_to(6,y+3.9,7.4,y+3.2,7.6,y+4)
                c.curve_to(7.9,y+5.2,5.4,y+5.1,4.4,y+5)
                c.line_to(0,y+3);c.close_path();color(ink);c.fill()
        if u:
            line(-6,18,-4,22,4,ink);line(-4,22,1,14,3.7,ink)
            grip(14)
        line(-13,19,-9,34,5,ink);line(-9,34,0,24,4.3,ink)
        grip(24,not u)
        c.restore()
    c.restore()
def frame(t):
    c.save()
    end=ease(t,114.6,119.85)
    z=1.018+.14*ease(t,0,14)+.22*ease(t,40,74)-.26*ease(t,83,97)+1.09*end
    c.translate(180,320);c.scale(z,z);c.translate(-180+4*sin(.14*t)*(1-end),-320-102*end)
    c.set_source_surface(back);c.get_source().set_filter(ca.FILTER_BILINEAR);c.paint()
    line(0,106,360,141,1.3,'150f19')
    for i in range(5):
        x=24+i*78
        c.save();c.translate(x,106+x*35/360);c.rotate(.09+.045*sin(1.9*t+i))
        box(-28,2,56,41,'d47754');box(-26,4,52,36,'62222e')
        for j in range(6):
            h=7+(i*19+j*7)%17
            box(-26+j*8.6,40-h,8.8,h,'261226')
        dot(12,13,6,'ffac68');box(-2,-5,4,14,'100d18');c.restore()
    for u,v,d in dust:dot(56+(u+9*sin(t+v))%248,155+(v+t*6*d)%213,.74*d,'ffebaf',.58*d)
    glow(180,235,98,'ff8039',.3+.07*sin(t*2))
    for x in (46,314):
        for i in range(12):
            u=x+23*sin(i*4+t*.7);v=414+i*3.9
            line(u-8,v,u+6,v,.8,'ff9761',.23+.18*sin(i+t*3))
    draw(c,t,'A',106,378,1.35)
    draw(c,t,'B',249,378,1.35)
    box(48,378,264,4,'120f1b')
    light=.68*ease(t,101.4,101.85)+.32*ease(t,104.24,104.74)
    glow(180,413,126,'fff8cc',light*.86)
    box(103,382,154,99,'100f1c')
    box(105,384,150,93,'fff4d8',.09+light*.91)
    photo(180,386,1)
    box(110,386,140,88,'280e1a',.9*(1-light))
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
