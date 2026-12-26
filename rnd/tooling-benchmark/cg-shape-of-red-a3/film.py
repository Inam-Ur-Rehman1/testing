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
    for u,v,k in [(-49,30,.55),(47,27,.59),(-29,39,.62),(30,37,.65),(0,28,1)]:
        c.save();c.translate(u,v);c.scale(k,k)
        c.arc(0,0,28,pi,2*pi);color('19151e');c.fill()
        line(1,-3,1,40,1.6,'0d1018')
        dot(-9,8,7,'25202a')
        line(-10,19,-10,(55-v+28)/k-9,17,'39313a' if u else 'f6e7d8')
        line(-13,20,-10,36,7,'27202c');line(-10,36,1,23,6,'27202c')
        dot(1,22,4,'16141c')
        if u==0:
            line(2,25,11,29,2.1,"16141c");dot(11,29,1.05,"16141c")
            for k in range(3):line(-1,19+k*2,5,19+k*2,1.6,"16141c")
            line(-14,15,-9,22,2,"685e60");line(-9,22,-5,15,2,"685e60")
        else:
            dot(1,15,4,"16141c");line(-6,28,1,15,5,"27202c")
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
