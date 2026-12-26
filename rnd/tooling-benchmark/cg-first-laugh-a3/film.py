"""The First Laugh. Coordinates in a 360 by 640 aperture."""
import sys,random,subprocess
from math import sin,cos,pi
import cairocffi as ca
from PIL import Image
import numpy as np
length=120
count=7200
scene="Drive-in at dusk"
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
    grad(0,382,['080e27','1a3860','77668a','f19a76','ffcd87','483950'])
    for i in range(210):
        dot(rng.random()*360,rng.random()*189,rng.uniform(.25,.8),'ffe8b7',rng.uniform(.3,.9))
    glow(272,83,64,'9bdeff',.4);dot(272,83,13,'fff7d2');dot(267,79,12,'20385b')
    for i,col in enumerate(['805671','554969','3d3756']):
        for x in range(360):
            y=240+28*i+16*sin(.023*x+i)+9*sin(.062*x-i)+rng.random()*4
            box(x,y,1,365-y,col)
    for j in range(74):
        x=rng.randrange(360);y=rng.randrange(283,324)
        box(x,y,2,60,'262743')
        for h in range(3):
            c.move_to(x+1,y-9+h*6);c.line_to(x-5-h,y+7+h*6);c.line_to(x+7+h,y+7+h*6);color('24233f');c.fill()
    grad(315,65,['423449','74535e','2b2138'])
    for i in range(5):
        for j in range(11):
            x=180+(j-5)*(24+i*7);y=318+i*i*3
            box(x,y-6-i,1,7+i,'1c2035');box(x-1,y-7-i,3+i,3+i,'282235')
            box(x-1,y-7-i,3+i,.7,'ffae65')
    for x in [95,265]:
        box(x,225,4,88,'241e34')
        line(x,233,x+(23 if x<180 else -23),294,2,'292339')
    box(72,121,216,120,'161931');box(74,123,212,116,'786777')
    box(76,125,208,112,'30304a')
    line(76,238,284,238,1,'ffce82')
    for x in [10,335]:
        box(x,0,15,378,'0d1224');box(x+7,0,1,378,'685167')
    for i in range(17):
        x=i*22;y=26+50*sin(pi*x/360)
        line(x,y,x+22,26+50*sin(pi*(x+22)/360),1,'0d1528')
        box(x-1,y,2,7,'121425');dot(x,y+8,2.2,'ffda8b');glow(x,y+8,16,'ff944d',.7)
    grad(378,262,['6e4244','251c33','090f22','060d1c'])
    for y in [388,412,445,490,548]:box(0,y,360,1,'100f22')
    box(74,393,212,97,'101025');box(76,395,208,91,'493344')
    box(78,396,204,88,'211e33')
    for x in [89,270]:
        for y in [404,476]:dot(x,y,1.5,'a07159')
    for x in [171,189]:
        box(x-2,408,4,63,'0a0b18')
    for y in range(418,464,6):box(176,y,8,2,'825059')
from actors import draw
def ease(t,a,b):return .5-.5*cos(pi*max(0,min(1,(t-a)/(b-a))))
def oval(x,y,w,h,col):
    c.save();c.translate(x,y);c.scale(w,h);dot(0,0,1,col);c.restore()
def movie(t):
    c.save();c.rectangle(76,125,208,112);c.clip()
    grad(125,112,['67c2ce','ffe2a7','efb87d'])
    dot(241,153,14,'fff7d1')
    box(76,186,208,21,'368ea4');box(76,207,208,30,'facf8e')
    for i in range(16):
        x=80+(i*37+8*t)%196
        line(x,189+i%5*4,x+10,189+i%5*4,.9,'f9ebbd',.62)
    for i in range(3):
        x=124+15*i+5*(t-104);y=149+sin(t+i)*4+i*4
        for d in [-1,1]:line(x,y,x+5*d,y+3*sin(6*t+i),1.2,'243549')
    # Falling brim, gust, pursuit and catch at the dog's moving muzzle.
    drop=ease(t,104.6,105.22);wind=ease(t,105.65,107.9)
    run=ease(t,106.12,108.42);jump=sin(pi*ease(t,107.3,108.5))
    stride=sin(16*t)*sin(pi*run)
    x=110+115*run;y=211-39*jump-3*abs(stride)
    oval(x,225,22-6*jump,2.5,'cc925a')
    c.save();c.translate(x,y);c.set_line_cap(ca.LINE_CAP_ROUND)
    ink='442f33'
    for j in [-1,1]:
        for k in [-1,1]:
            u=j*9;v=u+stride*8*k+7*j*jump
            line(u,1,v,12-4*jump,3.5,ink);line(v,12-4*jump,v+3,12-4*jump,3,ink)
    line(-12,-2,-20,-10+5*sin(11*t),4,ink)
    oval(0,0,15,7,ink);dot(13,-8,9,ink);oval(20,-5,6,4,'fff0cd')
    dot(25,-7,2,'171527');oval(7,-6+3*stride,4,8,'965038');dot(16,-10,1.4,'fff7ce')
    line(7,-2,16,1,2.6,'ef5241')
    c.restore()
    hx=135+10*drop+99*wind;hy=210+12*drop-17*wind-46*sin(pi*wind)
    catch=ease(t,107.54,107.9)
    hx+=(x+25-hx)*catch;hy+=(y-1-hy)*catch
    c.save();c.translate(hx,hy);c.rotate(-.3*(1-drop)+2*pi*wind+.26*catch)
    box(-8,-8,16,8,'db3d27');box(-8,-3,16,3,'91222d');oval(0,0,14,2,'ce302b');c.restore()
    c.restore()
def frame(t):
    c.save()
    push=ease(t,97,105)-ease(t,109,115)
    z=1.025+.12*ease(t,0,17)+.18*ease(t,36,69)-.21*ease(t,83,96)+.28*push
    c.translate(180,320);c.scale(z,z);c.translate(-180+3*sin(t*.12),-320+71*push)
    c.set_source_surface(back);c.get_source().set_filter(ca.FILTER_BILINEAR);c.paint()
    for i in range(32):dot(30+i*9,22+i*53%90,.8,'fffaca',.5+.43*sin(t*2+i))
    glow(180,302,115,'ffb868',.81)
    for i in range(22):
        dot(28+(i*47+3*t)%298,318+4*(i%5)+sin(t+i)*3,1,'ffdfa4',.6+.38*sin(t*2+i))
    light=ease(t,101.4,102.5)
    c.save();c.rectangle(76,125,208,112);c.clip()
    grad(125,112,['3a486b','9c7789','f1aa83'])
    glow(126,213,68,'ffd897',.78)
    for i in range(14):
        x=(i*43+t*(1+i%3))%323+20
        y=143+(i*31)%68
        c.save();c.translate(x,y);c.scale(1,.1)
        glow(0,0,55,'f9c4a9',.44);c.restore()
    for i in range(5):
        u=(t*11)%320+34-i*10;v=155+i*6+8*sin(t*.6-i*.23)
        for d in [-1,1]:
            c.move_to(u,v);c.rel_curve_to(2*d,-2,4*d,-1,6*d,4*sin(t*4+i))
            c.set_line_width(1.1);color('29304b',.84);c.stroke()
    for i in range(37):
        u=75+i*6;v=212+sin(i*.35)*8+sin(i*4)*4
        c.move_to(u+sin(1.4*t+i*.11)*1.7,v);c.line_to(u-9,241);c.line_to(u+9,241);color('48405a',.8);c.fill()
    for i in range(1,8):box(76+26*i,125,.6,112,'32283e',.15)
    c.restore()
    if light:
        c.save();c.push_group();movie(max(104.24,t));c.pop_group_to_source();c.paint_with_alpha(light);c.restore()
        c.move_to(180,375);c.line_to(76,237);c.line_to(284,237);c.close_path();color('fffacd',.19*light);c.fill()
        glow(180,348,65,'fffccd',.88*light)
    draw(c,t,'A',106,378,1.35)
    draw(c,t,'B',249,378,1.35)
    box(48,378,264,4,'120f1b')
    for x in [127,233]:
        c.save();c.translate(x,440);c.rotate(2.7*max(0,t-104.24))
        dot(0,0,38,'101320');dot(0,0,36,'aa7059');dot(0,0,34,'68485a')
        for i in range(6):
            c.rotate(pi/3);dot(0,22,8,'0e1120');dot(0,22,6,'19172a')
        dot(0,0,9,'151123');dot(0,0,4,'d9935a');c.restore()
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
