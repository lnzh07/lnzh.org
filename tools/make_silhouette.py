"""Crop a hand-drawn clipart to its ink and emit its filled silhouette.

On the homepage sky (assets/js/universe.js) a drawing hides the stars behind it
with its own shape, not its bounding box: style.css paints var(--paper) through
<name>-mask.png just behind the art. Line art is mostly transparent between its
strokes, so the mask is the drawing with its insides filled: gaps in the pen
line are closed first, then everything the outside can't reach counts as inside.

  - crops <name>.png and its -dark / -nebula siblings to the ink (same box),
    and with --width scales them down to that many px wide (sky icons are small)
  - writes <name>-mask.png (white, alpha = silhouette, a hair wider than the ink)

Run:  uv run --quiet --with pillow python3 tools/make_silhouette.py assets/clipart/cigarette.png --width 440
Re-run it whenever the drawing changes (an already-cropped, already-sized file stays put).
"""
from __future__ import annotations

import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

INK = 64          # alpha above this counts as pen
CLOSE = 7         # px (final size): pen gaps this wide get bridged before filling
HALO = 3          # px (final size): the silhouette reaches this far past the ink
MARGIN = 12       # px of air kept around the ink when cropping (source size)


def main(path: str, width: int | None) -> None:
    stem, ext = os.path.splitext(path)
    siblings = [p for p in (path, stem + "-dark" + ext, stem + "-nebula" + ext) if os.path.exists(p)]

    ink = Image.open(path).convert("RGBA").getchannel("A").point(lambda a: 255 if a > INK else 0)
    box = ink.getbbox()
    if box is None:
        sys.exit(f"{path}: no ink found")
    w, h = ink.size
    box = (max(0, box[0] - MARGIN), max(0, box[1] - MARGIN),
           min(w, box[2] + MARGIN), min(h, box[3] + MARGIN))
    ink = ink.crop(box)
    size = ink.size
    if width and width < ink.width:
        size = (width, round(ink.height * width / ink.width))
    for p in siblings:
        img = Image.open(p).crop(box)
        if img.size != size:
            img = img.resize(size, Image.Resampling.LANCZOS)
        img.save(p, optimize=True)
    # Build the silhouette from the scaled ink, so CLOSE/HALO are in final pixels.
    ink = Image.open(path).convert("RGBA").getchannel("A").point(lambda a: 255 if a > INK else 0)

    # Bridge pen gaps, flood the outside from a 1px border, keep what it missed.
    grow = ink.filter(ImageFilter.MaxFilter(2 * CLOSE + 1))
    pad = Image.new("L", (grow.width + 2, grow.height + 2), 0)
    pad.paste(grow, (1, 1))
    ImageDraw.floodfill(pad, (0, 0), 128)
    inside = pad.crop((1, 1, pad.width - 1, pad.height - 1)).point(lambda v: 0 if v == 128 else 255)
    # Undo most of the bridging growth, leaving a thin halo past the ink.
    shape = inside.filter(ImageFilter.MinFilter(2 * (CLOSE - HALO) + 1))
    shape = ImageChops.lighter(shape, ink.filter(ImageFilter.MaxFilter(2 * HALO + 1)))

    mask = Image.new("RGBA", shape.size, (255, 255, 255, 0))
    mask.putalpha(shape)
    mask.save(stem + "-mask" + ext, optimize=True)
    print(f"cropped {len(siblings)} file(s) to {shape.size[0]}x{shape.size[1]}; wrote {stem}-mask{ext}")


if __name__ == "__main__":
    args = sys.argv[1:]
    width = None
    if "--width" in args:
        i = args.index("--width")
        width = int(args[i + 1])
        del args[i:i + 2]
    if len(args) != 1:
        sys.exit(__doc__)
    main(args[0], width)
