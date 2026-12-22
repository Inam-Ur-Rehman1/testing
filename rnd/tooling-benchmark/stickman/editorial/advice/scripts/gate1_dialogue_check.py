"""Check a two-speaker lock against a per-turn transcript from the actual mix."""
import argparse
import difflib
import json
from pathlib import Path
import runpy

gates = runpy.run_path(str(Path(__file__).resolve().parents[6] / 'scripts/dialogue-gates.py'))
ALLOWED_SPEAKERS = {'A', 'B'}


def check(lock, transcript):
    scenes = lock['scenes']
    rows = transcript['turns']
    if len(scenes) < 2 or len(scenes) != len(rows):
        raise ValueError('Expected at least two scenes and one transcript per scene')
    previous = None
    seen = set()
    for scene, row in zip(scenes, rows, strict=True):
        key = scene['scene_id']
        speaker = scene['speaker']
        if speaker not in ALLOWED_SPEAKERS or speaker == previous:
            raise ValueError(f'{key}: speaker order')
        previous = speaker
        words = gates['norm'](scene['tts_text'])
        if not 1 <= len(words) <= 28 or tuple(words) in seen:
            raise ValueError(f'{key}: empty, long or duplicate turn')
        seen.add(tuple(words))
        if row['scene_id'] != key or gates['norm'](scene['caption_text']) != words:
            raise ValueError(f'{key}: caption or transcript order')
        for line in (scene['tts_text'], row['text']):
            if gates['banned_hits'](line.lower()):
                raise ValueError(f'{key}: prohibited language')
        actual = gates['norm'](row['text'])
        diff = difflib.SequenceMatcher(None, words, actual, autojunk=False)
        for op, a, b, c, d in diff.get_opcodes():
            if op != 'equal':
                print('DIFF', key, op, a, b, c, d, words[a:b], actual[c:d])
        if diff.ratio() < .96:
            raise ValueError(f'{key}: word match {diff.ratio():.3f}')
    print(f'PASS {len(rows)} turns')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('lock', type=Path)
    parser.add_argument('whisper', type=Path)
    args = parser.parse_args()
    check(json.loads(args.lock.read_text()), json.loads(args.whisper.read_text()))
