"""Gate 1 automated dialogue check (owner directive, Dec 22 2026, 1:25 PM PKT): validates a Stage 2.5 locked script against a
Whisper transcript, before the render (per-clip transcript from Stage 3.5) and again at Gate 2 (transcript of the final MP4).

  python3 scripts/gate1_dialogue_check.py config/locked/<id>.json docs/qa/<id>-whisper.json      Gate 1 (after Stage 3.5)
  /tmp/kvenv/bin/python scripts/gate1_dialogue_check.py config/locked/<id>.json --mp4 output/<id>.mp4   Gate 2 (the master)

Checks: >= 2 dialogue turns · every speaker in ALLOWED_SPEAKERS (A / B, plus C for an off-screen third voice such as #7's
wishing star); turns alternate by construction (a turn = the run of consecutive lines by one speaker, so a speaker may
say two lines in a row as one turn) · <= MAX_TURN_WORDS words per turn · zero duplicate lines · zero banned drink / religious words in
the spoken lines · a word-level Whisper match ratio >= MIN_MATCH over the whole dialogue (difflib on lower-case words,
numbers as words, contractions expanded), printing the exact DIFF opcodes on a mismatch. Exit 1 on any failure.
"""
import argparse, difflib, importlib.util, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOWED_SPEAKERS = {"A", "B", "C"}
MAX_TURN_WORDS = 28
MIN_MATCH = 0.96

_spec = importlib.util.spec_from_file_location("dialogue_gates", os.path.join(ROOT, "scripts", "dialogue-gates.py"))
dg = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(dg)


def words(text):
    return dg.spoken(dg.norm(text))


def turns(scenes):
    out = []
    for sc in scenes:
        if out and out[-1]["speaker"] == sc["speaker"]:
            out[-1]["text"] += " " + sc["tts_text"]
            out[-1]["scenes"].append(sc["scene_id"])
        else:
            out.append({"speaker": sc["speaker"], "text": sc["tts_text"], "scenes": [sc["scene_id"]]})
    return out


def transcribe_mp4(mp4):
    import numpy as np
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mp4, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    segs, _ = model.transcribe(np.frombuffer(raw, np.float32), beam_size=5, language="en", vad_filter=True)
    return {"source": os.path.basename(mp4), "model": "faster-whisper small.en int8", "text": " ".join(s.text.strip() for s in segs)}


def check(locked, heard):
    scenes = locked["scenes"]
    fails, notes = [], []
    tt = turns(scenes)
    if len(tt) < 2:
        fails.append(f"only {len(tt)} dialogue turn(s); a dialogue needs >= 2")
    bad = sorted({sc["speaker"] for sc in scenes} - ALLOWED_SPEAKERS)
    if bad:
        fails.append(f"speakers {bad} are not in ALLOWED_SPEAKERS {sorted(ALLOWED_SPEAKERS)}")
    for t in tt:
        n = len(words(t["text"]))
        if n > MAX_TURN_WORDS:
            fails.append(f"turn {'+'.join(t['scenes'])} ({t['speaker']}) has {n} words (cap {MAX_TURN_WORDS})")
    seen = {}
    for sc in scenes:
        k = " ".join(words(sc["tts_text"]))
        if k in seen:
            fails.append(f"scene {sc['scene_id']} repeats scene {seen[k]}: {sc['tts_text']!r}")
        seen.setdefault(k, sc["scene_id"])
    hits = dg.banned_hits(" ".join(sc["tts_text"] for sc in scenes))
    if hits:
        fails.append(f"banned drink / religious words in the spoken lines: {', '.join(hits)}")
    ref = [w for sc in scenes for w in words(sc["tts_text"])]
    hyp = words(heard["text"]) if "text" in heard else [w for sc in heard["scenes"] for w in words(sc["text"])]
    sm = difflib.SequenceMatcher(a=ref, b=hyp, autojunk=False)
    same = sum(b.size for b in sm.get_matching_blocks())
    ratio = same / max(1, len(ref))
    notes.append(f"{len(scenes)} lines in {len(tt)} turns, speakers {sorted({sc['speaker'] for sc in scenes})}, "
                 f"longest turn {max(len(words(t['text'])) for t in tt)} words")
    notes.append(f"Whisper word match {same}/{len(ref)} = {ratio:.4f} (need >= {MIN_MATCH}; {len(hyp)} words heard)")
    if ratio < MIN_MATCH:
        fails.append(f"Whisper word match {ratio:.4f} < {MIN_MATCH}")
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != "equal":
            notes.append(f"DIFF {op} locked[{i1}:{i2}] {' '.join(ref[i1:i2])!r} → whisper[{j1}:{j2}] {' '.join(hyp[j1:j2])!r}")
    return fails, notes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("locked")
    ap.add_argument("whisper", nargs="?")
    ap.add_argument("--mp4", help="transcribe this rendered master (Gate 2) instead of reading a transcript file")
    a = ap.parse_args()
    locked = json.load(open(a.locked, encoding="utf-8"))
    if a.mp4:
        heard = transcribe_mp4(a.mp4)
        out = os.path.join(ROOT, "docs", "qa", f"{locked['id']}-whisper-master.json")
        with open(out, "w", encoding="utf-8") as fh:
            fh.write(json.dumps({"id": locked["id"], **heard}, indent=2, ensure_ascii=False) + "\n")
        print("wrote", os.path.relpath(out, ROOT))
    elif a.whisper:
        heard = json.load(open(a.whisper, encoding="utf-8"))
    else:
        sys.exit("give a Whisper transcript JSON or --mp4")
    fails, notes = check(locked, heard)
    for n in notes:
        print(" ", n)
    for f in fails:
        print("✗", f)
    print("GATE 1 DIALOGUE CHECK:", "PASS" if not fails else "FAIL")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
