"""Check speech isolation at 60 Hz and show both joint rigs without camera movement."""
import json
from PIL import Image
from actors import ca, draw, lines, takes, levels, pose
import numpy as np
assert len(levels)==round(json.load(open('preflight.json'))['seconds']*60)
assert all(a['end']<=b['start'] for a,b in zip(takes,takes[1:]))
stats=[]
for i,take in enumerate(takes):
    speaker=lines[i]['speaker']
    other='B' if speaker=='A' else 'A'
    frames=[f for f in range(len(levels)) if take['start']<=f/60<take['end']]
    active=np.array([pose(f/60,speaker) for f in frames])
    passive=np.array([pose(f/60,other) for f in frames])
    assert np.array_equal(active[:,0],np.array(levels)[frames])
    assert active[:,0].max()>.12 and not passive[:,0].any()
    assert np.ptp(passive[:,2])>.001 and np.ptp(active[:,4])>.001
    stats.append(dict(turn=i+1,speaker=speaker,open_frame=frames[int(active[:,0].argmax())],
                      speaking_frames=sum(levels[f]>0 for f in frames),listener_open_frames=0))
for f in range(len(levels)):
    t=f/60
    if not any(m['start']<=t<m['end'] for m in takes):
        assert not pose(t,'A')[0] and not pose(t,'B')[0]
sheet=Image.new('RGB',(960,800))
for i,r in enumerate(stats[:8]):
    s=ca.ImageSurface(ca.FORMAT_RGB24,480,200)
    c=ca.Context(s);c.set_source_rgb(.98,.78,.59);c.paint()
    c.scale(1.86,1.86)
    for side,x in [('A',71),('B',183)]:draw(c,r['open_frame']/60,side,x,100,1)
    s.flush()
    sheet.paste(Image.frombytes('RGB',(480,200),bytes(s.get_data()),'raw','BGRX'),(480*(i%2),200*(i//2)))
sheet.save('motion-proof.png')
json.dump(stats,open('motion-proof.json','w'),indent=2)
print(len(levels),len(stats),'turns PASS')
