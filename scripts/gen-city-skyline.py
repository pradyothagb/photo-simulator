# Generates src/assets/city-skyline.svg, an original hand-drawn style city
# skyline used as the City backdrop.
# Usage: python3 scripts/gen-city-skyline.py src/assets/city-skyline.svg
import random, math, sys
random.seed(7)
W, H = 1200, 900
GROUND = 760          # promenade top / building base
INK = "#2a2a2c"
out = []
def wob(v, a=0.9): return v + random.uniform(-a, a)
def line(x1, y1, x2, y2, w=2.0):
    # slightly wobbly hand-drawn line: one gentle midpoint bend
    mx, my = (x1 + x2) / 2 + random.uniform(-0.8, 0.8), (y1 + y2) / 2 + random.uniform(-0.8, 0.8)
    out.append(f'<path d="M{wob(x1):.1f} {wob(y1):.1f} Q{mx:.1f} {my:.1f} {wob(x2):.1f} {wob(y2):.1f}" stroke-width="{w}"/>')
def box(x, y, w, h, sw=2.3, fill="#fff"):
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="none"/>')
    line(x, y, x + w, y, sw); line(x + w, y, x + w, y + h, sw)
    line(x + w, y + h, x, y + h, sw); line(x, y + h, x, y, sw)

def windows(x, y, w, h, style):
    m = 10
    if style == "grid":
        cols = max(2, int(w // 26)); rows = max(2, int(h // 30))
        for i in range(1, cols): line(x + i * w / cols, y + m, x + i * w / cols, y + h - m, 1.3)
        for j in range(1, rows): line(x + m, y + j * h / rows, x + w - m, y + j * h / rows, 1.3)
    elif style == "bands":
        for yy in range(int(y + 14), int(y + h - 8), 14): line(x + 8, yy, x + w - 8, yy, 1.3)
    elif style == "vert":
        for xx in range(int(x + 12), int(x + w - 6), 13): line(xx, y + 12, xx, y + h - 10, 1.2)
    elif style == "dots":
        for yy in range(int(y + 18), int(y + h - 10), 24):
            for xx in range(int(x + 14), int(x + w - 8), 20):
                out.append(f'<rect x="{xx}" y="{yy}" width="6" height="8" fill="{INK}"/>')
    elif style == "panes":
        for yy in range(int(y + 14), int(y + h - 20), 34):
            for xx in range(int(x + 12), int(x + w - 20), 28):
                box(xx, yy, 16, 20, 1.2)

def building(x, w, h, style, top=None):
    y = GROUND - h
    box(x, y, w, h)
    windows(x, y, w, h, style)
    if top == "spire":
        cx = x + w / 2
        out.append(f'<path d="M{cx-14} {y} L{cx} {y-150} L{cx+14} {y} Z" fill="#fff" stroke="none"/>')
        line(cx - 14, y, cx, y - 150, 2.2); line(cx, y - 150, cx + 14, y, 2.2)
        box(cx - 26, y - 22, 52, 22, 2.0)
    elif top == "boxes":
        for i in range(3): box(x + 12 + i * (w - 24) / 3, y - 18, (w - 24) / 3 - 8, 18, 1.8)
    elif top == "step":
        box(x + w * 0.15, y - 40, w * 0.7, 40, 2.0); box(x + w * 0.3, y - 70, w * 0.4, 30, 2.0)
    elif top == "antenna":
        line(x + w * 0.7, y, x + w * 0.7, y - 70, 1.8); line(x + w * 0.7 - 10, y - 50, x + w * 0.7 + 10, y - 50, 1.4)
    elif top == "slant":
        out.append(f'<path d="M{x} {y} L{x} {y-50} L{x+w} {y-110} L{x+w} {y} Z" fill="#fff" stroke="none"/>')
        line(x, y, x, y - 50); line(x, y - 50, x + w, y - 110); line(x + w, y - 110, x + w, y)
        windows(x, y - 45, w, 45, "grid")

def tree(cx, base, r):
    line(cx, base, cx, base - r * 1.2, 2.0)
    line(cx, base - r * 0.8, cx - r * 0.35, base - r * 1.25, 1.4)
    line(cx, base - r * 0.9, cx + r * 0.3, base - r * 1.35, 1.4)
    # scalloped crown
    n = 9; pts = []
    for i in range(n + 1):
        a = math.pi * 2 * i / n
        pts.append((cx + math.cos(a) * r, base - r * 1.45 + math.sin(a) * r * 0.85))
    d = f"M{pts[0][0]:.1f} {pts[0][1]:.1f} "
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        dx, dy = mx - cx, my - (base - r * 1.45)
        k = 1.35
        d += f"Q{cx + dx * k:.1f} {base - r * 1.45 + dy * k:.1f} {x2:.1f} {y2:.1f} "
    out.append(f'<path d="{d}Z" fill="#fff" stroke-width="2"/>')
    for i in range(3):
        a = random.uniform(0, math.pi * 2)
        x0, y0 = cx + math.cos(a) * r * 0.45, base - r * 1.45 + math.sin(a) * r * 0.4
        out.append(f'<path d="M{x0-6:.1f} {y0:.1f} q3 -5 6 0 q3 -5 6 0" stroke-width="1.3"/>')

def bush(x, base, w):
    d = f"M{x} {base} "
    n = int(w // 18)
    for i in range(n):
        x1 = x + i * w / n; x2 = x + (i + 1) * w / n
        d += f"Q{(x1+x2)/2:.1f} {base - random.uniform(22, 32):.1f} {x2:.1f} {base} "
    out.append(f'<path d="{d}" fill="#fff" stroke-width="2"/>')

# ---- back row (taller, behind) ----
back = [
    (20, 120, 470, "grid", None), (150, 95, 560, "vert", "boxes"), (262, 120, 560, "vert", "spire"),
    (395, 105, 430, "grid", "slant"), (520, 80, 360, "dots", "antenna"),
    (700, 110, 420, "grid", None), (825, 90, 520, "bands", "step"), (930, 115, 600, "vert", "boxes"),
    (1060, 125, 450, "grid", "antenna"),
]
for x, w, h, s, t in back: building(x, w, h, s, t)
# ---- front row (lower, overlapping) ----
front = [
    (0, 110, 230, "bands", None), (95, 90, 300, "dots", None), (205, 140, 200, "panes", None),
    (360, 160, 150, "grid", None), (540, 110, 230, "dots", "antenna"), (660, 150, 170, "bands", None),
    (820, 120, 260, "dots", None), (950, 170, 160, "panes", None), (1110, 90, 280, "grid", None),
]
for x, w, h, s, t in front: building(x, w, h, s, t)
# lamp posts
for x in (420, 470, 760, 800):
    line(x, GROUND, x, GROUND - 70, 1.8); out.append(f'<circle cx="{x}" cy="{GROUND-74}" r="6" fill="#fff" stroke-width="1.8"/>')
# trees & bushes along the front
for cx, r in ((60, 40), (170, 48), (310, 36), (610, 44), (880, 40), (1040, 48), (1160, 36)):
    tree(cx, GROUND, r)
for x, w in ((120, 90), (500, 70), (700, 110), (980, 80)):
    bush(x, GROUND, w)
# promenade + railing
box(-5, GROUND, 1210, 22, 2.4)
for xx in range(10, 1200, 22): line(xx, GROUND - 26, xx, GROUND, 1.1)
line(0, GROUND - 26, 1200, GROUND - 26, 1.6)
# water
for i in range(14):
    y = GROUND + 40 + i * 9 + random.uniform(-2, 2)
    x0 = random.uniform(0, 900); L = random.uniform(80, 260)
    line(x0, y, x0 + L, y, 1.2)

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
       f'<rect width="{W}" height="{H}" fill="#fff"/>'
       f'<g fill="none" stroke="{INK}" stroke-linecap="round" stroke-linejoin="round">' + "".join(out) + '</g></svg>')
open(sys.argv[1], "w").write(svg)
print(len(svg))
