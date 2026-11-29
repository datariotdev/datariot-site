#!/usr/bin/env python3
"""Render a Datariot editorial clip (1080x1920) on one flat background colour.

The background is the full-screen player colour (PLAYER_BACKGROUND in
src/components/VideoPlayer/playerTheme.ts), so in the app the edge of the video
disappears and the whole phone reads as one surface.

Layout, top to bottom:
  [cube mark] DATARIOT  |  CATEGORY      wordmark row
  Title, up to three lines               Outfit SemiBold
  footage in a rounded card              centred on the screen
  Footage · credit                       directly under the card, above the app's controls

Usage:
  python3 render.py --footage clip.mp4 --title "A 3D-Printed Rocket Engine Fires" \
      --category Engineering --credit "NASA Marshall Space Flight Center" --out out.mp4

  # Re-render an old clip that already has the navy card baked in:
  # cut the footage rectangle out of it first with --crop W:H:X:Y (source pixels).
  python3 render.py --footage old.mp4 --crop 1080:608:0:656 ...

  # Still frame only (for a quick look): --still preview.png [--at 2.0]

Needs ffmpeg/ffprobe on PATH and Pillow.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
FONTS = HERE / "fonts"
LOGO = REPO / "assets" / "logo.png"

W, H = 1080, 1920
MARGIN = 56
BACKGROUND = "#08090D"          # keep in sync with PLAYER_BACKGROUND
INK = (244, 246, 251)           # title / wordmark
ICE = (217, 228, 255)           # brand ice-blue (theme.colors.primary.brand)
MUTED = (139, 148, 166)         # credit / category
HAIRLINE = (255, 255, 255, 46)

WORDMARK_Y = 168                # below the app's close / FEED / options header
CARD_RADIUS = 30
CONTROLS_TOP = 1440             # app's like/comment/caption block starts around here


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONTS / name), size)


def tracked(draw: ImageDraw.ImageDraw, xy, text: str, fnt, fill, tracking: float) -> int:
    """Draw text with letter-spacing (em fraction). Returns the x after the last glyph."""
    x, y = xy
    spacing = fnt.size * tracking
    for i, ch in enumerate(text):
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += draw.textlength(ch, font=fnt) + (spacing if i < len(text) - 1 else 0)
    return round(x)


def tracked_width(draw, text, fnt, tracking) -> float:
    return sum(draw.textlength(c, font=fnt) for c in text) + fnt.size * tracking * (len(text) - 1)


def wrap(draw, text: str, fnt, width: int) -> list[str]:
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if draw.textlength(trial, font=fnt) <= width or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def probe(path: Path) -> tuple[int, int, bool]:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height", "-of", "json", str(path)],
        check=True, capture_output=True, text=True,
    ).stdout
    streams = json.loads(out)["streams"]
    video = next(s for s in streams if s["codec_type"] == "video")
    has_audio = any(s["codec_type"] == "audio" for s in streams)
    return video["width"], video["height"], has_audio


def layout_and_paint(title: str, category: str, credit: str, src_w: int, src_h: int):
    """Paint the static layer and return (image, card box)."""
    canvas = Image.new("RGBA", (W, H), BACKGROUND)
    draw = ImageDraw.Draw(canvas)
    inner = W - 2 * MARGIN

    # Wordmark row: cube mark, DATARIOT in the brand face, hairline, category.
    # Everything is centred on the mark by cap height, so mixed faces sit on one line.
    mark_h = 48
    mark = Image.open(LOGO).convert("RGBA")
    mark = mark.resize((round(mark.width * mark_h / mark.height), mark_h), Image.LANCZOS)
    canvas.alpha_composite(mark, (MARGIN, WORDMARK_Y))
    mid = WORDMARK_Y + mark_h / 2

    def cap_top(fnt) -> int:
        _, top, _, bottom = fnt.getbbox("H")
        return round(mid - (top + bottom) / 2)

    word = font("Syncopate-Bold.ttf", 28)
    x = tracked(draw, (MARGIN + mark.width + 20, cap_top(word)), "DATARIOT", word, INK, 0.14)
    if category:
        cat = font("SpaceGrotesk-Medium.ttf", 23)
        x += 26
        canvas.alpha_composite(Image.new("RGBA", (2, 30), HAIRLINE), (x, round(mid - 15)))
        tracked(draw, (x + 26, cap_top(cat)), category.upper(), cat, ICE, 0.16)

    # Title: shrink until it fits in three lines.
    top = WORDMARK_Y + mark_h + 60
    for size in (76, 68, 60, 54):
        tfont = font("Outfit-SemiBold.ttf", size)
        lines = wrap(draw, title, tfont, inner)
        if len(lines) <= 3:
            break
    lead = round(size * 1.08)
    for i, line in enumerate(lines):
        draw.text((MARGIN - 3, top + i * lead), line, font=tfont, fill=INK)
    title_bottom = top + len(lines) * lead

    # Footage card: full inner width, centred on screen, never under the title or the controls.
    card_w = inner
    card_h = round(card_w * src_h / src_w / 2) * 2
    max_h = CONTROLS_TOP - 80 - (title_bottom + 64)
    if card_h > max_h:
        card_h = max_h - max_h % 2
        card_w = round(card_h * src_w / src_h / 2) * 2
    card_x = (W - card_w) // 2
    card_y = max(title_bottom + 64, (H - card_h) // 2)
    card_y = min(card_y, CONTROLS_TOP - 80 - card_h)

    if credit:
        cfont = font("Outfit-Regular.ttf", 26)
        label = font("SpaceGrotesk-Medium.ttf", 19)
        cy = card_y + card_h + 26
        lx = tracked(draw, (card_x, cy + 5), "FOOTAGE", label, MUTED, 0.18)
        draw.text((lx + 16, cy), credit, font=cfont, fill=MUTED)

    return canvas.convert("RGB"), (card_x, card_y, card_w, card_h)


def rounded_mask(w: int, h: int, r: int) -> Image.Image:
    scale = 4  # supersample for clean corners
    big = Image.new("L", (w * scale, h * scale), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, w * scale - 1, h * scale - 1), r * scale, fill=255)
    return big.resize((w, h), Image.LANCZOS)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--footage", required=True, type=Path)
    ap.add_argument("--title", required=True)
    ap.add_argument("--category", default="")
    ap.add_argument("--credit", default="", help='Source only, e.g. "NASA Marshall Space Flight Center"')
    ap.add_argument("--crop", help="W:H:X:Y crop of the source before placing it (to lift footage out of an old render)")
    ap.add_argument("--out", type=Path, help="Output .mp4")
    ap.add_argument("--still", type=Path, help="Write a single PNG frame instead of a video")
    ap.add_argument("--at", type=float, default=1.5, help="Timestamp for --still (seconds)")
    args = ap.parse_args()
    if not args.out and not args.still:
        ap.error("pass --out and/or --still")

    src_w, src_h, has_audio = probe(args.footage)
    if args.crop:
        cw, ch, *_ = (int(v) for v in args.crop.split(":"))
        src_w, src_h = cw, ch

    layer, (cx, cy, cw, ch) = layout_and_paint(args.title, args.category, args.credit, src_w, src_h)

    with tempfile.TemporaryDirectory() as tmp:
        crop = f"crop={args.crop}," if args.crop else ""
        mask = rounded_mask(cw, ch, CARD_RADIUS)

        if args.still:
            frame_png = Path(tmp) / "frame.png"
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-ss", str(args.at), "-i", str(args.footage),
                 "-vf", f"{crop}scale={cw}:{ch}:flags=lanczos", "-frames:v", "1", str(frame_png)],
                check=True,
            )
            still = layer.copy()
            still.paste(Image.open(frame_png).convert("RGB"), (cx, cy), mask)
            still.save(args.still)
            print(f"still  -> {args.still}")

        if args.out:
            # Footage drives the timeline: pad it onto the flat background, then lay the static
            # layer on top with a rounded window cut out where the card sits.
            top_png = Path(tmp) / "top.png"
            top = layer.convert("RGBA")
            window = Image.new("L", (W, H), 255)
            window.paste(Image.eval(mask, lambda a: 255 - a), (cx, cy))
            top.putalpha(window)
            top.save(top_png)
            graph = (
                f"[0:v]{crop}scale={cw}:{ch}:flags=lanczos,setsar=1,"
                f"pad={W}:{H}:{cx}:{cy}:color={BACKGROUND}[base];"
                f"[base][1:v]overlay=0:0:shortest=1,format=yuv420p[v]"
            )
            cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(args.footage), "-loop", "1", "-i", str(top_png),
                   "-filter_complex", graph, "-map", "[v]"]
            if has_audio:
                cmd += ["-map", "0:a", "-c:a", "aac", "-b:a", "160k"]
            cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                    "-movflags", "+faststart", "-shortest", str(args.out)]
            subprocess.run(cmd, check=True)
            print(f"video  -> {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
