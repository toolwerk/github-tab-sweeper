#!/usr/bin/env python3
"""Render extension/icons/icon-{16,32,48,128}.png. Same design as assets/icon.svg."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
K = 8                       # supersampling factor on a 128-unit canvas
N = 128 * K

def u(v):
    return int(round(v * K))

# background: diagonal gradient #a371f7 -> #6639ba inside a rounded square
a, b = (0xa3, 0x71, 0xf7), (0x66, 0x39, 0xba)
grad = Image.new("RGBA", (N, N))
px = grad.load()
for y in range(N):
    for x in range(N):
        t = (x + y) / (2 * N - 2)
        px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
mask = Image.new("L", (N, N), 0)
ImageDraw.Draw(mask).rounded_rectangle([u(4), u(4), u(124), u(124)], radius=u(28), fill=255)
img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
img.paste(grad, (0, 0), mask)

d = ImageDraw.Draw(img)
white = (255, 255, 255, 255)
soft = (255, 255, 255, 220)

def line(p, q, w, col):
    d.line([p, q], fill=col, width=w)
    r = w / 2
    for cx, cy in (p, q):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)

# sweep lines
for x1, y in ((16, 46), (12, 64), (16, 82)):
    line((u(x1), u(y)), (u(36), u(y)), u(9), soft)

# ring
cx, cy, r, w = 78, 64, 34, 11
d.ellipse([u(cx - r - w / 2), u(cy - r - w / 2), u(cx + r + w / 2), u(cy + r + w / 2)], fill=white)
d.ellipse([u(cx - r + w / 2), u(cy - r + w / 2), u(cx + r - w / 2), u(cy + r - w / 2)], fill=(0, 0, 0, 0))
# re-fill ring interior with background
inner = Image.new("L", (N, N), 0)
ImageDraw.Draw(inner).ellipse([u(cx - r + w / 2), u(cy - r + w / 2), u(cx + r - w / 2), u(cy + r - w / 2)], fill=255)
img.paste(grad, (0, 0), inner)
d = ImageDraw.Draw(img)

# check mark
pts = [(63, 65), (73, 75), (93, 54)]
for p, q in zip(pts, pts[1:]):
    line((u(p[0]), u(p[1])), (u(q[0]), u(q[1])), u(11), white)

out = ROOT / "extension" / "icons"
out.mkdir(parents=True, exist_ok=True)
for s in (16, 32, 48, 128):
    img.resize((s, s), Image.LANCZOS).save(out / f"icon-{s}.png")
print("ok")
