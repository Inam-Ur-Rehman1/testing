"""Render from the scene folder with python3 film.py FILE.mp4 or python3 film.py frame.png SECONDS."""
from math import *
from functools import lru_cache
import json,sys,subprocess as sp
import numpy as np
import cairocffi as ca
from PIL import Image,ImageDraw,ImageFont
W,H=1080,1920
from locked import script
lines=script('caption_text')
times,energy=[json.load(open(n+'.json')) for n in ('timing','mouth')]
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
    glow=np.exp(-((y-730)/420)**2-(x/740)**2)
    rgb=np.array([13.,19.,36.])+glow[:,:,None]*[125,119,146]
    for j in range(36):
        dx=x-rng.uniform(-520,530);dy=y-rng.uniform(520,940)
        r=rng.uniform(8,48)
        rgb+=np.exp(-((dx*dx+dy*dy)/r**2)**3)[:,:,None]*rng.choice([[65,44,9],[28,50,69],[81,12,18]])
    rgb*=1-.68*np.clip((y-955)/180,0,1)[:,:,None]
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
for xx in [48,980]:
    brass(xx,0,36,1200,['101728','486677','0c1927'])
for yy in [325,352,940]:
    box(0,yy,W,18,'122035')
box(339,396,362,102,'180d0a',.8)
brass(344,391,352,96,['6c431e','f0cb77','ad7132','f9de95','81501e'])
ink('593517');c.rectangle(351,398,338,82);c.set_line_width(2);c.stroke()
for xx in [361,679]:
    for yy in [408,470]:oval(xx,yy,4,4,'442915')
c.select_font_face('Liberation Serif',ca.FONT_SLANT_NORMAL,ca.FONT_WEIGHT_BOLD)
c.set_font_size(57);ink('30190e');c.move_to(520-c.text_extents('CoachFlow')[4]/2,457);c.show_text('CoachFlow')
for xx in (155,853):
    box(xx,995,33,265,'161826')
for yy in [849,908,967]:
    brass(96,yy,888,53,['462d35','c4875d','563036'])
    for xx in (121,958):oval(xx,yy+25,6,6,'393041')
box(92,1017,898,22,'201626')
brass(95,178,890,115,['123447','234958','123447'])
c.select_font_face('Liberation Sans',ca.FONT_SLANT_NORMAL,ca.FONT_WEIGHT_BOLD)
c.set_font_size(42);ink('e9fcff');c.move_to(280,251);c.show_text('HOSPITAL    /    RECOVERY')
for x,y in [(148,245),(172,245),(185,206),(197,263),(209,232),(220,245),(243,245)]:
    if x==148:c.move_to(x,y)
    else:c.line_to(x,y)
ink('7be6cf');c.set_line_width(5);c.stroke()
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

    if i==9: groups=[5]  # Keep the kick together.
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
    hug=fade((t-64.95)/1.27)
    slide=23*fade((t-29.5)/1.1)+23*fade((t-52.8)/2)+82*hug
    c.save();c.translate(264+slide if left else 806-slide,1115);c.scale(1 if left else -1,1)
    breath=sin(2*pi*t/4.7+(0 if left else 2))
    low=sum(pulse(t,z,v) for z,v in ([(0,3),(6,10),(14,19),(35,38),(45,51),(54,57)] if left else [(1,4),(17,21),(39,43),(49,54)]))
    reach=sum(pulse(t,z,v) for z,v in ([(13.9,16),(21,24),(29.6,31),(44,47),(53,56)] if left else [(10.6,13),(25.6,28),(32,35),(40,42),(49.4,52),(58.5,60)]))
    lean=(6*sin(.87*t)+12*low+6*reach)*(1-hug)+48*hug
    sx,sy=lean,-295+breath*3+low*16
    body='393940' if left else '101015'
    edge='121218' if left else '09090b'
    def limb(points,w,base=body):
        curve(*points,edge,w+5);curve(*points,base,w)
    for s in [-1,1]:
        limb([(0,-147),(131+17*s,-147),(90+17*s,-141),(84+13*s,149)],29)
        oval(100+13*s,152,32,12,edge)
        oval(100+13*s,150,29,9,body)
    limb([(sx,sy),(sx-70,sy+38),(-57,-179),(-41,-130)],23, '27272f' if left else edge)
    limb([(sx,sy-33),(sx-10,-255),(-4,-178),(0,-144)],48)
    curve((sx+19,sy),(sx+18,-246),(18,-199),(20,-156),'eabe80',3,.35)
    handx=45+reach*101+low*13
    handy=-131-125*reach+breath*4+amp*reach*5
    clasp=1-fade((t-5.6)/1.3)
    openarm=fade((t-(61.4 if left else 64.5))/.85)
    reach+=clasp+openarm
    handx+=(268-handx)*clasp+(168-handx)*openarm+125*hug
    handy+=(-211+5*sin(t*4)-handy)*clasp+(-292-handy)*openarm+(48 if left else 4)*hug
    if not left and t>64.5:
        wrap=fade((t-64.5)/1.18)
        handy+=wrap*(-211-handy)
        handx+=wrap*(289+12*fade((t-65.68)/.54)-handx)
    if not left:
        oval(handx-26,handy+5,11,22,'eaf7f7')
        rod(handx-26,handy-7,handx-26,9+handy,'1789aa',5)
    limb([(sx+8,sy),(sx+54,sy+82-(74 if left else 9)*hug),(42+53*reach+92*hug,-171-28*reach-(66 if left else 24)*hug),(handx,handy)],24)
    c.save();c.translate(handx,handy);c.rotate(reach*-1.96)
    oval(0,3,15,21,edge);oval(0,3,13,19,body)
    if reach>.01:curve((5,0),(11,3),(12,8),(14*reach+6,10),body,9)
    c.restore()
    nod=.017*sin(2.18*t)+.13*low+(.045 if left else -.04)+.025*sin(4*t)*amp
    c.translate(sx+12-55*hug,-429+breath*4+low*20+(35 if left else -24)*hug);c.rotate(nod)
    oval(0,0,143,148,edge)
    g=ca.RadialGradient(84,-106,4,22,-18,172)
    for u,h in [(0,'8b8172' if left else '39322b'),(.46,'575457' if left else '19181a'),(1,'303038' if left else '08090c')]:g.add_color_stop_rgb(u,*color(h))
    c.set_source(g);oval(0,0,139,144)
    curve((-43,-137),(42,-162),(124,-110),(137,-22),'ffdb9d',3,.74)
    blink=(1-.98*hug)*(1-.97*max([pulse(t,z,z+.21,.098) for z in ([3.9,9.7,15,22.8,28.6,34,40,47,53,58,64,71,75,80,86,92.8,99,105,113,121,127,132,138,144] if left else [2.4,6.9,12,17,24,30,37.7,43,49,56,61,68,74,82,88,93,98,103,108,117,125,134,139,143])]))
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
    if left:
        tear=pulse(t,7,11,.55)+pulse(t,55,59,.55)
        if tear:
            oval(12,53+51*fade((t-(7 if t<20 else 55))/3),6,10,'b1eafa',tear)
    else:
        curve((-125,-52),(-135,-100),(-80,-135),(-36,-131),'b9b1a8',12)
    smile=.6*pulse(t,34 if left else 32,38.6)+fade((t-64.4)/1.3)
    curve((22,81-12*smile),(38,71+smile*33),(67,70+smile*33),(83,79-12*smile),'050510' if left else 'ffdab6',7)
    if amp>.03:
        oval(52,76+amp*6+smile*6,15+4*amp,2+amp*11,'100e11' if left else 'c4a992')
    c.restore()
def frame(f):
    surf.flush();buf[:]=bg;surf.mark_dirty()
    t=f/60
    for j in range(145):
        y=(j*103+t*(220+j%9*31))%940
        x=(j*347-y*.11)%1080
        if 165<y<505:continue
        curve((x,y),(x-.5,y+5),(x-1,y+10),(x-2,y+18),'d8efff',2,.18)
    i=max([0]+[j for j,m in enumerate(times) if m['start']<=t])
    for left in [True,False]:actor(t,left,energy[f] if left==(i%2==0) else 0)
    hug=fade((t-64.95)/1.27)
    p=max([0]+[j for j,v in enumerate(phrases) if v[0]<=t])
    n=max(0,sum(z<=t+.015 for z in phrases[p][2])-1)
    c.set_source_surface(card(p,n),113,1300);c.paint();surf.flush()
if __name__ != "__main__": pass
elif len(sys.argv)>2:
    frame(round(float(sys.argv[2])*60));surf.write_to_png(sys.argv[1])
else:
    enc=sp.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr0 -s 1080x1920 -r 60 -i - -i master.m4a -vf scale=out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -threads 3 -preset veryfast -crf 16 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -c:a copy -movflags +faststart'.split()+[sys.argv[1]],stdin=sp.PIPE)
    for f in range(4080):
        frame(f);enc.stdin.write(buf)
    enc.stdin.close();assert enc.wait()==0
