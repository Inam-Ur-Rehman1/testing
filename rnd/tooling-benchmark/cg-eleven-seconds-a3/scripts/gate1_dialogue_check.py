"""Validate the locked scene list against a Whisper report or raw Whisper JSON."""
import sys,json,re,difflib
from pathlib import Path

def words(s):
    s=re.sub(r'\b12\b','twelve',s)
    return re.findall("[a-z]+(?:'[a-z]+)?",re.sub(r'\b20\b','twenty',re.sub(r'\b11\b','eleven',s.lower()).replace('’',"'")))

def check(scenes,report):
    if len(scenes)<2:raise ValueError("At least two turns required")
    seen=set()
    locked=[]
    for i,s in enumerate(scenes):
        w=words(s['tts_text'])
        if not w or len(w)>28 or tuple(w) in seen:raise ValueError(f"Empty, long or repeated line {i+1}")
        if s['speaker']!='AB'[i%2] or s['scene_id']!=i+1:raise ValueError(f"Speaker/order {i+1}")
        if w!=words(s['caption_text']) or banned_hits(' '.join(w)):raise ValueError(f"Caption or policy {i+1}")
        seen.add(tuple(w))
        locked.extend(w)
    heard=words(report.get('transcript') or report['text'])
    diff=difflib.SequenceMatcher(None,locked,heard,autojunk=False)
    for op,i,j,k,l in diff.get_opcodes():
        if op!='equal':print(op,i,j,k,l,locked[i:j],heard[k:l])
    print(len(scenes),len(locked),diff.ratio())
    if diff.ratio()<.96:raise ValueError('Below 96 percent')
    if locked!=heard:raise ValueError('Require exact match for release')
BANNED = ["alcohol", "beer", "wine", "whiskey", "whisky", "vodka", "liquor", "cocktail", "drunk", "booze", "shots", "bar",
          "pub", "champagne", "christmas", "xmas", "easter", "eid", "diwali", "hanukkah", "ramadan", "church", "mosque",
          "temple", "pray", "prayer", "god", "jesus", "allah", "bible", "quran", "santa", "holy", "heaven", "religion"]
def banned_hits(s):
    return set(BANNED).intersection(words(s))
if __name__=='__main__':
    check(*(json.loads(Path(p).read_text()) for p in sys.argv[1:]))
