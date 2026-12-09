#!/usr/bin/env python3
"""Build-time deterministic 1200x630 PNG Open Graph card generator (Change 254).

Reads canonical EGE topics and published mini-courses via Node so card titles and
summaries stay in sync with ``exam-topics.mjs`` and ``course-publication.mjs``.

Usage:
    python3 -I scripts/generate_og_cards.py          # write apps/web/public/og/*.png
    python3 -I scripts/generate_og_cards.py --check  # fail if any card is missing or stale
"""

from __future__ import annotations

import argparse
import io
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "apps/web/public/og"
WIDTH, HEIGHT = 1200, 630

# DESIGN.md palette
BG = (248, 248, 246)
GRID = (236, 234, 228)
LINE = (230, 228, 222)
INK = (23, 25, 30)
INK_SOFT = (63, 69, 80)
MUTED = (77, 83, 94)
WATERMARK = (232, 230, 224)
LOGO_ORANGE = (255, 106, 0)

THEMES = {
    "ege": {
        "bar": (255, 106, 0),
        "pill_bg": (255, 234, 219),
        "pill_fg": (181, 71, 0),
    },
    "python": {
        "bar": (63, 106, 166),
        "pill_bg": (227, 237, 247),
        "pill_fg": (43, 76, 120),
    },
    "excel": {
        "bar": (52, 122, 102),
        "pill_bg": (230, 240, 228),
        "pill_fg": (43, 92, 79),
    },
}

FONT_BOLD_CANDIDATES = (
    "/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
)
FONT_MED_CANDIDATES = (
    "/usr/share/fonts/truetype/ubuntu/Ubuntu-M.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
)
FONT_REG_CANDIDATES = (
    "/usr/share/fonts/truetype/ubuntu/Ubuntu-R.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
)


def _font(candidates: tuple[str, ...], size: int) -> ImageFont.FreeTypeFont:
    for candidate in candidates:
        if Path(candidate).is_file():
            return ImageFont.truetype(candidate, size=size)
    raise RuntimeError(f"No Cyrillic TrueType font found among {candidates}")


def _load_specs() -> list[dict[str, str]]:
    js = r"""
import { examTopicDefinitions } from "./apps/web/src/shared/config/exam-topics.mjs";
import { coursePublications } from "./apps/web/src/entities/course/content/course-publication.mjs";

const cards = [];
for (const topic of examTopicDefinitions) {
  const first = topic.taskNumbers[0];
  const last = topic.taskNumbers[topic.taskNumbers.length - 1];
  const range = first === last ? `${first}` : `${first}–${last}`;
  const slugRange = first === last ? `${first}` : `${first}-${last}`;
  cards.push({
    filename: `ege-${slugRange}.png`,
    theme: "ege",
    badge: first === last ? `ЗАДАНИЕ ${range} · ЕГЭ 2027` : `ЗАДАНИЯ ${range} · ЕГЭ 2027`,
    title: topic.title,
    summary: topic.summary,
    watermark: range,
    footerNote: "теория, схемы и задачи с проверкой",
  });
}
for (const course of coursePublications) {
  if (course.status !== "published") continue;
  const isPython = course.id === "python";
  cards.push({
    filename: `course-${course.routeSlug}.png`,
    theme: isPython ? "python" : "excel",
    badge: isPython ? "МИНИ-КУРС · PYTHON" : "МИНИ-КУРС · EXCEL",
    title: course.title,
    summary: course.summary,
    watermark: isPython ? "PY" : "XL",
    footerNote: "пошаговые уроки и практика для ЕГЭ",
  });
}
console.log(JSON.stringify(cards));
"""
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", js],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


def _wrap_lines(
    draw: ImageDraw.ImageDraw,
    text: str,
    font: ImageFont.FreeTypeFont,
    max_width: int,
    max_lines: int,
) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=font) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    if len(lines) <= max_lines:
        return lines
    kept = lines[:max_lines]
    tail = kept[-1]
    while tail and draw.textlength(f"{tail}…", font=font) > max_width:
        tail = tail.rsplit(" ", 1)[0] if " " in tail else tail[:-1]
    kept[-1] = f"{tail.rstrip('.,:;—–-')}…"
    return kept


def _draw_brand_mark(canvas: Image.Image, x: int, y: int) -> None:
    """Draw the three stacked Kodumka stones cleanly at 4x supersampling."""
    scale = 4
    w, h = 44 * scale, 56 * scale
    mark = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(mark)
    # Top orange stone
    d.ellipse((11 * scale, 4 * scale, 35 * scale, 18 * scale), fill=LOGO_ORANGE + (255,))
    # Middle ink stone
    d.ellipse((8 * scale, 21 * scale, 36 * scale, 35 * scale), fill=INK + (255,))
    # Bottom ink stone
    d.ellipse((3 * scale, 38 * scale, 41 * scale, 54 * scale), fill=INK + (255,))
    mark = mark.resize((44, 56), Image.Resampling.LANCZOS)
    canvas.paste(mark, (x, y), mark)


def render_card(spec: dict[str, str]) -> bytes:
    img = Image.new("RGB", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(img)
    theme = THEMES[spec["theme"]]

    # Subtle Kodumka notebook grid
    for gx in range(48, WIDTH, 48):
        draw.line([(gx, 0), (gx, HEIGHT)], fill=GRID, width=1)
    for gy in range(48, HEIGHT, 48):
        draw.line([(0, gy), (WIDTH, gy)], fill=GRID, width=1)

    # Left accent bar
    draw.rectangle([(0, 0), (14, HEIGHT)], fill=theme["bar"])

    # Large watermark on the right
    wm_font = _font(FONT_BOLD_CANDIDATES, 210 if len(spec["watermark"]) <= 2 else 155)
    wm_w = draw.textlength(spec["watermark"], font=wm_font)
    draw.text(
        (WIDTH - wm_w - 72, HEIGHT - 320),
        spec["watermark"],
        fill=WATERMARK,
        font=wm_font,
    )

    # Top-left pill badge
    pill_font = _font(FONT_BOLD_CANDIDATES, 22)
    badge = spec["badge"]
    pad_x, pad_y = 20, 11
    badge_w = int(draw.textlength(badge, font=pill_font))
    pill_box = (84, 72, 84 + badge_w + pad_x * 2, 72 + 26 + pad_y * 2)
    draw.rounded_rectangle(pill_box, radius=24, fill=theme["pill_bg"])
    draw.text((84 + pad_x, 72 + pad_y), badge, fill=theme["pill_fg"], font=pill_font)

    # Top-right brand lockup
    brand_font = _font(FONT_BOLD_CANDIDATES, 32)
    brand_w = int(draw.textlength("Кодумка", font=brand_font))
    brand_x = WIDTH - 84 - brand_w
    _draw_brand_mark(img, brand_x - 56, 66)
    draw.text((brand_x, 77), "Кодумка", fill=INK, font=brand_font)

    # Title (up to 2 lines, adaptive size for very long titles)
    title_size = 58 if len(spec["title"]) <= 34 else 50
    title_font = _font(FONT_BOLD_CANDIDATES, title_size)
    title_lines = _wrap_lines(draw, spec["title"], title_font, max_width=920, max_lines=2)
    ty = 178
    for line in title_lines:
        draw.text((84, ty), line, fill=INK, font=title_font)
        ty += int(title_size * 1.2)

    # Summary (up to 3 lines)
    body_font = _font(FONT_REG_CANDIDATES, 28)
    summary_lines = _wrap_lines(draw, spec["summary"], body_font, max_width=860, max_lines=3)
    sy = ty + 24
    for line in summary_lines:
        draw.text((84, sy), line, fill=INK_SOFT, font=body_font)
        sy += 40

    # Bottom bar
    draw.line([(84, HEIGHT - 102), (WIDTH - 84, HEIGHT - 102)], fill=LINE, width=2)
    domain_font = _font(FONT_BOLD_CANDIDATES, 25)
    note_font = _font(FONT_MED_CANDIDATES, 23)
    draw.text((84, HEIGHT - 76), "kodumka.ru", fill=INK, font=domain_font)
    domain_w = int(draw.textlength("kodumka.ru", font=domain_font))
    draw.text(
        (84 + domain_w + 16, HEIGHT - 74),
        f"· {spec['footerNote']}",
        fill=MUTED,
        font=note_font,
    )

    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Generate or verify 1200x630 PNG OG cards.")
    parser.add_argument(
        "--check", action="store_true", help="Fail if any card is missing or stale."
    )
    args = parser.parse_args(argv)

    specs = _load_specs()
    expected_names = {spec["filename"] for spec in specs}
    if not args.check:
        OUT_DIR.mkdir(parents=True, exist_ok=True)

    stale: list[str] = []
    for spec in specs:
        target = OUT_DIR / spec["filename"]
        data = render_card(spec)
        if args.check:
            if not target.is_file() or target.read_bytes() != data:
                stale.append(spec["filename"])
        else:
            target.write_bytes(data)

    if args.check:
        extras = (
            sorted(p.name for p in OUT_DIR.glob("*.png") if p.name not in expected_names)
            if OUT_DIR.is_dir()
            else []
        )
        if stale or extras:
            print(f"OG cards stale={stale} extras={extras}", file=sys.stderr)
            return 1
        print(f"OG cards OK ({len(specs)} cards, 1200x630 PNG)")
        return 0

    print(f"Generated {len(specs)} OG cards in {OUT_DIR.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
