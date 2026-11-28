"""Builds the Members card in PhotoCraft (headless CLI).

Run:  python build.py
Out:  members-card.psd (layers kept) and members-card.png, next to this file.

All coordinates below are in 1x design pixels; S scales them (2 = retina).
"""
import json
import math
import subprocess
import sys
from pathlib import Path

CLI = r"F:\photocraft\target\debug\photocraft-cli.exe"
HERE = Path(__file__).parent
S = 2          # output scale
OX, OY = 0, -62  # shift the design so the card sits centred on the canvas
W, H = 590, 610  # canvas, 1x

FONT = "Inter Display"
INK = "#0d0d0d"
GREY = "#9a9a9a"

cmds = []


def cmd(cid, **params):
    cmds.append((cid, params))


def px(v):
    return round(v * S, 2)


def X(x):
    return px(x + OX)


def Y(y):
    return px(y + OY)


def rect(x, y, w, h):
    return [X(x), Y(y), px(w), px(h)]


def grad(stops, angle=90, opacity=None):
    g = {"stops": [[t, c] for t, c in stops], "angle": angle, "style": "linear"}
    if opacity:
        g["opacityStops"] = opacity
    return {"gradient": g}


def rrect(name, x, y, w, h, r, fill, stroke=None):
    radii = [px(v) for v in r] if isinstance(r, (list, tuple)) else px(r)
    cmd("shape.create", kind="roundedRect", rect=rect(x, y, w, h), radii=radii,
        fill=fill, stroke=stroke, name=name)


def circle(name, cx, cy, r, fill, stroke=None):
    cmd("shape.create", kind="ellipse", rect=rect(cx - r, cy - r, 2 * r, 2 * r),
        fill=fill, stroke=stroke, name=name)


def shadow(opacity, distance, size, add=False, color="#000000"):
    cmd("layer.layerStyle.dropShadow", color=color, opacity=opacity, angle=90,
        distance=px(distance), size=px(size), add=add)


def edge(size=1, color="#ffffff", opacity=100, position="inside"):
    cmd("layer.layerStyle.stroke", size=px(size), position=position, color=color,
        opacity=opacity, add=True)


def text(name, x, cy, s, size, color=INK, weight=400, align="left"):
    # cy is the visual centre of the capitals; type.create wants the baseline.
    cmd("type.create", x=X(x), y=Y(cy + 0.36 * size), text=s, font=FONT,
        weight=weight, size=px(size), color=color, align=align, name=name)


def line_stroke(color, width=1.6):
    return {"width": px(width), "color": color, "align": "center",
            "cap": "round", "join": "round"}


def rounded_poly(name, pts, radii, fill=None, stroke=None):
    """Closed polygon with a radius per corner, as bezier knots."""
    k = 0.5523
    knots = []
    n = len(pts)
    for i, (p, r) in enumerate(zip(pts, radii)):
        a, b = pts[i - 1], pts[(i + 1) % n]

        def toward(q):
            d = math.dist(p, q)
            return [p[0] + (q[0] - p[0]) * r / d, p[1] + (q[1] - p[1]) * r / d]

        p1, p2 = toward(a), toward(b)
        c1 = [p1[0] + (p[0] - p1[0]) * k, p1[1] + (p[1] - p1[1]) * k]
        c2 = [p2[0] + (p[0] - p2[0]) * k, p2[1] + (p[1] - p2[1]) * k]
        sc = lambda q: [X(q[0]), Y(q[1])]
        knots.append({"anchor": sc(p1), "in": sc(p1), "out": sc(c1)})
        knots.append({"anchor": sc(p2), "in": sc(c2), "out": sc(p2)})
    cmd("shape.create", kind="path", path={"subpaths": [{"closed": True, "knots": knots}]},
        fill=fill, stroke=stroke, name=name)


def curve_knots(pts, dy=0.0, reverse=False):
    """Smooth knots through pts (Catmull-Rom tangents)."""
    out = []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        x0, y0 = pts[max(i - 1, 0)]
        x1, y1 = pts[min(i + 1, n - 1)]
        tx, ty = (x1 - x0) / 6, (y1 - y0) / 6
        a = [X(x), Y(y + dy)]
        h_in = [X(x - tx), Y(y + dy - ty)]
        h_out = [X(x + tx), Y(y + dy + ty)]
        if reverse:
            h_in, h_out = h_out, h_in
        out.append({"anchor": a, "in": h_in, "out": h_out, "smooth": True})
    return out[::-1] if reverse else out


# ---------------------------------------------------------------- card
CARD = (67, 130, 455, 474)
rrect("Card", *CARD, 46, grad([(0, "#ececec"), (1, "#f8f8f8")]))
shadow(13, 26, 52)
shadow(5, 4, 10, add=True)
edge(1.25, opacity=85)

# ---------------------------------------------------------------- header
text("Date", 94, 164, "December 10, 2025", 12.5, "#5c5c5c")
text("Greeting", 94, 188.5, "Good morning", 19, INK, 600)

circle("Avatar", 472, 178, 22, grad([(0, "#8a90a3"), (1, "#c9cdd8")]))
edge(1, opacity=70)
circle("Avatar shoulders", 472, 201, 17, "#f3f4f7")
cmd("layer.createClippingMask")
circle("Avatar head", 472, 171.5, 7.8, "#f3f4f7")
cmd("layer.createClippingMask")

# ---------------------------------------------------------------- chart panel
PANEL = (92, 228, 413, 248)
rrect("Panel", *PANEL, 28, "#ffffff")  # flat white: the chart fade must vanish into it
shadow(9, 10, 24)
edge(1, opacity=100)

LINE = [(92, 396), (110, 393), (135, 392), (160, 389), (185, 385), (210, 384),
        (240, 379), (260, 379), (275, 377), (290, 378), (308, 383), (325, 378),
        (345, 370), (365, 365), (390, 363), (411, 360), (440, 357), (470, 356),
        (490, 357), (505, 355)]
bottom = PANEL[1] + PANEL[3]

area = curve_knots(LINE) + [[X(505), Y(bottom)], [X(92), Y(bottom)]]
cmd("shape.create", kind="path", path={"subpaths": [{"closed": True, "knots": area}]},
    fill=grad([(0, "#ff9f8d"), (0.3, "#f78fa2"), (0.45, "#e9779f"), (0.62, "#bd8fd8"),
               (0.8, "#93a8f1"), (1, "#7aa2f4")], angle=0),
    name="Chart area")
cmd("layer.createClippingMask")

# white fade over the area: clear at the line, solid at the panel floor
cmd("shape.create", kind="rect", rect=rect(92, 352, 413, bottom - 352),
    fill=grad([(0, "#ffffff"), (1, "#ffffff")],
              opacity=[[0, 1], [0.12, 0.97], [0.55, 0.5], [1, 0]]),
    name="Chart fade")
cmd("layer.createClippingMask")

band = curve_knots(LINE, dy=-0.9) + curve_knots(LINE, dy=0.9, reverse=True)
cmd("shape.create", kind="path", path={"subpaths": [{"closed": True, "knots": band}]},
    fill=grad([(0, "#ff8f7a"), (0.42, "#e2487e"), (0.62, "#aa58c9"), (0.8, "#5f80e8"),
               (1, "#4a80f0")], angle=0),
    name="Chart line")
cmd("layer.createClippingMask")

# segmented control
rrect("Tabs", 108, 243, 197, 31, 9, "#eeeeee")
cmd("layer.layerStyle.innerShadow", color="#000000", opacity=7, angle=90,
    distance=px(1), size=px(3))
edge(0.75, color="#e2e2e2")
rrect("Tab selected", 221, 246, 81, 25, 7, "#ffffff")
shadow(14, 1.5, 4)
text("Tab All", 139, 259, "All", 13, "#8c8c8c", 500, "center")
text("Tab Active", 193, 259, "Active", 13, "#8c8c8c", 500, "center")
text("Tab Enrolled", 261, 259, "Enrolled", 13, INK, 600, "center")

text("Total", 483, 262, "1,930", 29, INK, 400, "right")
text("Total label", 483, 290, "Total Members", 10.5, "#8a8a8a", 400, "right")
text("Title", 108, 301, "Members", 15.5, INK, 500)
text("Description 1", 108, 321, "Manage, total course members", 12.5, GREY)
text("Description 2", 108, 337, "and their progress", 12.5, GREY)

# markers
circle("Point", 275, 377, 4.2, "#e2487e")
edge(1.5, opacity=75, position="outside")
cmd("shape.create", kind="rect", rect=rect(410.3, 368, 1.4, 69), fill=INK, name="Marker line")
rrect("Marker pill", 388, 347, 46, 26, 13, INK)
shadow(22, 4, 8)
text("Marker value", 411, 360, "632", 13.5, "#ffffff", 500, "center")

rrect("Month selected", 395.5, 441, 31, 20, 7, "#ffffff")
shadow(10, 1.5, 4)
for label, x in zip(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"],
                    [124, 181, 239, 296, 354, 411, 468]):
    on = label == "Jun"
    text(f"Month {label}", x, 451, label, 12.5, INK if on else "#a8a8a8",
         500 if on else 400, "center")

# ---------------------------------------------------------------- nav
NY = 527
g = line_stroke(GREY)

cx = 118
rounded_poly("Home", [(cx, NY - 13), (cx + 12, NY - 4.5), (cx + 12, NY + 12),
                      (cx - 12, NY + 12), (cx - 12, NY - 4.5)],
             [4, 3.5, 5.5, 5.5, 3.5], stroke=g)
rrect("Home door", cx - 0.8, NY + 1.5, 1.6, 5.5, 0.8, GREY)

cx = 203
rounded_poly("Chat", [(cx - 12.5, NY - 12.5), (cx + 12.5, NY - 12.5),
                      (cx + 12.5, NY + 12.5), (cx - 12.5, NY + 12.5)],
             [12.4, 12.4, 12.4, 2.5], stroke=g)

cx = 286.5
circle("Team back head", cx + 7.5, NY - 6.5, 4.6, INK)
rrect("Team back body", cx + 8.5, NY + 1.5, 9, 10.5, [1.5, 6.5, 3.5, 1.5], INK)
circle("Team front head", cx - 4, NY - 7, 5.8, INK)
rrect("Team front body", cx - 14, NY + 1.5, 20, 10.5, [7, 7, 3.5, 3.5], INK)

cx = 372
rrect("Tasks", cx - 12.5, NY - 12.5, 25, 25, 7.5, None, stroke=g)
rrect("Tasks line 1", cx - 5.5, NY - 4.3, 11, 1.6, 0.8, GREY)
rrect("Tasks line 2", cx - 5.5, NY + 2.7, 7, 1.6, 0.8, GREY)

for label, x in [("Home", 118), ("Chat", 203), ("Team", 286), ("Tasks", 372)]:
    on = label == "Team"
    text(f"Nav {label}", x, 562, label, 12.5, INK if on else GREY, 600 if on else 400, "center")

circle("Add button", 465, 540, 36, grad([(0, "#f3f3f3"), (1, "#ffffff")]))
shadow(15, 12, 24)
edge(1, opacity=90)
rrect("Add h", 455, 538.8, 20, 2.4, 1.2, INK)
rrect("Add v", 463.8, 530, 2.4, 20, 1.2, INK)

# ---------------------------------------------------------------- run
def build(background, out):
    new = {"width": W * S, "height": H * S, "background": background, "name": "members-card"}
    args = [CLI, "run", "--new", json.dumps(new)]
    for cid, params in cmds:
        args += ["--cmd", cid, "--params", json.dumps(params, separators=(",", ":"))]
    args += ["--out", str(out)]
    r = subprocess.run(args, capture_output=True, text=True, encoding="utf-8")
    errs = [l for l in (r.stdout + r.stderr).splitlines() if "error" in l.lower()]
    if r.returncode or errs:
        print(r.stdout[-3000:], r.stderr[-3000:])
        sys.exit(r.returncode or 1)
    print("wrote", out.name)


psd = HERE / "members-card.psd"
build("#ebebeb", psd)
build("transparent", HERE / "members-card-transparent.png")  # shadow keeps its alpha

r = subprocess.run([CLI, "convert", str(psd), str(HERE / "members-card.png")],
                   capture_output=True, text=True, encoding="utf-8")
print(r.stdout[-500:], r.stderr[-500:])
sys.exit(r.returncode)
