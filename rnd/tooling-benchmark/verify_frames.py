"""R&D benchmark check: each still must be a real picture, not a blank / black canvas (a WebGL context that fails to
start in headless Chromium renders black without an error). Usage: python3 verify_frames.py <dir with rnd-*.png>"""
import sys
from pathlib import Path

from PIL import Image, ImageStat

# (still, minimum share of pixels that must match the colour test, colour test)
CHECKS = {
    "rnd-noise.png": (0.010, lambda r, g, b: r - b > 60 and r > g > b),            # warm torch glow / flame / sparks
    "rnd-paths.png": (0.010, lambda r, g, b: b > 100 and b - r > 50),              # cyan tunnel spline
    "rnd-three.png": (0.010, lambda r, g, b: r > 120 and g > 100 and b < 60),       # lit gold block (WebGL)
}


def main(folder: str) -> int:
    bad = 0
    for name, (share, test) in CHECKS.items():
        im = Image.open(Path(folder) / name).convert("RGB")
        if im.size != (1080, 1920):
            print(f"FAIL {name}: size {im.size}, want (1080, 1920)")
            bad += 1
            continue
        spread = sum(ImageStat.Stat(im).stddev) / 3
        small = im.resize((270, 480))
        hits = sum(1 for p in list(small.getdata()) if test(*p)) / (270 * 480)
        ok = spread > 8 and hits >= share
        print(f"{'OK  ' if ok else 'FAIL'} {name}: pixel spread {spread:.1f} (> 8), colour hits {hits:.2%} (>= {share:.1%})")
        bad += not ok
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
