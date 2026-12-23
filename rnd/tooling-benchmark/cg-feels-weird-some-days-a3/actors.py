"""Render SVG parts in local joint coordinates. Feet and hips stay planted."""
import json, re, xml.etree.ElementTree as ET
from math import sin, cos, pi, exp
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
    c.translate(1,-12);c.rotate(jaw*.34);path('jaw');c.restore()
    c.restore()
    path('leg')
    # Rotate the upper arm at the moving shoulder and the lower arm at its elbow.
    c.save();c.translate(-6+lean*43,-43-lift)
    gest=talk*(.76+.18*sin(3.8*t))+.23*beat
    if side=='A':
        upper=1.06-.25*gest+.05*sin(1.8*t)
        fore=.23-.87*gest+.065*sin(2.2*t)
    else:
        upper=.76+.35*gest+.05*sin(1.3*t)
        fore=-1.49+1.07*gest+.032*sin(t*2)
    elbow=(27*cos(upper),27*sin(upper))
    bone((0,0),elbow,13)
    c.translate(*elbow);c.rotate(fore)
    bone((0,0),(25,0),9)
    c.translate(25,0);c.rotate(.12*sin(3*t)+.13*beat)
    path('palm')
    for i in range(4):
        ang=(i-1.5)*(.14+.22*gest)
        bone((4,i-1.5),(5+(7-abs(i-1))*cos(ang),i-1.5+7*sin(ang)),1.9)
    bone((1,-1),(4,-7-gest),2.6)
    c.restore();c.restore()
