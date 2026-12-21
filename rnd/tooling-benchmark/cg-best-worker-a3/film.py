"""One board. World coordinates measured in marker units. Run from this folder."""
import cairocffi as ca
import numpy as np
from math import *
import subprocess,sys
buf=np.zeros((1920,1080,4),np.uint8)
surf=ca.ImageSurface.create_for_data(buf,ca.FORMAT_RGB24,1080,1920)
c=ca.Context(surf)
c.set_line_cap(1);c.set_line_join(1)
K='202025';W='fffdf6';G='ffbd36';M='72bc94';B='a8d6ed';R='e3573f';D='78634b'
def ink(v,a=1):c.set_source_rgba(*(z/255 for z in bytes.fromhex(v)),a)
def f(t,a,b):return .5-.5*cos(pi*min(1,max(0,(t-a)/(b-a))))
def blend(a,b,u):return a+(b-a)*u
def move(a,b,u):return tuple(blend(x,y,u) for x,y in zip(a,b))
def loc(x,y,s=1,r=0):
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(r)
def end():c.restore()
def paint(fill,w):
    if fill:ink(fill);c.fill_preserve()
    if w:ink(K);c.set_line_width(w);c.stroke()
    else:c.new_path()
def box(x,y,w,h,col=W,l=5):
    c.rectangle(x,y,w,h);paint(col,l)
def o(x,y,w,h,col=W,l=4):
    loc(x,y);c.scale(w,h);c.arc(0,0,1,0,2*pi);end();paint(col,l)
def line(pts,w=5,col=K):
    c.move_to(*pts[0])
    for p in pts[1:]:c.line_to(*p)
    ink(col);c.set_line_width(w);c.stroke()
def poly(pts,col,l=4):
    c.move_to(*pts[0])
    for p in pts[1:]:c.line_to(*p)
    c.close_path();paint(col,l)
def label(x,y,txt,size,col=K):
    c.select_font_face('Liberation Sans',0,1);c.set_font_size(size)
    ink(col);c.move_to(x-c.text_extents(txt)[4]/2,y);c.show_text(txt)
def marker(x,y,s):
    loc(x,y,s,-.82)
    poly([(-3,0),(3,0),(16,48),(-16,48)],K)
    box(-17,35,34,193,K)
    box(-16,57,32,134,'f7f5ee',2)
    box(-16,62,32,10,R,0);box(-16,176,32,9,R,0)
    loc(0,124,1,pi/2);label(0,5,'DRY ERASE',16);end()
    line([(-10,196),(-10,218)],3,'747474');end()
def cash(x,y,s=1,r=0):
    loc(x,y,s,r)
    box(-45,-20,90,49,'57976f',4);box(-45,-23,90,39,'a2dfaa',4)
    box(-38,-17,76,27,None,1.5);box(-9,-23,18,51,'ffdf8b',2)
    label(24,4,'$',22);end()
def hand(p,q,coat=K,w=14):
    h=((p[0]+q[0])/2-6,max(p[1],q[1])+12)
    line([p,h,q],w+5)
    if coat!=K:line([p,h,q],w,coat)
    o(*q,13,12,W,4)
def desk(x,y,w):
    box(x+12,y+10,w-24,108,'eee1c4')
    box(x+24,y+33,w-48,66,W,3)
    box(x,y,w,20,'f6cb82')
def key(x,y,s=1,r=0):
    loc(x,y,s,r);o(0,0,12,12,None,4)
    poly([(-5,32),(5,32),(5,71),(-6,78),(-6,65),(-2,61),(-6,56)],G,3)
    box(-16,10,32,37,K,3)
    box(-11,19,22,15,'929aa5',1)
    poly([(-10,30),(-9,25),(-6,24),(-4,20),(4,20),(6,24),(9,25),(10,30)],W,1)
    for j in (-6,6):o(j,30,2,2,K,0)
    end()
def portrait(x,y,kind,t,s=1,age=0,mood=1,tilt=0):
    loc(x,y,s,tilt)
    o(0,0,68,67,W,6)
    o(-65,8,9,13,W,4);o(65,8,9,13,W,4)
    if kind=='boss':
        poly([(-64,-8),(-68,-49),(-32,-78),(24,-83),(67,-56),(65,-5),(52,-34),(-48,-36)],K)
        for k in range(3):line([(-50+k*16,-47),(-30+k*16,-65)],3,'76777d')
    if kind=='manager':
        poly([(-63,-17),(-66,-53),(-27,-70),(-41,-89),(26,-78),(63,-54),(67,-5),(43,-42),(-45,-35)],K)
        for i in [-1,1]:o(i*27,5,23,20,None,4)
        line([(-4,3),(4,3)],4)
    if kind=='worker':
        hair='%02x%02x%02x'%tuple(int(blend(a,b,age)) for a,b in [(42,203),(39,209),(40,211)])
        poly([(-65,-6),(-73,-41),(-59,-57),(-73,-67),(-26,-69),(-10,-87),(2,-76),(46,-71),(71,-38),(63,-5),(47,-32),(10,-42),(-21,-28),(-48,-41)],hair)
        for i in range(3):line([(16+i*10,-66),(27+i*10,-52)],2,'92959b')
        if age>.01:
            loc(0,25,1);c.scale(1,age)
            poly([(-63,-16),(-41,22),(0,29),(43,18),(63,-16),(52,32),(11,54),(-28,50),(-58,29)],hair,3)
            for i in [-1,1]:
                line([(i*30,-3),(i*45,-7)],2)
                line([(i*45,0),(i*52,2)],2)
                line([(i*9,-45),(i*25,-44)],1.7)
            end()
    blink=1-.93*max(0,cos(2.3*t+(.4 if kind=='worker' else 2)))**120
    for j in [-1,1]:
        xx=j*25
        o(xx-4+age*9,7+6*age,5.5,(11-5*age)*blink,K,0)
        line([(xx-j*12,-11+8*mood),(xx+j*12,-12-6*mood)],5)
        if age>.5:line([(xx-10,19),(xx+6,21)],2)
        u=f(t,18.26+(j+1)*.09,19.18)
        if kind=='worker' and u>0:
            line([(xx+5,16),(xx+4,16+36*u)],4,'60bde1')
            o(xx+4,16+36*u,5*u,7*u,'71d3fb',1)
    c.move_to(-17,36);c.curve_to(-5,36+15*mood,9,36+15*mood,19,34);paint(None,4)
    end()
def torso(x,y,kind,coat):
    poly([(x-54,y+5),(x-44,y-104),(x,y-121),(x+44,y-104),(x+53,y+5)],coat)
    if kind!='worker':
        poly([(x-28,y-115),(x+27,y-115),(x,y-47)],W,3)
        poly([(x-6,y-101),(x+6,y-101),(x+9,y-72),(x,y-52),(x-9,y-72)],R,2)
    else:
        line([(x-20,y-112),(x,y-95),(x+20,y-112)],4)
        box(x+15,y-62,21,22,None,2)
def window(t):
    x=38;y=444
    box(x,y,263,556,W,7)
    c.save();c.rectangle(x+6,y+6,251,544);c.clip()
    stage=sum(t>=z for z in (8.46,9.03,9.67))
    box(x,y,263,556,[B,'76869f','cfe3e7','ffb274'][stage],0)
    o(160,540+195*f(t,9.67,10.5),58,58,'ffdf70',0)
    for i in range(7):
        h=80+74*(i%3)
        box(34+i*42,977-h,47,h+35,'839caa',3)
        for j in range(3):box(45+42*i,992-h+27*j,11,13,W,0)
    if stage in (1,2):
        for i in range(75):
            a=45+(i*43)%255;b=445+(i*97+t*(580 if stage==1 else 178))%560
            if stage==1:line([(a,b),(a-10,b+30)],4,W)
            else:o(a,b,5,5,W,0)
    line([(134,444),(134,1000)],9);line([(38,687),(301,687)],9)
    end()
def photo(t):
    u=f(t,15.66,16.62)
    x=blend(565,478,u);y=blend(1138,1086,u)
    loc(x,y,1,.08-.12*u)
    c.scale(.035+.965*abs(cos(pi*u)),1)
    box(-51,-51,102,102,'bb7740',4);box(-43,-43,86,86,'8f592f',2)
    if u<.5:
        poly([(-8,-18),(8,-18),(19,39),(-17,39)],'be884e',2)
    else:
        box(-43,-43,86,86,'ffdda0',2)
        for a,b,s,hue in [(0,-19,1,R),(-26,10,.68,B),(0,16,.72,M),(26,9,.68,'f5a752')]:
            loc(a,b,s)
            o(0,20,18,13,hue,2)
            if s==1:o(0,1,20,21,K,1)
            o(0,0,15,15,W,1.8)
            for j in [-5,5]:o(j,-1,1.5,2,K,0)
            line([(-5,5),(0,8),(5,5)],1.5);end()
        wipe=f(t,16.75,17.49)
        c.save();c.rectangle(-43+86*wipe,-43,86*(1-wipe),86);c.clip()
        box(-43,-43,86,86,'b8a891',0)
        for i in range(120):o((i*41)%86-43,(i*i*11)%86-43,1.35,1.35,'dfd4bf',0)
        end()
    end()
    if u>0:
        hand((426,1130),move((329,1161),(x-47*abs(cos(pi*u)),y+29),f(t,15.66,15.91)))
        q=pulse(t,16.43,17.88,.3)
        hand((356,1120),move((356,1160),(x-45+92*f(t,16.75,17.49),y-5),q))
def pulse(t,a,b,d):return f(t,a,a+d)-f(t,b-d,b)
def cup(x,y):
    loc(x,y)
    for j in [-1,1]:o(36*j,-69,13,19,G,4)
    poly([(-38,-95),(38,-95),(29,-55),(6,-36),(6,-24),(-6,-24),(-6,-36),(-29,-55)],G,4)
    box(-39,-36,78,36,K,2)
    label(0,-21,'BEST',15,G);label(0,-5,'WORKER',14,W)
    line([(-25,-85),(-20,-64)],4,W);end()
# Camera glides between stations on the same office drawing.
keys=[(0,475,838,1.02),(1.2,475,820,1.02),(2,650,658,1.58),(2.4,650,660,1.58),(3.6,477,1060,1.68),(4,477,1060,1.68),(5,395,1080,2.9),(5.76,395,1080,2.9),(6.68,474,802,1.03),(7.43,474,802,1.03),(8.39,304,1034,1.86),(9.87,304,1034,1.86),(10.8,695,455,1.96),(11.28,695,455,1.96),(11.89,749,455,2.59),(12.28,749,455,2.59),(13.44,532,1026,1.53),(14.13,532,1026,1.53),(15.19,451,1103,3.1),(15.7,451,1103,3.1),(16.7,463,1100,4.25),(17.53,463,1100,4.25),(18.65,420,1057,3.66),(20,420,1057,3.66)]
def scene(t):
    t=min(t,19.2)
    a,b=next((a,b) for a,b in zip(keys,keys[1:]) if a[0]<=t<=b[0])
    X,Y,z=move(a[1:],b[1:],f(t,a[0],b[0]))
    ink('fffdf6');c.paint()
    loc(495,842,z);c.translate(-X,-Y)
    window(t)
    # Belt carries money from the keyboard to the executive.
    p=(206,1097);q=(498,446)
    line([p,q],80);line([p,q],70,'e6e5df')
    for j in range(16):
        mt=min(10.44,t)
        u=((j+mt*5+max(0,mt-5.7)*7)%16)/16
        x,y=move(p,q,u)
        line([(x-26,y-12),(x+26,y+12)],3,'87888b')
    for j in range(12):
        if j%3 and t<5.84+j*.048:continue
        mt=min(10.44,t)
        u=((j+mt*4+max(0,mt-5.7)*7)%12)/12
        cash(*move(p,q,u),.87,.39)
    for a1,b1,stop,x,y,txt in [(0,.62,1.39,319,217,'THE BOSS'),(4.84,5.44,6.24,411,882,'HARDER'),(8.08,8.7,9.86,433,867,'YEARS')]:
        if not a1<=t<stop:continue
        u=f(t,a1,b1)
        length=len(txt)*22
        left=x-length/2
        wipe=f(t,stop-.29,stop)
        c.save();c.rectangle(left-9+(length+22)*wipe,y-39,length+22,61);c.clip()
        box(left-8,y-37,length+16,57,W,0)
        # The nib follows the underline while complete letters appear.
        pos=left+u*length
        for j,ch in enumerate(txt):
            if j<len(txt)*u:label(left+11+22*j,y,ch,31)
        line([(left,y+11),(pos,y+11)],5,R)
        c.restore()
        if t<b1+.12:
            v=f(t,b1,b1+.12)
            marker(pos+480*v,y+11+105*v,.64)
        if wipe>0:
            loc(left-22+(length+46)*wipe,y-9,1,-.09)
            box(-22,-31,44,65,K,2);box(-18,-30,34,55,'7396ab',2)
            for k in range(3):line([(-9,-15+10*k),(7,-15+10*k)],2,W)
            end()
    # Executive and cash piles
    torso(629,461,'boss','343640')
    portrait(629,302,'boss',t,.92)
    desk(432,461,345)
    for j in range(min(int(t*3)+1,8)):
        cash(493+(j%2)*66,442-26*(j//2),.72,.045*sin(j))
    for j in range(2):
        if t>6.3+j*.47:
            x=503+j*83
            o(x,409,49,48,'94502c');box(x-37,356,74,17,D)
            cash(x,352+11*sin(14*t+j),.68,.1)
            label(x,427,'$',44,W)
    desk(622,807,275)
    # Manager steps out from behind desk and approaches the worker twice.
    walk=f(t,2.46,3.52)-f(t,4.05,4.94)
    rise=f(t,9.87,10.71)-f(t,12.21,13.68)
    second=f(t,12.21,13.68)-f(t,14.81,15.75)
    mx=759-115*walk+88*rise-133*second
    my=798+303*walk-284*rise+305*second
    stepping=abs(sin(pi*(walk+second+rise)))+.55*pulse(t,12.23,13.66,.21)
    my-=8*stepping*abs(sin(17*t))
    loc(mx,my)
    if walk+second+rise>.001:
        loc(0,0);c.scale(1,min(1,(walk+second+rise)*5))
        for j in [-1,1]:
            x=j*(26+29*stepping*sin(17*t))
            line([(0,-12),(x,84)],18);o(x-8,85,21,8,K,1)
        end()
    torso(0,0,'manager','79869a');portrait(0,-162,'manager',t,.87,0,1,.09)
    if t>=12.62:key(36,-13,.71,.15*sin(t*18))
    end()
    if walk+second+rise<.015:desk(622,807,275)
    clap=pulse(t,10.5,11.23,.13)
    give=f(t,11.21,11.62)-f(t,11.76,12.24)
    tosses=[(1.3,1.93,2.29),(6.68,7.13,7.48)]
    target=(mx-59,my-38)
    bh=(684,432)
    mh=(mx-54,my-39)
    for start,catch,hide in tosses:
        if start-.3<t<hide:
            u=f(t,start,catch);v=f(t,catch,hide)
            x,y=move((550,408),(699,725),u)
            y-=155*sin(pi*u)
            x,y=move((x,y),(746,840),v)
            bh=move(bh,(x,y),pulse(t,start-.3,start+.21,.17))
            mh=move(mh,(x,y),pulse(t,catch-.16,hide+.1,.12))
            if v>0:box(674,829,163,43,D,4)
            cash(x,y,1.08,.3*sin(pi*u))
    pack=pulse(t,6.25,7.73,.35)
    hand((591,380),move((557,412-48*pack*abs(sin(13*t))),(621,415),clap),'343640')
    bh=move(bh,(636+35*abs(sin(23*t)),415),clap)
    bh=move(bh,(712,417),give)
    hand((667,380),bh,'343640')
    if t<12.62 and t>=11.2:
        kx,ky=move((712,417),(mx+36,my-13),f(t,12.14,12.62))
        key(kx,ky,1.09,-.16)
        mh=move(mh,(kx,ky),f(t,11.27,11.62))
        if 11.6<t<12.14:
            for j in range(3):
                ang=-.7+j*.58
                line([(761,442+26*ang),(779,442+52*ang)],3,G)
    if 12.62<=t<12.96:mh=move((mx+36,my-13),mh,f(t,12.62,12.96))
    if walk>.55:mh=move(mh,(452,1090),pulse(t,3.24,4.31,.32))
    if t>=12.62 and t<13.8:
        cx=blend(mx-73,473,f(t,13.24,13.77))
        cy=blend(my-2,1190,(max(0,(t-13.24)/.56))**2)
        cup(cx,cy);mh=move(mh,(cx+29,cy-42),f(t,12.62,12.88))
    if 13.8<=t<14.34:mh=move((502,1148),mh,f(t,13.8,14.34))
    applause=pulse(t,14.1,14.85,.19)
    mh=move(mh,(mx-35,my-66),applause)
    behind=pulse(t,4.05,4.91,.18)
    hand((mx-39,my-89),move(mh,(mx+55,my-32),behind),W)
    hand((mx+39,my-89),move((mx+50,my-24),(mx-10+35*abs(sin(t*22)),my-66),applause),W)
    # The same worker, desk, money and frame persist through every camera move.
    age=f(t,8.33,10.13)
    speed=25*t+max(t-5.72,0)*18
    typing=1-pulse(t,3.4,5.87,.4)-f(t,10.12,10.55)
    lean=typing*(7+12*f(t,5.6,6.1))+age*9
    torso(390,1190,'worker',B)
    mood=.42-1.42*f(t,3.31,4.05)+1.7*pulse(t,5.32,8.95,.53)
    portrait(390-lean,1024+age*16+typing*3*sin(speed), 'worker',t,1,age,mood,-.14*typing+.23*f(t,15.43,16.71))
    desk(106,1190,578)
    box(245,1174,108,13,'bcc2c7')
    if t<=15.66:
        for j in [-1,1]:
            hand((390+j*38,1108),(305+j*24,1161+typing*10*sin(speed+j)),B)
    box(183,1153,50,35,K)
    box(132,1045,131,120,'444851',7)
    box(142,1055,111,92,'d5edf3',2)
    for j in range(4):line([(155,1074+j*17),(200+30*sin(j+t*3),1074+j*17)],4)

    for j in range(2):
        if t>3.45+.26*j:
            u=f(t,3.45+.26*j,3.77+.26*j)
            o(420-33*j+(32+33*j)*(1-u),1092+89*u-8*abs(sin(8*pi*u))*(1-u),14,6,G,3)
    if t>=13.8:cup(473,1190)
    photo(t)
    end()
    surf.flush()
if len(sys.argv)>1:
    for i in sys.argv[1:]:
        scene(float(i));surf.write_to_png('still'+i+'.png')
else:
    cmd='ffmpeg -v error -y -f rawvideo -pix_fmt bgr0 -s 1080x1920 -r 60 -i - -i master.m4a -vf scale=out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -threads 3 -preset fast -crf 15 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -c:a copy -movflags +faststart cg-best-worker-a3.mp4'
    enc=subprocess.Popen(cmd.split(),stdin=subprocess.PIPE)
    for i in range(1200):
        scene(i/60);enc.stdin.write(buf)
    enc.stdin.close();assert enc.wait()==0
