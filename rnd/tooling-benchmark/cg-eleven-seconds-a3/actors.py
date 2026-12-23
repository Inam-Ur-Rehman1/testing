"""Render SVG parts in local joint coordinates. Feet and hips stay planted."""
import json, re, xml.etree.ElementTree as ET
from math import sin, cos, pi, exp, atan2, acos, hypot
import cairocffi as ca
parts={p.get('id'):re.findall('[MLCZ]|-?[0-9]+',p.get('d')) for p in ET.parse('rig.svg').getroot()}
levels=json.load(open('mouth.json'))
takes=json.load(open('timing.json'))
lines=json.load(open('script.json'))
assert len(lines)==len(takes)
def pose(t,side):
    f=min(len(levels)-1,round(t*60))
    s=next((j for j,m in enumerate(takes) if m['start']<=t<m['end']),None)
    speaking=s is not None and lines[s]['speaker']==side
    u=t+(1.68 if side=='B' else 0)
    active=nod=beat=0
    for j,m in enumerate(takes):
        if m['start']-1<t<m['end']+1.3:
            if lines[j]['speaker']==side:
                active+=min(1,max(0,(t-m['start']+.23)/.5))*min(1,max(0,(m['end']+.38-t)/.53))
                for k,v in enumerate(m['times'][::4]):
                    beat+=exp(-((t-v-.12)/.28)**2)*(.65+.35*cos(k+j))
            else:
                nod+=exp(-((t-m['end']-.02)/.22)**2)*(.7+.28*sin(j))
    jaw=levels[f] if speaking else 0
    lean=.045*sin(u*1.26)+.055*sin(.52*u)+.07*active
    return jaw,lean,.044*sin(2*u)+.19*nod-.09*beat,active,beat,1.05*sin(3*u)+.6*beat
def draw(c,t,side,x,y,scale,shadow=False):
    if not shadow: layer(c,t,side,x,y,scale,False)
    layer(c,t,side,x,y,scale,True)

def layer(c,t,side,x,y,scale,shadow):
    jaw,lean,nod,talk,beat,lift=pose(t,side)
    flip=1 if side=='A' else -1
    c.save();c.translate(x,y);c.scale(flip*scale,scale)
    c.set_line_cap(ca.LINE_CAP_ROUND);c.set_line_join(ca.LINE_JOIN_ROUND)
    def ink():c.set_source_rgb(.053,.051,.126)
    def path(name):
        it=iter(parts[name])
        for op in it:
            if op=='Z':c.close_path()
            else:
                n,fn={'M':(2,c.move_to),'L':(2,c.line_to),'C':(6,c.curve_to)}[op]
                fn(*[float(next(it)) for _ in range(n)])
        if not shadow:
            c.set_source_rgba(1,.79,.49,.78);c.set_line_width(1.65);c.stroke_preserve()
        ink();c.fill()
    def bone(a,b,w):
        c.move_to(*a);c.line_to(*b)
        if not shadow:
            c.set_source_rgba(1,.80,.56,.73);c.set_line_width(w+1);c.stroke_preserve()
        ink();c.set_line_width(w);c.stroke()
    c.save();c.rotate(lean);c.scale(1,1+lift/55)
    path('torso')
    bone((0,-46),(0,-59),14)
    c.save();c.translate(0,-54);c.rotate(nod)
    path('quiff' if side=='A' else 'curls')
    c.translate(1,-12);c.rotate(jaw*.34);path('jaw')
    # Top front corner of the SVG jaw, mapped through the full head rig.
    lip_device=c.user_to_device(11,-1)
    c.restore()
    c.restore()
    lip=c.device_to_user(*lip_device)
    path('leg')
    if side=='B':
        c.save();c.scale(-1/scale,1/scale)
        for key,at,col in [(-39,115.70,(1,.67,.27)),(-59,118.24,(.34,1,.76))]:
            h=6-2*max(0,1-abs(t-at)/.14)
            ink();c.rectangle(key-8,-h,16,h);c.fill()
            c.set_source_rgba(*col,1 if (115.70<=t<118.24)==(key==-39) else .48)
            c.rectangle(key-7,-h,14,2);c.fill()
        c.restore()
    # Rotate the upper arm at the moving shoulder and the lower arm at its elbow.
    c.save();c.translate(-6+lean*43,-43-lift)
    gest=talk*(.76+.18*sin(3.8*t))+.23*beat
    if side=='A':
        upper=1.06-.25*gest+.05*sin(1.8*t)
        fore=.23-.87*gest+.065*sin(2.2*t)
    else:
        upper=.76+.35*gest+.05*sin(1.3*t)
        fore=-1.49+1.07*gest+.032*sin(t*2)
    def ease(a,b):return .5-.5*cos(pi*max(0,min(1,(t-a)/(b-a))))
    sip=ease(75.25,76.04)-ease(76.46,77.2)
    press=ease(114.34,115.7)-ease(118.24,119.35)
    transfer=ease(116.0,118.24)
    # Clear the chin on approach and withdrawal. The straw ends at (-8,-16).
    cx=7+(lip[0]+8-7)*sip+9*sin(pi*sip)
    cy=-10+(lip[1]+16+10)*sip
    if side=='B':
        # Solve a two-link arm to keep the wrist on the cup or transport key.
        reach=ease(74.48,75.25)-ease(77.2,77.95)
        for a,u,v in [(reach,cx-5,cy),(press,29+14.8*transfer,-12-9*sin(pi*transfer))]:
            dx,dy=u+6-lean*43,v+43+lift
            r=min(51.99,hypot(dx,dy))
            bend=acos((r*r-27**2-25**2)/(2*27*25))
            angle=atan2(dy,dx)+atan2(25*sin(bend),27+25*cos(bend))
            upper+=(angle-upper)*a
            fore+=(angle-bend-fore)*a
        c.save();c.translate(cx+6-lean*43,cy+43+lift)
        c.set_source_rgb(.24,.5,.58)
        c.move_to(-7,-10);c.line_to(7,-10);c.line_to(5,9);c.line_to(-5,9);c.close_path();c.fill()
        c.set_source_rgb(.9,.87,.73);c.set_line_width(1.5)
        c.move_to(-7,-10);c.line_to(7,-10);c.stroke()
        c.move_to(0,-10);c.line_to(-2,-16);c.line_to(-8,-16);c.stroke();c.restore()
    elbow=(27*cos(upper),27*sin(upper))
    bone((0,0),elbow,13)
    c.translate(*elbow);c.rotate(fore)
    bone((0,0),(25,0),9)
    c.translate(25,0);c.rotate((.12*sin(3*t)+.13*beat)*(1-reach if side=="B" else 1))
    if side=='B':c.rotate(press*(pi/2-fore)-reach*fore)
    path('palm')
    for i in range(4):
        ang=(i-1.5)*(.14+.22*gest)
        bone((4,i-1.5),(5+(7-abs(i-1))*cos(ang),i-1.5+7*sin(ang)),1.9)
    bone((1,-1),(4,-7-gest),2.6)
    c.restore();c.restore()
