"""Studio artwork generator for the `artwork` template.
For every scene with an `art_prompt` (and no uploaded `image`), it creates a consistent editorial illustration
(prefixed with the video's optional `series_theme`, so Part 1 and Part 2 share the same motif and characters):
  1. OpenAI gpt-image-1 (1024x1536, quality high)  — if OPENAI_API_KEY is set (GitHub secret)
  2. Pollinations (flux, 1080x1920, nologo)         — if POLLINATIONS_TOKEN is set (free tier adds a watermark, so it is never used without a token)
  3. otherwise nothing is generated and Remotion uses the scene's hand-drawn SVG `visual` instead.
Images are cached in public/art/ by content hash (style + prompt + provider) so re-runs never spend credits twice.
Writes public/art/manifest.json  →  { "<video-id>#<scene-index>": "file.png", ... }
Run: pip install pillow && python scripts/generate-art.py
"""
import base64, hashlib, io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "public", "art")
STYLE = ("Minimalist New Yorker-style editorial ink illustration on a pure solid #0A0A0C matte black background, "
         "crisp white and silver-gray fine ink line art, dramatic single overhead spotlight, expressive psychological "
         "human silhouette, deep shadows, high contrast, zero text, zero letters, zero watermarks.")
OUT_W, OUT_H = 1080, 1920

def http(req, timeout=240):
    with urllib.request.urlopen(req, timeout=timeout) as r: return r.read()

def full_prompt(prompt, theme):
    """Style wrapper + optional series motif so every episode of a series looks drawn by the same artist."""
    motif = f"\n\nRecurring series motif and characters (keep identical in every episode): {theme}" if theme else ""
    return f"{STYLE}{motif}\n\nScene: {prompt}"

def openai_image(prompt, theme=None):
    body = json.dumps({"model": "gpt-image-1", "prompt": full_prompt(prompt, theme), "size": "1024x1536", "quality": "high", "n": 1}).encode()
    req = urllib.request.Request("https://api.openai.com/v1/images/generations", data=body, method="POST",
                                 headers={"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}", "Content-Type": "application/json"})
    for attempt in range(4):
        try:
            data = json.loads(http(req))
            return Image.open(io.BytesIO(base64.b64decode(data["data"][0]["b64_json"])))
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "ignore")[:300]; print(f"  OpenAI {e.code}: {msg}")
            if e.code in (400, 401, 403): return None  # bad prompt / key / billing — don't retry
            time.sleep(10 + attempt * 15)
        except Exception as e:
            print(f"  OpenAI error: {e}"); time.sleep(10 + attempt * 15)
    return None

def pollinations_image(prompt, seed, theme=None):
    url = ("https://image.pollinations.ai/prompt/" + urllib.parse.quote((f"{theme}. " if theme else "") + f"{prompt}. {STYLE}")
           + f"?width={OUT_W}&height={OUT_H}&nologo=true&seed={seed}&model=flux")
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {os.environ['POLLINATIONS_TOKEN']}", "User-Agent": "coachflow-studio/1.0"})
    for attempt in range(6):
        try:
            img = Image.open(io.BytesIO(http(req))); img.load(); return img
        except urllib.error.HTTPError as e:
            m = re.search(r"[Rr]etry after (\d+)", e.read().decode("utf-8", "ignore"))
            d = int(m.group(1)) + 3 if m else 15 + attempt * 15; print(f"  Pollinations busy ({e.code}), retry in {d}s"); time.sleep(d)
        except Exception as e:
            print(f"  Pollinations error: {e}"); time.sleep(15)
    return None

def finish(img, path):
    img = ImageOps.fit(img.convert("L"), (OUT_W, OUT_H), Image.LANCZOS, centering=(0.5, 0.45))
    img = ImageOps.autocontrast(img, cutoff=0.5)
    img.convert("RGB").save(path, optimize=True)

def main():
    os.makedirs(ART, exist_ok=True)
    provider = "openai" if os.environ.get("OPENAI_API_KEY") else "pollinations" if os.environ.get("POLLINATIONS_TOKEN") else None
    data = json.load(open(os.path.join(ROOT, "scripts.json"), encoding="utf-8"))
    out, made, cached, missing = {}, 0, 0, 0
    for v in data["videos"]:
        for i, s in enumerate(v["scenes"]):
            key = f"{v['id']}#{i}"
            if s.get("image") and os.path.exists(os.path.join(ART, s["image"])):
                out[key] = s["image"]; continue                       # uploaded artwork wins
            prompt = s.get("art_prompt")
            if not prompt: continue
            theme = v.get("series_theme")
            h = hashlib.sha1(f"{STYLE}|{theme or ''}|{prompt}".encode()).hexdigest()[:12]
            # cache: any provider's existing render of this exact style + series motif + prompt is reused
            existing = [f for f in os.listdir(ART) if f.startswith(f"art-{h}")]
            if existing:
                out[key] = existing[0]; cached += 1; continue
            if not provider:
                missing += 1; continue
            fname = f"art-{h}-{provider}.png"
            # one seed per series → related composition/noise across Part 1 and Part 2
            seed = int(hashlib.sha1((theme or prompt).encode()).hexdigest()[:6], 16)
            print(f"{key}: generating with {provider} …")
            img = openai_image(prompt, theme) if provider == "openai" else pollinations_image(prompt, seed, theme)
            if img is None:
                print(f"  ! failed — SVG fallback will be used"); missing += 1; continue
            finish(img, os.path.join(ART, fname)); out[key] = fname; made += 1
    json.dump(out, open(os.path.join(ART, "manifest.json"), "w"), indent=1)
    print(f"art: {made} generated, {cached} cached, {missing} using SVG fallback"
          + ("" if provider else "  (no OPENAI_API_KEY / POLLINATIONS_TOKEN set)"))

if __name__ == "__main__":
    sys.exit(main())
