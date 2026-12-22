import json
from pathlib import Path
def script(field):
    scenes=json.loads(Path(__file__).with_name('script.json').read_text())
    t=0
    result=[]
    for i,s in enumerate(scenes):
        assert s['scene_id']==i+1 and s['speaker']=='AB'[i%2] and s['visual_cue']
        end=round(t+s['duration_sec'],2)
        result.append(dict(speaker=s['speaker'],start=t,end=end,words=s[field]))
        t=end
    return result
