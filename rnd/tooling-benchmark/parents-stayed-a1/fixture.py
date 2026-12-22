"""Export the R&D cut for the repo dialogue checks without adding a production fixture."""
import json
from pathlib import Path

here = Path(__file__).resolve().parent
def read(name):
    return json.loads((here / (name + '.json')).read_text())

script = read('script')
lines = read('dialogue')
print(json.dumps(dict(id=script['id'], title=script['title'], reference=script['reference'],
    upload_meta=read(script['id']), race=dict(voiceover=lines, cup='B', set='Option 7',
    seconds=read('timeline')['seconds'], sips=[line['sip']['start'] for line in lines if 'sip' in line]))))
