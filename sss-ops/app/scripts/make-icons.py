"""Builds every app/website icon from the company's round SSS logo (assets/brand/sss-logo-source.jpg).
Run: python sss-ops/app/scripts/make-icons.py   (writes app assets + website public/ and src/app/icon.png)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parent.parent
ROOT = APP.parent.parent
SRC = APP / "assets" / "brand" / "sss-logo-source.jpg"
WHITE = (255, 255, 255, 255)


def disc():
    """Crop the logo to its outer ring, clean the JPEG-grey background to white, transparent outside the ring."""
    im = Image.open(SRC).convert("RGB")
    a = np.asarray(im).astype(int)
    ink = (a.min(axis=2) < 170)                      # blue/red strokes
    ys, xs = np.where(ink)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    r = max(xs.max() - xs.min(), ys.max() - ys.min()) / 2 + 4
    im = im.crop((int(cx - r), int(cy - r), int(cx + r), int(cy + r)))
    a = np.asarray(im).astype(int)
    a[a.min(axis=2) > 200] = 255                     # paper/jpeg noise -> pure white
    im = Image.fromarray(a.astype(np.uint8)).convert("RGBA")
    S = im.width
    mask = Image.new("L", (S * 4, S * 4), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, S * 4 - 1, S * 4 - 1], fill=255)
    im.putalpha(mask.resize((S, S), Image.LANCZOS))
    return im


def placed(logo, size, scale, bg=None):
    canvas = Image.new("RGBA", (size, size), bg or (0, 0, 0, 0))
    s = int(size * scale)
    canvas.alpha_composite(logo.resize((s, s), Image.LANCZOS), ((size - s) // 2, (size - s) // 2))
    return canvas


def mono(logo):
    """White silhouette of the strokes (Android themed icons)."""
    a = np.asarray(logo).astype(int)
    ink = (a[:, :, :3].min(axis=2) < 170) & (a[:, :, 3] > 0)
    out = np.zeros_like(a); out[ink] = [255, 255, 255, 255]
    return Image.fromarray(out.astype(np.uint8)).filter(ImageFilter.SMOOTH)


if __name__ == "__main__":
    logo = disc()
    A = APP / "assets"
    placed(logo, 1024, 0.86, WHITE).save(A / "icon.png")                 # legacy/store icon, OS masks it
    placed(logo, 1024, 0.64).save(A / "android-icon-foreground.png")     # adaptive: inside the 66% safe zone
    Image.new("RGBA", (1024, 1024), WHITE).save(A / "android-icon-background.png")
    placed(mono(logo), 1024, 0.64).save(A / "android-icon-monochrome.png")
    placed(logo, 1024, 0.7).save(A / "splash-icon.png")
    placed(logo, 196, 1.0).save(A / "favicon.png")
    placed(logo, 512, 1.0).save(A / "logo-512.png")                      # in-app (login, loading)
    (ROOT / "public").mkdir(exist_ok=True)
    placed(logo, 512, 1.0).save(ROOT / "public" / "logo.png")            # website header
    placed(logo, 512, 0.92, WHITE).save(ROOT / "src" / "app" / "icon.png")   # Next.js favicon convention
    placed(logo, 180, 0.9, WHITE).convert("RGB").save(ROOT / "src" / "app" / "apple-icon.png")
    print("icons written")
