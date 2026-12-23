import cairocffi as ca
from math import sin,cos,pi
from actors import draw,contact
import random
def rgb(h):return tuple(v/255 for v in bytes.fromhex(h))
def world(c,t,n):
    def rect(x,y,w,h,col,a=1):
        c.set_source_rgba(*rgb(col),a);c.rectangle(x,y,w,h);c.fill()
    def line(x,y,u,v,w,col,a=1):
        c.set_source_rgba(*rgb(col),a);c.set_line_width(w);c.move_to(x,y);c.line_to(u,v);c.stroke()
    def poly(points,col,a=1):
        c.set_source_rgba(*rgb(col),a)
        for x,y in points:c.line_to(x,y)
        c.close_path();c.fill()
    def grad(y,h,*colors):
        g=ca.LinearGradient(0,y,0,y+h)
        for i,col in enumerate(colors):g.add_color_stop_rgb(i/(len(colors)-1),*rgb(col))
        c.set_source(g);c.rectangle(-10,y,320,h);c.fill()
    def glow(x,y,w,h,col,a):
        c.save();c.translate(x,y);c.scale(w,h)
        g=ca.RadialGradient(0,0,0,0,0,1)
        for p,v in [(0,1),(.32,.57),(1,0)]:g.add_color_stop_rgba(p,*rgb(col),v*a)
        c.set_source(g);c.rectangle(-1,-1,2,2);c.fill();c.restore()
    def circle(x,y,r,col,a=1):
        c.set_source_rgba(*rgb(col),a);c.arc(x,y,r,0,2*pi);c.fill()
    rng=random.Random(77)
    def pair(x,b,y,s):
        draw(c,t,'A',x,y,s);draw(c,t,'B',b,y,s)
    if n==2:
        grad(0,540,'241e40','926d90','ffdaa9','a584a3','342742')
        glow(116,230,158,157,'fff2ca',.95)
        circle(116,231,33,'fffdf1')
        for j in range(4):
            p=[(x,309+44*j+22*sin(.016*x+j)+7*sin(.059*x+2*j)+rng.uniform(-2,2)) for x in range(-10,315,4)]
            poly(p+[(314,540),(-10,540)],['d7adb3','b3899a','875e81','493657'][j])
            for k in range(9):
                x=(rng.random()*550+t*(1+j*.85))%550-125
                glow(x,327+43*j+rng.uniform(-10,15)+4*sin(.49*t+k),112,19,'ffeadf',.47)
        for j in range(5):
            x=(22+j*15+t*(6+.27*j))%340-20;y=123+j*6+8*sin(t*.53+j)
            for d in (-1,1):
                c.move_to(x,y);a=3*sin(t*7+j)
                c.curve_to(x+d,y-2,x+4*d,y+a-1,x+6*d,y+a)
                c.set_line_width(.95);c.set_source_rgb(.14,.105,.19);c.stroke()
        for x in [3,33]:rect(x,251,3,32,'21182e')
        for y in (254,267):rect(0,y,60,2,'21182e')
        poly([(0,281),(190,281),(157,303),(99,303),(74,327),(71,540),(0,540)],'241930')
        for j in range(3):
            line(160,286+j*5,204-j*5,290+j*7,1.3,'221830')
        for j in range(6):glow(107+19*sin(.39*t+j),425+20*j,207,30,'e7c4cc',.25)
        pair(64,165,281,1)
    if n==5:
        grad(0,540,'01091e','11294c','567a98','dcefff','4d7090')
        for i in range(78):
            circle(rng.random()*300,rng.random()*180,.6,'e5f7ff',.5+.38*sin(t+i))
        for j in range(2):
            for i in range(9):
                x=i*43-14;h=rng.randrange(90,248);y=335+j*31
                for k in range(4):
                    a=h*(1-.18*k);w=18+k*7;u=x+sin(t*.97+i)*a*.013
                    poly([(u,y-a),(x-w,y-a+h*.42),(x+w,y-a+h*.42)],['294365','0b1e3b'][j])
        glow(215,285,124,174,'ffd796',.49)
        for i in range(6):glow(40*i+12*sin(t*.36),309+6*sin(t+i),76,31,'b8dafa',.17)
        grad(366,174,'d7ebff','83a7cc','e3f0ff')
        rect(261,153,5,235,'061129');rect(214,148,50,5,'061129');rect(214,150,4,11,'061129')
        poly([(202,166),(211,156),(222,156),(231,166)],'091328')
        poly([(204,166),(229,166),(300,369),(112,369)],'ffe4ae',.10)
        glow(216,168,55,67,'ffcf72',.74+.06*sin(4*t));circle(216,167,5,'ffffd6')
        for x in (77,230):rect(x,348,5,49,'09172e')
        for y in (348,359):rect(69,y,172,4,'08182e')
        c.save();c.translate(0,390);c.scale(1,-.84);c.translate(0,-348)
        c.push_group()
        for i,x in zip('AB',[108,198]):draw(c,t,i,x,348,.85,True)
        c.pop_group_to_source();c.paint_with_alpha(.34);c.restore()
        pair(108,198,348,.85)
        for i in range(13):
            x=i*12;y=27+.002*x*x+3*sin(t+i*.35)
            line(x,y,x-9,y+17+12*sin(i),4,'040d20',.75)
            if i:line(px,py,x,y,8,'050e20')
            px,py=x,y
    if n==4:
        grad(0,540,'07091c','374574','8891ae','13182b')
        for j in range(7):
            y=89+j*39
            for k in range(7):
                x=14+39*k
                rect(x,y,39,39,'25325c',.56)
                for h in range(8):
                    w=5*(h+1)
                    rect(x if (k+j)%2 else x+39-w,y+h*4.875,w,5,'9da7bd',.66)
                    rect(x if (k+j)%2 else x+39-w,y+h*4.875,w,.7,'d2dafa',.8)
            rect(12,y,276,2,'c6d5f4',.55)
        glow(150,102,104,246,'bccfff',.45+.08*sin(.38*t))
        for j in range(4):
            x=132+9*j+5*sin(t*.32+j)
            poly([(x,0),(x+11,0),(x-64,360),(x-111,360)],'cedfff',.05)
        grad(354,185,'4f5268','222840','0d1226','253358')
        rect(0,355,300,2,'bbc5de')
        for i in range(88):
            x=rng.uniform(20,280);y=rng.uniform(370,537)
            line(x+5*sin(t+i),y,x+12+7*sin(t+i),y,.6,'b8d7fc',.16+.08*sin(t*2+i))
        glow(124,345,95,122,'ffb361',.82+.05*sin(t*4))
        hold,grip,close=contact(t)
        # Shift closer on the ledge, maintaining clear head profiles.
        pair(69+29*close,170-29*close,356,.94)
        for x in (39,211,79,156):
            line(x,359,x-7*sin(t),408,20,'10152b',.12)
        for i in range(2):
            c.save()
            if i:c.translate(300,0);c.scale(-1,1)
            c.move_to(0,0);c.line_to(151,0);c.curve_to(119,57,24,52,24,149);c.line_to(24,540);c.line_to(0,540);c.close_path()
            c.set_source_rgb(.025,.028,.064);c.fill_preserve();c.set_source_rgba(.5,.6,.9,.35);c.set_line_width(2);c.stroke();c.restore()
