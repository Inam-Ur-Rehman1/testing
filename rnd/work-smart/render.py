"""Bake the 33.5 s Work Smart layer from repo root (Python 3.12, moderngl, trimesh, numpy, Pillow, EGL and DejaVu Sans).
python rnd/work-smart/render.py 0 2010 | ffmpeg -f rawvideo -pix_fmt rgb24 -r 60 -s 1080x1920 -i - -c:v libx264 -preset veryfast -crf 13 -pix_fmt yuv420p -movflags +faststart public/race/work-smart-3d.mp4
Cut points double the measured 30 fps source frame indices. The time comparison alone has three actors.
"""
import sys, math, functools
from math import sin, cos, pi
import numpy as np
import trimesh, moderngl
from PIL import Image, ImageDraw, ImageFont

ctx = moderngl.create_standalone_context(backend="egl")
frame = ctx.simple_framebuffer((1080, 1920))
frame.use()
ctx.enable(moderngl.DEPTH_TEST)
shader = ctx.program(
    vertex_shader="""#version 330
in vec3 pos,normal;
uniform mat4 model;
uniform vec3 camera;
out vec3 N;
void main(){
 vec3 p=(model*vec4(pos,1)).xyz;
 N=transpose(inverse(mat3(model)))*normal;
 gl_Position=vec4((p.xy-camera.xy)*camera.z/vec2(540.,960.),-p.z/3000.,1.);
}""",
    fragment_shader="""#version 330
in vec3 N;
uniform vec3 tint;
out vec4 frag;
void main(){
 vec3 n=normalize(N);
 float light=.64+.44*max(0.,dot(n,normalize(vec3(-.5,-.8,.7))));
 frag=vec4(tint*light+vec3(.05,.11,.16)*pow(1.-abs(n.z),3.),1.);
}""",
)


def mesh(obj):
    data = np.hstack((obj.vertices, obj.vertex_normals))[obj.faces].astype("f4")
    return ctx.vertex_array(
        shader, [(ctx.buffer(data.tobytes()), "3f 3f", "pos", "normal")]
    )


ball = mesh(trimesh.creation.icosphere(subdivisions=2))


def flat(obj):
    obj.unmerge_vertices()
    return mesh(obj)


cube = flat(trimesh.creation.box())
rod = mesh(trimesh.creation.cylinder(radius=1, height=1, sections=16))
shape = trimesh.creation.icosphere(subdivisions=4)
shape.vertices = np.sign(shape.vertices) * abs(shape.vertices) ** 0.43
rounded = mesh(shape)
white = "f2f8ff"
blue = "39dafa"
red = "ff586a"
gold = "ffcf51"
green = "50ed95"
steel = "627a98"


@functools.cache
def color(c):
    return tuple(x / 255 for x in bytes.fromhex(c))


def draw(obj, x, y, z, w, h, d, c, a=0, b=0):
    mat = np.array(
        [
            [w * cos(a) * cos(b), -h * sin(a), d * cos(a) * sin(b), x],
            [w * sin(a) * cos(b), h * cos(a), d * sin(a) * sin(b), y],
            [-w * sin(b), 0, d * cos(b), z],
            [0, 0, 0, 1],
        ],
        dtype="f4",
    )
    shader["model"].write(mat.T.tobytes())
    shader["tint"].value = color(c)
    obj.render()


def box(x, y, w, h, c=steel, z=-60, a=0, d=48, b=0.12):
    draw(cube, x, y, z, w, h, d, c, a, b)


def orb(x, y, r, c=white, z=0):
    draw(ball, x, y, z, r, r, r, c)


def line(x, y, u, v, r, c=white, z=0):
    draw(
        rod,
        (x + u) / 2,
        (y + v) / 2,
        z,
        r,
        r,
        max(0.01, math.hypot(u - x, v - y)),
        c,
        math.atan2(v - y, u - x),
        pi / 2,
    )
    orb(x, y, r, c, z)
    orb(u, v, r, c, z)


def clamp(x):
    return min(1, max(x, 0))


def ease(x):
    t = clamp(x)
    return t * t * (3 - 2 * t)


@functools.cache
def font(size):
    return ImageFont.truetype(
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", size
    )


def label(x, y, s, size=42, c=white):
    labels.append((x, y, s, size, c))


def actor(x, y, c, phase=0, stride=0, lean=0, reach=None, scale=1, sit=False):
    def limb(p, q, r, z):
        line(
            x + p[0] * scale,
            y + p[1] * scale,
            x + q[0] * scale,
            y + q[1] * scale,
            r * scale,
            white if z >= 0 else "a4b6ce",
            z,
        )

    hip = (0, -94 + abs(sin(phase)) * stride * 9)
    neck = (lean, hip[1] + 12 * abs(lean) / 40 - 74)
    for side in [-1, 1]:
        step = sin(phase) * stride * side
        foot = (side * 15 + 45 * step, -9 - 26 * max(0, cos(phase) * stride * side))
        knee = (foot[0] * 0.45 + 11 + max(0, -foot[1] - 9), -53)
        if sit:
            knee = (-56, -89)
            foot = (-79 + side * 14, -28)
        limb(hip, knee, 10, side * 9)
        limb(knee, foot, 9, side * 9)
        limb(foot, (foot[0] + (-14 if sit else 14), foot[1]), 8, side * 9)
        hand = reach or (lean + side * 25 - step * 55, neck[1] + 64)
        elbow = ((neck[0] + hand[0]) / 2 - 12 * side, (neck[1] + hand[1]) / 2 + 17)
        limb(neck, elbow, 8, side * 19)
        limb(elbow, hand, 8, side * 19)
    limb(hip, neck, 14, 0)
    hx = x + lean * scale
    hy = y + (neck[1] - 29) * scale
    orb(hx, hy, 29 * scale)
    draw(ball, hx, hy - 6 * scale, 0, 31 * scale, 7 * scale, 31 * scale, c)
    line(
        hx - 24 * scale,
        hy - 6 * scale,
        hx - 52 * scale,
        hy + (5 * sin(18 * t) + 1) * scale,
        4 * scale,
        c,
        0,
    )


def stage(i):
    global t, labels
    t = i / 60
    labels = []
    frame.clear(0.035, 0.055, 0.106, 1)
    shader["camera"].value = (540, 960, 1)
    if i < 308:
        label(273, 510, "WORKING HARD", 39, red)
        label(765, 510, "WORKING SMART", 38, blue)
        box(160, 1030, 410, 100, "91bbd9")
        box(885, 1030, 410, 100, "91bbd9")
        box(540, 1380, 1150, 630, "143454", -180)
        p = t * 2 * pi / 1.35
        actor(
            272,
            980,
            red,
            lean=25 + 25 * cos(p),
            reach=(84, -147 + 87 * cos(p)),
            scale=1.4,
        )
        line(389, 774 + 122 * cos(p), 463, 913 + 122 * cos(p), 7, white, 35)
        line(436, 902 + 122 * cos(p), 463, 913 + 122 * cos(p), 6, white, 35)
        line(466, 886 + 122 * cos(p), 463, 913 + 122 * cos(p), 6, white, 35)
        box(828, 864, 130, 22, steel)
        line(892, 864, 925, 685, 9, steel, -40)
        for x in (782, 876):
            line(x, 867, x - 18, 980, 8, steel, -30)
        actor(836, 980, blue, sit=True, reach=(-42, -121), scale=1.32)
        for j in range(2):
            x = 550 + j * 68
            line(719 + j * 26, 971, x, 730 - j * 55, 4, blue)
            line(x, 730 - j * 55, x, 1330 - j * 90 + 10 * sin(t * 4), 1.7, white)
        for j in range(7):
            x = (j * 201 + t * 94) % 1300 - 105
            y = 1190 + j % 3 * 116 + 16 * sin(j + 4 * t)
            draw(ball, x, y, 0, 41, 23, 17, "61b7c6")
            box(x - 43, y, 25, 25, blue, 0, 0.78, 10)
            orb(x + 20, y - 6, 4, "101936", 20)
    elif i < 634:
        u = t - 5.13
        for row in range(2):
            y = 880 + row * 540
            c = [red, blue][row]
            label(530, y - 481, ["MULTITASKING", "FOCUSED"][row], 47, c)
            box(533, y, 780, 8)
            line(145, y, 145, y - 357, 3, steel)
            for j in range(5):
                h = (
                    10 + ((j * 71 + 33) % 97) * ease((u - j * 0.45) / 2)
                    if not row
                    else 10 + 330 * ease((u - 1.45) / 2.5) * (j == 2)
                )
                box(243 + 144 * j, y - h / 2, 75, h, c, -25)
            k = (int(u * 2) % 5) if not row else 2
            height = (
                10 + ((k * 71 + 33) % 97) * ease((u - k * 0.45) / 2)
                if not row
                else 10 + 330 * ease((u - 1.45) / 2.5)
            )
            orb(
                243 + 144 * k, y - height - 16 - 65 * abs(sin(u * pi * 2)), 13, gold, 50
            )
    elif i < 1008:
        zoom = 1 - 0.81 * ease((t - 13.5) / 1.65)
        shader["camera"].value = (
            540 + 1440 * (1 - zoom),
            960 + 1150 * (1 - zoom),
            zoom,
        )
        box(360, 1320, 800, 35)
        box(756, 991, 30, 660)
        box(839, 675, 178, 24)
        for j in range(1, 57):
            x = 895 + 67 * j
            box(x, 675 + 65 * j, 77, 24)
            box(x - 33, 643 + 65 * j, 16, 71)
        actor(219 + 110 * ease(t - 10.6), 1302, white, t * 8, 1 - ease(t - 10.6))
        actor(825, 663, blue, reach=(-85, -123))
        draw(ball, 740, 500, 28, 37, 43, 30, gold)
        box(740, 466, 83, 11, gold, 52)
        for side in (-1, 1):
            line(740 + side * 32, 483, 740 + side * 51, 482, 5, gold, 30)
            line(740 + side * 51, 482, 740 + side * 32, 517, 5, gold, 30)
        box(740, 552, 14, 38, gold, 28)
        box(740, 575, 65, 12, gold, 28)
        if 11.65 < t < 13.45:
            label(346, 996, "“LUCKY.”", 47)
        if t > 14.95:
            label(540, 415, "THE “LUCK”", 56, gold)
    elif i < 1272:
        for j, x in enumerate([215, 528, 835]):
            label(
                x,
                726,
                ["TODAY", "IN A MONTH", "IN A YEAR"][j],
                35,
                [red, gold, blue][j],
            )
            p = (t - 16.8) * [1.4, 2.5, 4][j]
            box(x, 1150, 312, 14)
            h = (
                62 * (abs(cos(p)) + abs(sin(p)))
                if j == 0
                else 65 + 8 * abs(sin(2 * p)) if j == 1 else 66
            )
            draw(
                [cube, rounded, ball][j],
                x + 59,
                1143 - h,
                0,
                *([124 if j == 0 else 65] * 3),
                [red, gold, blue][j],
                p,
                0.10
            )
            actor(
                x - 80,
                1143,
                [red, gold, blue][j],
                p * 3,
                0.45 + j * 0.22,
                36 - j * 16,
                (88, -92) if j < 2 else None,
                0.78,
            )
    elif i < 1604:
        label(520, 360, "SUCCESS", 54, gold)
        u = t - 21.2
        for j, x in enumerate([240, 805]):
            for side in [-1, 1]:
                box(x + side * 81, 944, 14, 1000)
            for n in range(12):
                if n < 7 and (j or u < 2.2 + n * 0.29):
                    continue
                box(x, 1420 - n * 81, 161, 13, blue if n < 7 else steel)
            jump = clamp(u / 0.94)
            high = (
                270 * 4 * jump * (1 - jump)
                if j == 0
                else 346 * ease(u / 0.5) * (1 - ease((u - 3.5) / 0.7))
            )
            if not j:
                high += 81 * clamp((u - 2.35) / 2.75) * 5
            actor(
                x,
                1440 - high,
                blue if not j else red,
                u * 10,
                0.4,
                0,
                (0, -241) if high > 100 else None,
            )
        label(520, 804, "THE FIRST RUNG", 31)
        label(520, 852, "IS THE HARDEST", 31)
        if u > 2:
            label(520, 1030, "BUILD A STEP", 32, blue)
    else:
        u = t - 1604 / 60
        label(527, 372, "IF IT TOOK 100 FAILURES", 43)
        label(527, 438, "TO SUCCEED…", 43)
        if u > 1.5:
            label(527, 544, "HOW FAST WOULD YOU TRY?", 42, gold)
        label(530, 663, "SUCCESS", 51, gold)
        box(540, 1455, 1100, 12)
        k = min(5, int(u / 0.91))
        phase = clamp((u / 0.91 - k - 0.36) / 0.64) if k < 5 else 0
        lift = 355 * ease((u - 5.2) / 1.0)
        for n in range(6):
            x = 527 + 477 * (n - k - ease(phase))
            if -120 < x < 1200:
                win = n == 5
                h = 134 + (lift if win else 0)
                c = (green if win else red) if n <= k else steel
                box(x, 1449 - h / 2, 149, h, c)
                if n <= k:
                    label(x, 1514, "WIN" if win else "FAIL", 35, c)
        actor(
            527,
            1315 - lift - 226 * 4 * phase * (1 - phase),
            blue,
            u * 10,
            sin(pi * phase),
            14 * sin(pi * phase),
        )
    image = Image.frombytes("RGB", (1080, 1920), frame.read(components=3))
    pen = ImageDraw.Draw(image)
    for x, y, s, size, c in labels:
        pen.text((x, y), s, font=font(size), anchor="mm", fill="#" + c)
    return image


if __name__ == "__main__":
    for i in range(*map(int, sys.argv[1:])):
        sys.stdout.buffer.write(stage(i).tobytes())
