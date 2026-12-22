import film as f
import json
from PIL import Image
s=Image.new('RGB',(5*216,4*384))
for j,t in enumerate([0,.9,2.3,3.5,5.5,7,9.3,11,12.8,14.4,16,17.7,18.9,20.5,21.6,22.6,23.9,25,25.7,26.4]):
 f.frame(round(t*60))
 s.paste(Image.frombytes('RGB',(1080,1920),bytes(f.buf),'raw','BGRX').resize((216,384)),(216*(j%5),384*(j//5)))
s.save("proof.jpg",quality=90)
assert len(f.energy)==1590
assert ' '.join(w for _,rows,_ in f.phrases for row in rows for w in row)==' '.join(l['words'] for l in f.lines)
for l,m in zip(f.lines,f.times):
 assert l['end']-m['end']>=.3
 assert len(m['times'])==len(l['words'].split())
 assert m['times']==sorted(m['times'])
print(len(f.phrases),min(l['end']-m['end'] for l,m in zip(f.lines,f.times)))
