"""Draws the SSS Ops logo (a railway track running to the horizon) and writes every app icon.
Original mark, drawn in code so it can be regenerated: python scripts/make-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

NAVY, SAFFRON, PAPER = (20, 33, 61, 255), (232, 163, 61, 255), (247, 245, 240, 255)
OUT = Path(__file__).resolve().parent.parent / "assets"
SS = 4  # supersample for smooth edges


def mark(size, rail=PAPER, sleeper=SAFFRON, sun=SAFFRON, scale=1.0):
    """Transparent square with the track mark; scale shrinks it toward the centre (adaptive-icon safe zone)."""
    S = size * SS
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2

    def P(x, y):  # unit coords (0..1) -> pixels, scaled about the centre
        return (c + (x - 0.5) * S * scale, c + (y - 0.5) * S * scale)

    vx, vy = 0.5, 0.14          # vanishing point
    bottom, top = 0.84, 0.27    # where the drawn track starts/ends
    half_b = 0.24               # half gauge at the bottom

    def gauge(y):  # half gauge shrinks linearly toward the vanishing point
        return half_b * (y - vy) / (bottom - vy)

    # "signal" sun on the horizon
    r = 0.085
    d.ellipse([*P(vx - r, vy + 0.03 - r), *P(vx + r, vy + 0.03 + r)], fill=sun)

    # sleepers, spaced in perspective (equal steps in 1/depth)
    n = 6
    tfar = (top - vy) / (bottom - vy)
    for k in range(n):
        t = tfar ** (k / (n - 1))  # geometric spacing: reads as depth without bunching
        y = vy + t * (bottom - vy)
        g = gauge(y) * 1.32
        h = 0.042 * t
        d.rounded_rectangle([*P(vx - g, y - h / 2), *P(vx + g, y + h / 2)], radius=h * S * scale / 2, fill=sleeper)

    # rails: tapered quads from the bottom to the top of the drawn track
    for side in (-1, 1):
        wb, wt = 0.055, 0.022
        xb, xt = vx + side * gauge(bottom), vx + side * gauge(top)
        d.polygon([P(xb - wb / 2, bottom + 0.02), P(xb + wb / 2, bottom + 0.02), P(xt + wt / 2, top), P(xt - wt / 2, top)], fill=rail)
    return im.resize((size, size), Image.LANCZOS)


def on(bg, size, radius=0.0, **kw):
    S = size * SS
    base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(base).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * radius), fill=bg)
    base = base.resize((size, size), Image.LANCZOS)
    base.alpha_composite(mark(size, **kw))
    return base


if __name__ == "__main__":
    on(NAVY, 1024).save(OUT / "icon.png")                                     # store / legacy icon (OS rounds it)
    mark(1024, scale=0.72).save(OUT / "android-icon-foreground.png")          # adaptive: keep inside the 66% safe zone
    Image.new("RGBA", (1024, 1024), NAVY).save(OUT / "android-icon-background.png")
    white = (255, 255, 255, 255)
    mark(1024, rail=white, sleeper=white, sun=white, scale=0.72).save(OUT / "android-icon-monochrome.png")
    mark(1024, scale=0.8).save(OUT / "splash-icon.png")
    on(NAVY, 196, radius=0.22).save(OUT / "favicon.png")
    on(NAVY, 512, radius=0.22).save(OUT / "logo-512.png")                     # for WhatsApp / docs
    print("icons written to", OUT)
