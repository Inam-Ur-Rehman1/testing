import json
from pathlib import Path
lines=Path('lines').read_text().splitlines()
weights=[len(x.split())+3 for x in lines]
weights[17] -= 1  # Preserve the approved timing of the other 23 turns.
t=0
rows=[]
for i,x in enumerate(lines):
    end=round(120*sum(weights[:i+1])/sum(weights),2)
    rows.append(dict(scene_id=f'{i+1:02}',speaker='AB'[i%2],start=t,duration_sec=round(end-t,2),tts_text=x,caption_text=x,act=['erasure','relationship','dog','bench','windows','return'][i//4]))
    t=end
Path('locked.json').write_text(json.dumps(dict(seconds=120,scenes=rows),indent=2)+'\n')
