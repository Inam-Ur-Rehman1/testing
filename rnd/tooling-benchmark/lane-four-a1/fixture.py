"""Export local gate input without enrolling the story in automation."""
import json
from pathlib import Path

def read(name):
    return json.loads(Path(__file__).with_name(name + '.json').read_text())

script = read('script')
lines = read('dialogue')
print(json.dumps(dict(id=script['id'], title=script['title'], reference='Original',
    upload_meta=read(script['id']), race=dict(voiceover=lines, cup='B', set='Lane Four',
    seconds=read('timeline')['seconds'], sips=[line['sip']['start'] for line in lines if 'sip' in line]))))
