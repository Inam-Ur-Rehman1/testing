"""EGO vs TALENT storyboard: draws Codex's six panels (P1–P6) from the build plan in src/templates/race/EgoTalentPlan.ts.

Usage: python scripts/ego_talent_storyboard.py <plan.json> <out-dir>
  plan.json = JSON.stringify(import * from EgoTalentPlan.ts) (bundle it with esbuild and print it).
Writes P1.png … P6.png (540 × 1080: the 1080 × 1920 frame at half size over a caption strip) and storyboard.png (3 × 2 sheet).

Schematic only: flat shapes for the classroom, desks, props and two stick-figure actors at the plan's own coordinates, with the
header, labels, callouts and end prompt in their safe zones. It checks layout and staging, not the final 3D look.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT = "C:/Windows/Fonts/arialbd.ttf" if Path("C:/Windows/Fonts/arialbd.ttf").exists() else "DejaVuSans-Bold.ttf"
F = lambda size: ImageFont.truetype(FONT, max(8, int(size)))
LIGHT_RGB = {"blue": ((14, 22, 44), (40, 70, 140)), "red": ((40, 10, 12), (150, 30, 34)), "warm": ((48, 30, 14), (230, 150, 60))}


class View:
    """world (opening-wide px) → output px for a crop box"""

    def __init__(self, box):
        self.x0, self.y0, x1, _ = box
        self.k = 1080 / (x1 - self.x0)

    def p(self, x, y):
        return ((x - self.x0) * self.k, (y - self.y0) * self.k)

    def box(self, b):
        a, c = self.p(b[0], b[1]), self.p(b[2], b[3])
        return [a[0], a[1], c[0], c[1]]


def text_c(d, xy, s, size, fill, stroke=0, sfill=(0, 0, 0)):
    d.text(xy, s, font=F(size), fill=fill, anchor="mm", stroke_width=stroke, stroke_fill=sfill)


def room(d, v, light, plan, board_text=None):
    wall, glow = LIGHT_RGB[light]
    r = plan["ROOM"]
    d.rectangle([0, 0, 1080, 1920], fill=wall)
    d.rectangle(v.box([-2000, r["floorY"], 3000, 4000]), fill=tuple(int(c * 0.6) for c in wall))
    for w in r["windows"]:
        d.rectangle(v.box(w), fill=(30, 60, 120) if light == "blue" else tuple(int(c * 0.7) for c in glow), outline=(10, 12, 20), width=int(6 * v.k))
    d.rectangle(v.box(r["board"]), fill=(22, 48, 36), outline=(90, 70, 50), width=int(8 * v.k))
    for i, line in enumerate(board_text or []):  # chalk on the board's lower left (below the HUD band in the standing crop)
        cx, cy = v.p(420, 672 + i * 44)
        text_c(d, (cx, cy), line, 36 * v.k, (235, 235, 225))
    c, rr = plan["CLOCK"]["c"], plan["CLOCK"]["r"]
    d.ellipse(v.box([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr]), fill=(230, 226, 214), outline=(30, 30, 30), width=max(1, int(4 * v.k)))
    # light pool of the state (EGO's work lamp / the later-test warmth)
    if light != "blue":
        x, y = v.p(280, 1180)
        rad = 420 * v.k
        lay = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
        ImageDraw.Draw(lay).ellipse([x - rad, y - rad * 0.8, x + rad, y + rad * 0.8], fill=glow + (70,))
        return lay
    return None


def desk(d, v, dk):
    top = dk["top"]
    d.rectangle(v.box(dk["chair"]), fill=(52, 40, 34))
    d.rectangle(v.box([top[0], top[1], top[2], dk["legs"][0] + 70]), fill=(92, 64, 42))  # the front panel hides seated legs
    d.rectangle(v.box(top), fill=(140, 100, 66))
    for x in (top[0] + 8, top[2] - 22):
        d.rectangle(v.box([x, dk["legs"][0], x + 14, dk["legs"][1]]), fill=(60, 44, 30))


def stick(d, v, j, rim, w=12):
    """an actor: white limbs with a coloured rim; j = dict of joints in world px"""
    segs = [("neck", "hip"), ("neck", "elL"), ("elL", "haL"), ("neck", "elR"), ("elR", "haR")]
    if "knL" in j:
        segs += [("hip", "knL"), ("knL", "ftL"), ("hip", "knR"), ("knR", "ftR")]
    for wid, col in ((w + 6, rim), (w, (245, 245, 248))):
        for a, b in segs:
            d.line([v.p(*j[a]), v.p(*j[b])], fill=col, width=max(2, int(wid * v.k)), joint="curve")
    hx, hy = j["head"]
    r = 26
    d.ellipse(v.box([hx - r - 3, hy - r - 3, hx + r + 3, hy + r + 3]), fill=rim)
    d.ellipse(v.box([hx - r, hy - r, hx + r, hy + r]), fill=(250, 250, 252))
    if "eye" in j:
        ex, ey = j["eye"]
        d.ellipse(v.box([ex - 3.5, ey - 3.5, ex + 3.5, ey + 3.5]), fill=(20, 20, 24))


def paper(d, v, b, mark, col, size=None, crumpled=False):
    if crumpled:
        cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        d.ellipse(v.box([cx - 14, cy - 12, cx + 14, cy + 12]), fill=(225, 222, 212), outline=(150, 150, 150))
        return
    d.rectangle(v.box(b), fill=(246, 244, 236), outline=(160, 160, 160), width=max(1, int(2 * v.k)))
    if mark:
        x, y = v.p((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
        text_c(d, (x, y), mark, (size or (b[3] - b[1]) * 0.55) * v.k, col)


def prop_box(plan, pid):
    return next(p for p in plan["PROPS"] if p["id"] == pid)["at"]


def staged_desk(d, v, plan, skip=()):
    """EGO's desk set from frame 0 (minus the props this panel draws in use)"""
    for p in plan["PROPS"]:
        if p["id"] in skip or p["owner"] != 0:
            continue
        b, k = p["at"], p["kind"]
        if k == "books":
            for i, c in enumerate([(120, 40, 40), (40, 70, 120), (60, 100, 60)]):
                d.rectangle(v.box([b[0] + i * 3, b[3] - 16 * (i + 1), b[2] - i * 4, b[3] - 16 * i]), fill=c)
        elif k == "prompt-stand":
            d.polygon([v.p(b[0], b[3]), v.p(b[0] + 12, b[1]), v.p(b[2] - 12, b[1]), v.p(b[2], b[3])], fill=(70, 70, 78))
            d.rectangle(v.box([b[0] + 14, b[1] + 6, b[2] - 14, b[3] - 10]), fill=(246, 244, 236))
        elif k == "timer":
            d.rectangle(v.box(b), fill=(30, 30, 34), outline=(200, 60, 60), width=max(1, int(2 * v.k)))
        elif k in ("card-deck", "used-tray"):
            d.rectangle(v.box(b), fill=(200, 196, 180) if k == "card-deck" else (60, 60, 66))
        elif k in ("pen", "marker"):
            d.line([v.p(b[0], b[3] - 2), v.p(b[2], b[1] + 1)], fill=(30, 30, 200) if k == "pen" else (200, 30, 30), width=max(2, int(4 * v.k)))
        else:
            d.rectangle(v.box(b), fill=(238, 236, 226), outline=(150, 150, 150))


def talent_asleep(d, v, plan, zzz=True):
    rim = tuple(int(x) for x in plan["LABEL_RGB"][1].split(","))
    j = {"head": (705, 1300), "neck": (735, 1318), "hip": (760, 1420), "elL": (690, 1338), "haL": (775, 1340), "elR": (820, 1336), "haR": (725, 1342)}
    stick(d, v, j, rim)
    if zzz:
        for i, (dx, dy, s) in enumerate([(-65, 0, 26), (-90, -25, 32), (-117, -52, 40)]):
            x, y = v.p(705 + dx, 1300 + dy)
            text_c(d, (x, y), "Z", s * v.k, (220, 225, 235))
    paper(d, v, prop_box(plan, "aplus"), "A+", (30, 120, 60))
    d.rectangle(v.box(prop_box(plan, "aplusStand")), fill=(70, 70, 78))


def label(d, xy, who, plan):
    s, rgb = plan["LABELS"][who], tuple(int(x) for x in plan["LABEL_RGB"][who].split(","))
    fnt = F(26)
    w = d.textlength(s, font=fnt) + 36
    x, y = xy
    d.rounded_rectangle([x - w / 2, y - 22, x + w / 2, y + 22], radius=20, fill=(6, 8, 14), outline=rgb, width=3)
    text_c(d, (x, y + 1), s, 26, (255, 255, 255))


def header(d, plan):
    text_c(d, (540, 252), plan["HEADER"][0], 56, (255, 255, 255), 5)
    text_c(d, (540, 318), plan["HEADER"][1], 62, (250, 204, 21), 5)


def callout(d, plan, s, who=0):
    b, rgb = plan["CALLOUT_BOX"], tuple(int(x) for x in plan["LABEL_RGB"][who].split(","))
    fnt = F(40)
    w = min(b[2] - b[0], d.textlength(s, font=fnt) + 64)
    cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
    d.rounded_rectangle([cx - w / 2, b[1], cx + w / 2, b[3]], radius=18, fill=(4, 5, 8), outline=rgb, width=4)
    text_c(d, (cx, cy + 1), s, 40, (255, 255, 255))


def ego_rim(plan):
    return tuple(int(x) for x in plan["LABEL_RGB"][0].split(","))


def panel(plan, pid):
    P = next(p for p in plan["PANELS"] if p["id"] == pid)
    fr = plan["FRAMES"][P["frame"]]
    img = Image.new("RGB", (1080, 1920))
    d = ImageDraw.Draw(img)
    rim = ego_rim(plan)
    if "box" in fr:
        v = View(fr["box"])
        light = next(l for l in plan["LIGHT"] if l["from"] <= P["at"] < l["to"] or l is plan["LIGHT"][-1])["light"]
        board = ["TARGET", "A++"] if pid == "P5" else None
        glow = room(d, v, light, plan, board)
        if glow is not None:
            img.paste(glow, (0, 0), glow)
            d = ImageDraw.Draw(img)
        ego_d, tal_d = plan["DESKS"]
        if pid == "P5":  # standing beside the desk, pointing at the board target; books open on the desk
            j = {"head": (215, 985), "neck": (215, 1012), "hip": (215, 1165), "elL": (190, 1080), "haL": (200, 1150), "elR": (265, 975), "haR": (320, 930),
                 "knL": (200, 1255), "ftL": (195, 1345), "knR": (232, 1255), "ftR": (240, 1345), "eye": (226, 982)}
            stick(d, v, j, rim)
            desk(d, v, ego_d)
            staged_desk(d, v, plan, skip={"books", "c"})
            paper(d, v, [228, 1232, 248, 1244], None, None, crumpled=True)
            ob = [270, 1218, 370, 1240]
            d.polygon([v.p(ob[0], ob[3]), v.p(ob[0] + 10, ob[1]), v.p(320, ob[1] + 6), v.p(ob[2] - 10, ob[1]), v.p(ob[2], ob[3])], fill=(246, 244, 236), outline=(120, 40, 40))
        else:
            if pid == "P1":  # raising the C sheet toward the lens
                j = {"head": (252, 1112), "neck": (252, 1140), "hip": (252, 1290), "elL": (205, 1205), "haL": (238, 1236), "elR": (305, 1200), "haR": (318, 1160), "eye": (262, 1108)}
            elif pid == "P2":  # the crumpled C kept on the desk; eyes to the A+ benchmark
                j = {"head": (258, 1114), "neck": (252, 1142), "hip": (250, 1290), "elL": (205, 1210), "haL": (225, 1238), "elR": (300, 1208), "haR": (318, 1238), "eye": (272, 1110)}
            elif pid == "P4":  # moving a card from the input deck to the used tray, timer running
                j = {"head": (262, 1118), "neck": (255, 1146), "hip": (250, 1290), "elL": (210, 1212), "haL": (300, 1236), "elR": (360, 1190), "haR": (440, 1214), "eye": (276, 1118)}
            else:  # P6: the returned A++ held up in both hands
                j = {"head": (240, 1108), "neck": (240, 1136), "hip": (245, 1290), "elL": (230, 1190), "haL": (282, 1150), "elR": (330, 1190), "haR": (350, 1150), "eye": (250, 1104)}
            stick(d, v, j, rim)
            desk(d, v, ego_d)
            skip = {"c"} if pid in ("P1", "P2", "P6") else set()
            if pid == "P6":
                skip |= {"retest"}
            staged_desk(d, v, plan, skip=skip)
            if pid == "P1":
                paper(d, v, [282, 1118, 354, 1196], "C", (190, 30, 30))
            if pid in ("P2", "P6"):
                paper(d, v, [228, 1226, 252, 1244], None, None, crumpled=True)
            if pid == "P2":
                paper(d, v, [300, 1196, 350, 1236], "A+", (120, 120, 120))
                x0, y0 = v.p(302, 1232)
                x1, y1 = v.p(348, 1198)
                d.line([x0, y0, x1, y1], fill=(220, 30, 30), width=int(5 * v.k))
            if pid == "P4":
                tb = prop_box(plan, "timer")
                x, y = v.p((tb[0] + tb[2]) / 2, (tb[1] + tb[3]) / 2)
                text_c(d, (x, y), "0:21", 15 * v.k, (255, 90, 90))
                x, y = v.p(335, 1196)
                text_c(d, (x, y), "39 / 60", 15 * v.k, (255, 255, 255), 2)
                d.rectangle(v.box([430, 1206, 452, 1218]), fill=(246, 244, 236))
            if pid == "P6":
                paper(d, v, [278, 1080, 356, 1180], "A++", (30, 130, 60), size=30)
            tal_d_in = v.box(tal_d["top"])[0] < 1080
            if tal_d_in:
                desk(d, v, tal_d)
                talent_asleep(d, v, plan, zzz=pid in ("P1", "P6"))
        # labels follow the heads (wide = Codex's target boxes)
        if P["frame"] == "wide":
            tl = plan["TARGETS"]
            label(d, ((tl["egoLabel"][0] + tl["egoLabel"][2]) / 2, (tl["egoLabel"][1] + tl["egoLabel"][3]) / 2), 0, plan)
            label(d, ((tl["talentLabel"][0] + tl["talentLabel"][2]) / 2, (tl["talentLabel"][1] + tl["talentLabel"][3]) / 2), 1, plan)
        else:
            hx, hy = v.p(*j["head"])
            label(d, (min(max(hx, 160), 820), max(470, hy - 26 * v.k - 40)), 0, plan)
    else:  # P3: the answer insert (the pad's face fills Codex's measured box)
        glow = room(d, View([0, 0, 1080, 1920]), "red", plan)
        d.rectangle([0, 0, 1080, 1920], fill=(70, 22, 22))
        b = fr["out"]
        d.rectangle([b[0] - 30, b[1] - 30, b[2] + 30, b[3] + 30], fill=(140, 100, 66))
        d.rectangle(b, fill=(248, 246, 238), outline=(150, 150, 150), width=4)
        for y in range(b[1] + 60, b[3], 60):
            d.line([b[0] + 20, y, b[2] - 20, y], fill=(190, 205, 225), width=2)
        text_c(d, (b[0] + 150, b[1] + 70), "7 × 8 =", 52, (40, 40, 60))
        text_c(d, (b[0] + 330, b[1] + 70), "54", 96, (40, 40, 60))
        d.line([b[0] + 270, b[1] + 110, b[0] + 395, b[1] + 30], fill=(210, 30, 30), width=12)
        text_c(d, (b[0] + 330, b[1] + 250), "56", 120, (40, 40, 60))
        d.line([b[0] + 430, b[1] + 250, b[0] + 465, b[1] + 290, b[0] + 540, b[1] + 190], fill=(30, 150, 70), width=14, joint="curve")
        # EGO's own hand and pen entering from the right (no other hand)
        d.line([1080, 1260, b[2] - 40, b[3] - 70], fill=rim, width=34)
        d.line([1080, 1260, b[2] - 40, b[3] - 70], fill=(245, 245, 248), width=26)
        d.line([b[2] - 40, b[3] - 70, b[2] - 120, b[3] - 140], fill=(30, 30, 200), width=10)
    show_header = P["at"] < plan["END_PROMPT"]["at"] - 0.2
    if show_header:
        header(d, plan)
    else:
        text_c(d, (540, 290), plan["END_PROMPT"]["text"], 66, (252, 211, 77), 5)
    shot = next(s for s in plan["SHOTS"] if s["f0"] <= P["at"] * 60 <= s["f1"] + 0.99)
    if shot["callout"] and shot["callout"] != plan["END_PROMPT"]["text"]:
        callout(d, plan, shot["callout"])
    # caption strip
    out = Image.new("RGB", (540, 1080), (12, 14, 20))
    out.paste(img.resize((540, 960), Image.LANCZOS), (0, 0))
    od = ImageDraw.Draw(out)
    od.text((14, 970), f"{pid}  {P['t0']:.2f}–{P['t1']:.2f} s  · shots {', '.join(str(s) for s in P['shots'])} · drawn at {P['at']:.1f} s ({P['frame']})", font=F(15), fill=(250, 204, 21))
    words, line, y = P["caption"].split(), "", 994
    for w in words:
        if od.textlength(line + " " + w, font=F(15)) > 512:
            od.text((14, y), line.strip(), font=F(15), fill=(230, 232, 240))
            line, y = "", y + 20
        line += " " + w
    od.text((14, y), line.strip(), font=F(15), fill=(230, 232, 240))
    return out


def main():
    plan = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    tiles = []
    for p in plan["PANELS"]:
        im = panel(plan, p["id"])
        im.save(out / f"{p['id']}.png", optimize=True)
        tiles.append(im)
    sheet = Image.new("RGB", (540 * 3 + 40, 1080 * 2 + 30), (6, 7, 10))
    for i, im in enumerate(tiles):
        sheet.paste(im, (10 + (i % 3) * 550, 10 + (i // 3) * 1090))
    sheet.save(out / "storyboard.png", optimize=True)
    print("wrote", ", ".join(f"{p['id']}.png" for p in plan["PANELS"]), "+ storyboard.png →", out)


if __name__ == "__main__":
    main()
