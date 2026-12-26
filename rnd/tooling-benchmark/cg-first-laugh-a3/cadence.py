"""Validate every displayed timestamp, including the last frame."""
import json, subprocess, sys
from fractions import Fraction
data=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=time_base:frame=pts','-of','json',sys.argv[1]]))
tick=Fraction(data['streams'][0]['time_base'])
assert len(data['frames'])==7200
for i, frame in enumerate(data['frames']):
    assert tick*frame['pts']==Fraction(i,60),i
print('7200 exact PTS at 60 fps')
