"""Word timing for voiceover audio that comes without timestamps (e.g. ElevenLabs via the connector).
Finds speech pauses in the audio and anchors them to the script's punctuation, then spreads the words in
each phrase by character length. Also trims leading/trailing dead air."""
import re, shutil, subprocess
import numpy as np

SR = 16000
def ffmpeg(): return ["ffmpeg"] if shutil.which("ffmpeg") else ["npx", "remotion", "ffmpeg"]

def decode(path):
    raw = subprocess.run(ffmpeg() + ["-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768

def speech_mask(a, hop=0.01):
    n = int(hop * SR); frames = len(a) // n
    rms = np.sqrt((a[: frames * n].reshape(frames, n) ** 2).mean(1)) + 1e-9
    db = 20 * np.log10(rms)
    thr = max(db.max() - 38, np.percentile(db, 10) + 9)
    m = db > thr
    # close tiny gaps (< 50 ms) inside words
    gap = 0
    for i in range(len(m)):
        if m[i]:
            if 0 < gap <= 5: m[i - gap:i] = True
            gap = 0
        else: gap += 1
    return m, hop

def analyze(path, text, min_pause=0.12):
    a = decode(path); m, hop = speech_mask(a)
    idx = np.where(m)[0]
    if not len(idx): return 0.0, len(a) / SR, [0.0] * len(text.split())
    s0, s1 = idx[0] * hop, (idx[-1] + 1) * hop
    gaps, i = [], idx[0]
    while i <= idx[-1]:
        if not m[i]:
            j = i
            while j <= idx[-1] and not m[j]: j += 1
            if (j - i) * hop >= min_pause: gaps.append((i * hop, j * hop))
            i = j
        else: i += 1
    words = text.split()
    w = np.array([max(1, len(re.sub(r"[^A-Za-z0-9']", "", x))) for x in words], float)
    strength = [2 if re.search(r"(\.\.\.|…|[.?!])[\"”’']*$", x) else 1 if re.search(r"[,;:—–][\"”’']*$", x) else 0 for x in words]
    cum = np.cumsum(w) / w.sum()
    expected = s0 + cum * (s1 - s0)                     # rough time each word ends
    anchors, last = [], -1                              # (boundary word index, gap)
    for g0, g1 in gaps:
        mid = (g0 + g1) / 2; best, bscore = None, 1e9
        for k in range(last + 1, len(words) - 1):
            if strength[k] == 0 and (g1 - g0) < 0.25: continue
            score = abs(expected[k] - mid) - 0.25 * strength[k] * (s1 - s0) / len(words)
            if score < bscore: best, bscore = k, score
        if best is not None and bscore < 0.6 * (s1 - s0): anchors.append((best, g0, g1)); last = best
    starts, seg_start_t, seg_first = [0.0] * len(words), s0, 0
    for k, g0, g1 in anchors + [(len(words) - 1, s1, s1)]:
        seg = list(range(seg_first, k + 1)); span = g0 - seg_start_t; tot = w[seg].sum(); acc = 0.0
        for q in seg:
            starts[q] = seg_start_t + span * acc / tot; acc += w[q]
        seg_start_t, seg_first = g1, k + 1
    return s0, s1, starts

def trim_and_time(src, dst, text, pad_in=0.15, pad_out=0.15):
    """Writes the trimmed mp3 to dst; returns (duration, word_starts relative to the trimmed audio).
    Only leading / trailing dead air longer than 150 ms is cut — breaths and pauses inside the line are kept."""
    s0, s1, starts = analyze(src, text)
    total = len(decode(src)) / SR
    a = max(0.0, s0 - pad_in); b = min(total, s1 + pad_out)
    subprocess.run(ffmpeg() + ["-loglevel", "error", "-y", "-i", src, "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-af", "afade=t=in:d=0.01",
                               "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "160k", dst], check=True)
    return round(b - a, 3), [round(max(0.0, t - a), 3) for t in starts]
