"""Move whole clips and their caption cues earlier where the next turn needs room."""
import json
from pathlib import Path
import numpy as np

def space(voice):
    lock = json.loads(Path('locked.json').read_text())
    scenes = lock['scenes']
    timeline = [None]*len(scenes)
    output = np.zeros_like(voice)
    end = len(voice)
    for i in reversed(range(len(scenes))):
        scene = scenes[i]
        start = round(scene['start']*24000)
        stop = round((scene['start'] + scene['duration_sec'])*24000)
        clip = voice[start:stop]
        size = np.flatnonzero(clip)[-1].item()+1
        tail = 36000 if i == len(scenes)-1 else 7200
        frames = max(0, (start+size+tail-end+399)//400)
        at = start - frames*400
        assert at >= 0 and end-at-size >= tail
        output[at:at+size] = clip[:size]
        timeline[i] = dict(at=at/24000, dur=size/24000, advance=frames)
        end = at
    for sip in lock['sips']:
        assert any(s['speaker']!=lock['cup'] and t['at']<=sip and sip+2.4<=t['at']+t['dur']
                   for s,t in zip(scenes,timeline)), sip
    Path('timing.json').write_text(json.dumps(timeline, indent=2)+'\n')
    return output
