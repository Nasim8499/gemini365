"""Generates the store icon set: same teal/white/amber identity, crisp at every size."""
from PIL import Image, ImageDraw
import os

TEAL = (7, 94, 84)
TEAL_DARK = (4, 66, 59)
AMBER = (245, 158, 11)
WHITE = (255, 255, 255)
OUT = "public"

def mark(size, bleed=False):
    """Full-bleed artwork; when bleed=False the teal plate is inset with rounded corners."""
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if bleed:
        d.rectangle([0, 0, S, S], fill=TEAL)
        pad = 0
    else:
        r = int(S * 0.235)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=TEAL)
        pad = int(S * 0.06)

    # soft inner sheen
    sheen = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sheen)
    sd.ellipse([-S * 0.35, -S * 0.55, S * 0.95, S * 0.45], fill=(255, 255, 255, 26))
    img = Image.alpha_composite(img, sheen)
    d = ImageDraw.Draw(img)

    # document sheet, centred in the safe zone
    inner = int(S * (0.52 if bleed else 0.56))
    x0 = (S - inner) // 2
    y0 = (S - int(inner * 1.18)) // 2
    x1 = x0 + inner
    y1 = y0 + int(inner * 1.18)
    d.rounded_rectangle([x0, y0, x1, y1], radius=int(inner * 0.13), fill=WHITE)

    # text lines
    lx0 = x0 + int(inner * 0.17)
    lx1 = x1 - int(inner * 0.17)
    lh = int(inner * 0.062)
    for i, frac in enumerate((0.28, 0.42, 0.56)):
        ly = y0 + int(inner * frac)
        d.rounded_rectangle([lx0, ly, lx1 if i != 2 else lx0 + int((lx1 - lx0) * 0.6), ly + lh],
                            radius=lh // 2, fill=TEAL_DARK)

    # amber edit spark: the pencil-free "edit" cue
    cx, cy = x1 - int(inner * 0.06), y1 - int(inner * 0.06)
    rr = int(inner * 0.2)
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=AMBER)
    d.ellipse([cx - int(rr * 0.42), cy - int(rr * 0.42), cx + int(rr * 0.42), cy + int(rr * 0.42)],
              fill=WHITE)

    return img.resize((size, size), Image.LANCZOS)

def save(img, name):
    path = os.path.join(OUT, name)
    img.save(path, "PNG", optimize=True)
    print("wrote", path, img.size)

save(mark(192), "icon-192.png")
save(mark(512), "icon-512.png")
save(mark(512, bleed=True), "icon-maskable-512.png")
save(mark(180), "apple-touch-icon.png")
save(mark(32), "favicon-32.png")

# Play Console listing icon: 512x512, opaque, no alpha
store = Image.new("RGB", (512, 512), TEAL)
store.paste(mark(512, bleed=True).convert("RGB"), (0, 0))
os.makedirs("play-store/assets", exist_ok=True)
store.save("play-store/assets/play-icon-512.png", "PNG", optimize=True)
print("wrote play-store/assets/play-icon-512.png")
