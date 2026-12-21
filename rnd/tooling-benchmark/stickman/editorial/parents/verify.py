"""Validate dialogue timing and caption bounds before encoding."""
import json
from pathlib import Path
from PIL import ImageFont

font = ImageFont.truetype('DejaVuSans-Bold.ttf',51)
lines = json.loads(Path('script.json').read_text())
sync = json.loads(Path('sync.json').read_text())
assert len(lines) == len(sync['starts']) == 32
assert len(sync['mouth']) == 8760
cursor = 0
for i, ((start,end,who,text),cues) in enumerate(zip(lines,sync['starts'])):
    assert start == cursor and who == 'AB'[i%2]
    assert len(text.split()) == len(cues) and cues == sorted(set(cues))
    assert start*60 <= cues[0] <= cues[-1] < end*60
    for page in text.split('\n\n'):
        assert len(page.splitlines()) <= 2
        for row in page.splitlines():
            assert font.getlength(row) <= 760, row
    cursor = end
assert cursor == 146
print('32 turns, 8760 frames, caption bounds and word cues passed')
