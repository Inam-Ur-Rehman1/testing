import film as f
import json
from PIL import Image
s=Image.new('RGB',(5*216,4*384))
for j,t in enumerate([1,4.4,6.7,9,11,14,18,22,24,27,31,35,40,43,46,48,49.5,49.6,51,53]):
 f.frame(round(t*60))
 s.paste(Image.frombytes('RGB',(1080,1920),bytes(f.buf),'raw','BGRX').resize((216,384)),(216*(j%5),384*(j//5)))
s.save("proof.jpg",quality=90)
assert len(f.energy)==3240
assert ' '.join(w for _,rows,_ in f.phrases for row in rows for w in row)==' '.join(l['words'] for l in f.lines)
for l,m in zip(f.lines,f.times):
 assert l['end']-m['end']>=.3
 assert len(m['times'])==len(l['words'].split())
 assert m['times']==sorted(m['times'])
print(len(f.phrases),min(l['end']-m['end'] for l,m in zip(f.lines,f.times)))
