"""Measure rendered path coordinates for B's sip under a mirrored camera."""
from math import dist
from actors import ca, layer, takes

class Trace(ca.Context):
    def line_to(self, x, y):
        if (x,y)==(11,-1):
            self.lip=self.user_to_device(x,y)
        if (x,y)==(-8,-16):
            self.tip=self.user_to_device(x,y)
            self.grip=self.user_to_device(-5,0)
        super().line_to(x,y)

    def move_to(self, x, y):
        if (x,y)==(-2,-3):
            self.wrist=self.user_to_device(0,0)
        super().move_to(x,y)

c=Trace(ca.ImageSurface(ca.FORMAT_RGB24,1,1))
c.scale(3,3)
c.translate(180,320)
c.scale(1.3,1.3)
c.translate(-180,-320)
gaps=[]
for frame in range(4347,4465):
    t=frame/60
    c.lip=c.tip=c.wrist=c.grip=None
    layer(c,t,'B',249,378,1.35,True)
    assert dist(c.wrist,c.grip)<.01, (frame,c.wrist,c.grip)
    gap=dist(c.tip,c.lip)
    if 73.25<=t<=73.65:
        gaps.append(gap)
    if t>=74.0:
        assert gap>40
assert takes[14]["start"]<71.68<73.25<73.65<75.15<takes[14]["end"]<takes[15]['start']
assert len(gaps)==25 and max(gaps)<.01
print('25 contact frames, maximum gap %.5f px. Grip attached across 118 frames.' % max(gaps))
