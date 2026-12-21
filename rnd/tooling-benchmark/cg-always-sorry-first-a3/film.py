"""Render from the scene folder with python3 film.py FILE.mp4 or python3 film.py frame.png SECONDS."""
from math import *
from functools import lru_cache
import json,sys,subprocess as sp
import numpy as np
import cairocffi as ca
from PIL import Image,ImageDraw,ImageFont
W,H=1080,1920
lines,times,energy=[json.load(open(n+'.json')) for n in ('dialogue','timing','mouth')]
def color(h):
    return tuple(bytes.fromhex(h)[j]/255 for j in range(3))
def ink(h,a=1): c.set_source_rgba(*color(h),a)
def oval(x,y,w,h,col=None,a=1):
    c.save();c.translate(x,y);c.scale(w,h);c.arc(0,0,1,0,2*pi);c.restore()
    if col: ink(col,a)
    c.fill()
def curve(p,q,r,s,col,width,a=1):
    ink(col,a);c.set_line_width(width);c.move_to(*p);c.curve_to(*q,*r,*s);c.stroke()
def fade(t):return .5-.5*cos(pi*max(0,min(1,t)))
def pulse(t,a,b,k=.6):return fade((t-a)/k)*fade((b-t)/k)
def room():
    rng=np.random.default_rng(38)
    y,x=np.mgrid[:H,:W].astype('f')
    x-=520
    def texture(n):
        return np.array(Image.fromarray(rng.normal(size=(H//n,W//n)).astype('f')).resize((W,H),Image.Resampling.BICUBIC))
    dust=texture(2)*1.3+texture(6)*1.1+texture(40)*1.9+texture(118)*1.6
    # Soft plaster and pool of light
    radius=np.hypot(x*.85,y-752)
    glow=np.exp(-(radius/580)**2)
    cone=np.clip(.5+((y-328)*.52+62-abs(x))/(100+.27*np.maximum(0,y-300)),0,1)**1.4
    cone*=np.clip((y-325)/18,0,1)*np.exp(-np.maximum(0,y-330)/585)
    floor=np.exp(-((y-1100)/109)**2-(x/420)**2)
    bulb=np.exp(-(np.hypot(x,y-330)/155)**1.45)
    rgb=np.array([10,12,18])+glow[:,:,None]*[67,55,44]+cone[:,:,None]*[192,139,79]+floor[:,:,None]*[83,61,38]+bulb[:,:,None]*[148,108,65]
    rgb[:526]*=[1.18,.63,.68]
    tile=(y>=529)&(y<1090)
    rgb[tile]*=[1.23,1.29,1.2]
    rgb[tile&(((y-529)%83<4)|((x+10)%132<4))]*=.52
    rgb*=1-.63*np.clip((y-1080)/180,0,1)[:,:,None]
    rgb+=dust[:,:,None]*(.2+glow[:,:,None])
    for pos in (-240,240):
        rgb*=1-.63*np.exp(-((y-1114)/19)**2-((x-pos)/128)**2)[:,:,None]
    bg=np.zeros((H,W,4),np.uint8)
    bg[:,:,:3]=np.clip(rgb[:,:,::-1],0,255)
    return bg
bg=room()
buf=bg.copy()
surf=ca.ImageSurface.create_for_data(buf,ca.FORMAT_RGB24,W,H)
c=ca.Context(surf);c.set_line_cap(ca.LINE_CAP_ROUND)
def box(x,y,w,h,col,a=1):
    ink(col,a);c.rectangle(x,y,w,h);c.fill()
def rod(x,y,x2,y2,col,width):
    curve((x,y),(x,y),(x2,y2),(x2,y2),col,width)
def brass(x,y,w,h,colors):
    g=ca.LinearGradient(x,y,x+w,y+h)
    for i,v in enumerate(colors):g.add_color_stop_rgb(i/(len(colors)-1),*color(v))
    c.set_source(g);c.rectangle(x,y,w,h);c.fill()
for xx in [50,92,1027]:
    brass(xx,0,28,922,['120f11','544032','231819','151317'])
    for yy in [118,378,575]:box(xx-5,yy,38,23,'201717');box(xx-5,yy,38,3,'584439')
for yy in [118,152]:
    rod(0,yy,1080,yy,'140e0e',20);rod(0,yy-5,1080,yy-5,'48332b',4)
box(0,515,1080,14,'271916')
box(0,516,1080,3,'876546')
# Cast iron fan on the filing cabinet
box(884,604,215,550,'242220')
for y0 in range(611,1100,108):
    box(891,y0,182,103,'393631');box(963,y0+22,42,13,'171618');box(966,y0+21,37,4,'917655')
oval(964,596,64,9,'161514');rod(964,590,964,519,'201d1a',17)
oval(964,496,89,89,'141415')
for j in range(4):
    c.save();c.translate(964,496);c.rotate(j*pi/2);oval(38,-12,39,21,'544738');c.restore()
for radius in (24,43,62,82,90):
    ink('83705a',.68);c.arc(964,496,radius,0,2*pi);c.set_line_width(3);c.stroke()
for j in range(20):rod(964,496,964+88*cos(j*pi/10),496+88*sin(j*pi/10),'292320',2)
oval(964,496,15,15,'96754e')
box(339,396,362,102,'180d0a',.8)
brass(344,391,352,96,['6c431e','f0cb77','ad7132','f9de95','81501e'])
ink('593517');c.rectangle(351,398,338,82);c.set_line_width(2);c.stroke()
for xx in [361,679]:
    for yy in [408,470]:oval(xx,yy,4,4,'442915')
c.select_font_face('Liberation Serif',ca.FONT_SLANT_NORMAL,ca.FONT_WEIGHT_BOLD)
c.set_font_size(57);ink('30190e');c.move_to(520-c.text_extents('CoachFlow')[4]/2,457);c.show_text('CoachFlow')
for xx in [102,837]:
    box(xx,808,83,249,'191516');box(xx+8,810,5,236,'483630')
    box(xx if xx==102 else 707,990,227,63,'211716');box(xx+17,1052,20,300,'151214')
    box(xx+136,1052,20,300,'151214')
curve((520,-5),(520,50),(520,150),(520,218),'100f10',7)
oval(520,327,47,34,'ffdc8c')
oval(520,325,41,32,'fff6cc')
oval(520,226,23,29,'171516')
g=ca.LinearGradient(414,0,626,0)
for v,h in [(0,'151417'),(.32,'517055'),(.49,'224334'),(1,'100f12')]:g.add_color_stop_rgb(v,*color(h))
c.set_source(g);c.move_to(407,326);c.curve_to(453,293,450,228,520,221);c.curve_to(589,228,589,291,633,326);c.fill()
curve((409,326),(478,320),(562,320),(631,326),'ffda90',6)
surf.flush();bg[:]=buf
font=ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',53)
phrases=[]
for i,(l,m) in enumerate(zip(lines,times)):
    words=l['words'].split()
    # Split on speech boundaries before balancing each card
    groups=[]
    start=0
    while font.getlength(' '.join(words[start:]))>1190 or len(words)-start>10:
        choices=[j for j in range(start+3,min(start+11,len(words)-1)) if font.getlength(' '.join(words[start:j]))<1170]
        cut=max(choices,key=lambda j: (4 if words[j-1][-1] in '.!?,;' else 0)-abs(j-start-7))
        groups.append(cut);start=cut
    if i==17:groups=[5,14]
    for a,b in zip([0]+groups,groups+[len(words)]):
        group=words[a:b]
        def width(w):return font.getlength(' '.join(w))
        rows=[group]
        if width(group)>695:
            k=min(range(1,len(group)),key=lambda j:max(width(group[:j]),width(group[j:])))
            rows=[group[:k],group[k:]]
        assert max(map(width,rows))<=735,(i,rows)
        phrases.append((m['times'][a]-.05,rows,m['times'][a:b]))
@lru_cache(None)
def card(p,n):
    _,rows,_=phrases[p]
    img=Image.new('RGBA',(760,150));draw=ImageDraw.Draw(img)
    j=0
    for r,row in enumerate(rows):
        x=380-font.getlength(' '.join(row))/2
        for word in row:
            draw.text((x,13+63*r),word,font=font,fill='#ffffff' if j==n else '#949399',stroke_width=2,stroke_fill='#101014')
            x+=font.getlength(word+' ');j+=1
    data=bytearray(img.tobytes('raw','BGRA'))
    return ca.ImageSurface.create_for_data(data,ca.FORMAT_ARGB32,760,150)
def actor(t,left,amp):
    c.save();c.translate(273 if left else 767,1115);c.scale(1 if left else -1,1)
    breath=sin(2*pi*t/4.7+(0 if left else 2))
    low=pulse(t,12,18)+pulse(t,40,50)+pulse(t,72,78)+pulse(t,99.6,103) if left else 0
    reach=(pulse(t,0,3)+pulse(t,20,23)+pulse(t,41,44)+pulse(t,65,67)+pulse(t,69.5,73)+pulse(t,95,99)) if left else pulse(t,16,20)+pulse(t,29,34)+pulse(t,57,61)+pulse(t,74.6,77)+pulse(t,84,89)+pulse(t,100,101.7)
    lean=6*sin(.87*t)+12*low+6*reach
    sx,sy=lean,-295+breath*3+low*16
    body='393940' if left else '101015'
    edge='121218' if left else '09090b'
    def limb(points,w,base=body):
        curve(*points,edge,w+5);curve(*points,base,w)
    for s in [-1,1]:
        limb([(0,-147),(131+17*s,-147),(90+17*s,-141),(92+17*s,175)],29)
        oval(108+17*s,178,32,12,edge)
        oval(108+17*s,176,29,9,body)
    if left:limb([(sx,sy),(sx-70,sy+38),(-57,-179),(-41,-130)],23, '27272f' if left else edge)
    limb([(sx,sy-33),(sx-10,-255),(-4,-178),(0,-144)],48)
    curve((sx+19,sy),(sx+18,-246),(18,-199),(20,-156),'eabe80',3,.35)
    handx=45+reach*101+low*13
    handy=-131-125*reach+breath*4+amp*reach*5
    if not left and not reach:handx,handy=30,-92
    if left:limb([(sx+8,sy),(sx+54,sy+82),(42+53*reach,-171-28*reach),(handx,handy)],24)
    c.save();c.translate(handx,handy);c.rotate(reach*-1.96)
    if left:oval(0,3,15,21,edge);oval(0,3,13,19,body)
    if reach>.01:curve((5,0),(11,3),(12,8),(14*reach+6,10),body,9)
    c.restore()
    nod=.017*sin(2.18*t)+.13*low+(.045 if left else -.04)+.025*sin(4*t)*amp
    c.translate(sx+12,-429+breath*4+low*20);c.rotate(nod)
    oval(0,0,143,148,edge)
    g=ca.RadialGradient(84,-106,4,22,-18,172)
    for u,h in [(0,'8b8172' if left else '39322b'),(.46,'575457' if left else '19181a'),(1,'303038' if left else '08090c')]:g.add_color_stop_rgb(u,*color(h))
    c.set_source(g);oval(0,0,139,144)
    curve((-43,-137),(42,-162),(124,-110),(137,-22),'ffdb9d',3,.74)
    blink=1-.97*max([pulse(t,z,z+.21,.098) for z in ([3.9,9.7,15,22.8,28.6,34,40,47,53,58,64,71,75,80,86,92.8,99,105,113,121,127,132,138,144] if left else [2.4,6.9,12,17,24,30,37.7,43,49,56,61,68,74,82,88,93,98,103,108,117,125,134,139,143])])
    for ex,w in [(12,32),(93,24)]:
        ey=8+low*8
        h=(47 if left else 33)*blink
        c.save();c.translate(ex,ey);c.scale(1,blink)

        c.save();c.scale(w,47 if left else 39);c.arc(0,0,1,0,2*pi);c.restore();c.clip()
        ink('fff4dd');c.rectangle(-40,-50 if left else -17,80,107);c.fill()
        gaze=10-16*low+2*sin(t*1.7)
        oval(gaze,4+18*low,13,22,'151218');oval(gaze+4,-4+18*low,4,5,'ffffff')
        c.restore()
        slope=(-12 if ex==12 else 9) if left else -2
        curve((ex-w,-50-slope),(ex-7,-54),(ex+9,-55),(ex+w,-50+slope),'18151a' if left else '645648',6)
    smile=fade((t-104)/4)
    curve((32,81),(41,70+smile*19),(63,69+smile*20),(71,78),'09090e' if left else '9b8777',5)
    if amp>.03:
        oval(52,76+amp*6+smile*6,15+4*amp,2+amp*11,'100e11' if left else 'c4a992')
    if left:
        for onset in [48.9]:
            u=t-onset
            if 0<u<2.7:
                yy=54+low*8+12*u*u
                xx=6-7*sin(2*u)
                opacity=pulse(u,0,2.7,.32)
                curve((7,54+low*8),(-2,67),(xx,yy-6),(xx,yy),'aadbea',4,.48*opacity)
                oval(xx,yy,7,11,'a8d9e7',.91*opacity);oval(xx+2,yy-3,2,4,'ffffff',opacity)
    c.restore()
def desk(t):
    for xx in [313,696]:box(xx,990,32,447,'201618');box(xx,990,6,447,'543221')
    box(293,974,454,98,'321e16');box(285,950,470,51,'53331e')
    brass(285,945,470,36,['513425','bd8952','885435','392318'])
    box(285,980,470,4,'ce9861',.7)
    for j in range(63):
        x=290+j*71%408;y=947+j*13%47
        box(x,y,5+j%31,1,'2c1d1b',.34)
    box(375,944,169,17,'7b4a25');box(378,946,157,9,'ede0bd');box(371,943,170,4,'cb9955')
    box(388,938,48,6,'dba865')
    # Desk phone
    box(425,929,92,12,'161518');box(428,930,86,2,'837f75')
    lift=pulse(t,5.89,8.04,.79)+pulse(t,34.18,36.33,.79)
    x=600+(70-6*sin(.87*t))*lift;y=897+(-151+4*sin(2*pi*t/4.7+2))*lift
    c.save();c.translate(x,y);c.rotate(lift*.36)
    ink('b79971');c.arc(38,25,18,0,2*pi);c.set_line_width(10);c.stroke()
    brass(-36,0,72,61,['927456','f8dfb2','b69973','786049'])
    oval(0,60,36,5,'aa8966');oval(0,0,36,6,'f6dfbb');oval(0,0,31,4,'473324')
    c.restore()
    grip=pulse(t,5.57,8.36,.32)+pulse(t,33.86,36.65,.32)
    offer=pulse(t,16,20)+pulse(t,29,34)+pulse(t,57,61)+pulse(t,74.6,77)+pulse(t,84,89)+pulse(t,100,101.7)
    hx=719+(x+34-719)*grip-145*offer;hy=1010+(y+33-1010)*grip-169*offer
    for width,col in [(31,'080809'),(24,'161519')]:
        curve((756,824),(805,1011-115*offer),(794-150*offer,hy+53),(hx,hy),col,width)
    oval(hx,hy,18,20,'161519')
def frame(f):
    surf.flush();buf[:]=bg;surf.mark_dirty()
    t=f/60
    for j in range(30):
        oval(520+sin(j*76+0.18*t)*245,380+((j*57+7*t)%683),1.8,1.8,'ffe8b7',.18+.1*sin(t+j))
    i=max([0]+[j for j,m in enumerate(times) if m['start']<=t])
    # The shadow mirrors the speaker at the reveal.
    shadow=fade((t-98)/2)
    if shadow:
        oval(530,1153,300,31,"100e11",.84*shadow)
        oval(678,1153,99,39,"100e11",.85*shadow)
    for left in [True,False]:actor(t,left,energy[f] if left==(i%2==0) else 0)
    desk(t)
    p=max([0]+[j for j,v in enumerate(phrases) if v[0]<=t])
    n=max(0,sum(z<=t+.015 for z in phrases[p][2])-1)
    c.set_source_surface(card(p,n),113,1220);c.paint();surf.flush()
if len(sys.argv)>2:
    frame(round(float(sys.argv[2])*60));surf.write_to_png(sys.argv[1])
else:
    enc=sp.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr0 -s 1080x1920 -r 60 -i - -i master.m4a -vf scale=out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -threads 3 -preset veryfast -crf 16 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -c:a copy -movflags +faststart'.split()+[sys.argv[1]],stdin=sp.PIPE)
    for f in range(6600):
        frame(f);enc.stdin.write(buf)
    enc.stdin.close();assert enc.wait()==0
