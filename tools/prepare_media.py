#!/usr/bin/env python3
"""Prepare site media: gallery WebP, OG images, favicons and the web manifest.

Requires Pillow (pip install --user pillow). Run once after adding/replacing
source screenshots; the output in assets/img + src/static is committed.

Usage:  python tools/prepare_media.py
"""

from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = Path(r"D:\Matvei_Dylko\Технопарк\Проект Февраль 2026 МТЗ 82.1\Фото Видео")
IMG = ROOT / "assets" / "img"
GALLERY = IMG / "gallery"
STATIC = ROOT / "src" / "static"
SRC_PHOTOS = ROOT / "assets-src" / "photos"
SRC_SCREENS = ROOT / "assets-src" / "screenshots"

# id, source file in assets-src/screenshots, caption (RU)
GALLERY_ITEMS = [
    ("01-hall-overview", "Снимок экрана 2026-12-05 190901.png", "Выставочный зал: линейка техники"),
    ("02-tractor-hall", "Снимок экрана 2026-12-05 191101.png", "Трактор МТЗ 82.1 в зале"),
    ("03-tractor-front", "Снимок экрана 2026-12-05 193654.png", "Трактор, вид спереди"),
    ("04-plow-stand", "Снимок экрана 2026-12-05 192220.png", "Трактор с плугом у стенда"),
    ("05-plowing", "Снимок экрана 2026-12-06 181024.png", "Вспашка поля"),
    ("06-trailer", "Снимок экрана 2026-12-06 181913.png", "Трактор с прицепом"),
    ("07-mower", "Снимок экрана 2026-12-06 182637.png", "Косилка в работе"),
    ("08-cockpit", "Снимок экрана 2026-12-05 192834.png", "Рабочее место оператора"),
    ("09-dashboard", "Снимок экрана 2026-12-05 193137.png", "Приборная панель"),
    ("10-tools", "Снимок экрана 2026-12-05 193712.png", "Инструменты"),
    ("11-history-stand", "Снимок экрана 2026-12-05 190655.png", "Стенд «История создания»"),
    ("12-tractor-courtyard", "Снимок экрана 2026-12-06 181636.png", "Трактор во дворе мастерской"),
]

OG_HERO = "photo_2026-02-20_12-13-14.jpg"

BG = (22, 24, 28)
PAPER = (243, 239, 230)
AMBER = (213, 167, 79)
GREY = (183, 184, 180)
RED = (183, 32, 46)

FONT_DIR = Path(r"C:\Windows\Fonts")


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_DIR / name), size)


def spaced(draw: ImageDraw.ImageDraw, xy, text: str, fnt, fill, spacing: int) -> int:
    """Draw letter-spaced text; returns the width used."""
    x, y = xy
    for char in text:
        draw.text((x, y), char, font=fnt, fill=fill)
        x += draw.textlength(char, font=fnt) + spacing
    return int(x - xy[0])


def build_gallery() -> None:
    GALLERY.mkdir(parents=True, exist_ok=True)
    for slug, filename, _caption in GALLERY_ITEMS:
        source = SRC_SCREENS / filename
        with Image.open(source) as im:
            im = im.convert("RGB")
            full = im.copy()
            full.thumbnail((1600, 1600), Image.LANCZOS)
            full.save(GALLERY / f"{slug}.webp", "WEBP", quality=82, method=6)

            thumb = ImageOps.fit(im, (720, 405), Image.LANCZOS, centering=(0.5, 0.45))
            thumb.save(GALLERY / f"{slug}-720.webp", "WEBP", quality=80, method=6)
        print(f"  gallery  {slug}: {full.size} / 720x405")


def build_og(lang: str, out_name: str, kicker: str, title: str, subtitle: str, footer: str) -> None:
    width, height = 1200, 630
    canvas = Image.new("RGB", (width, height), BG)

    with Image.open(PHOTOS / OG_HERO) as im:
        photo = ImageOps.fit(im.convert("RGB"), (700, height), Image.LANCZOS, centering=(0.55, 0.4))

    # Soft fade of the photo into the dark left side.
    fade = Image.new("L", (260, height), 0)
    fade_draw = ImageDraw.Draw(fade)
    for x in range(260):
        fade_draw.line([(x, 0), (x, height)], fill=int(255 * (1 - x / 260)))
    canvas.paste(photo, (width - 700, 0))
    canvas.paste(Image.new("RGB", (260, height), BG), (width - 700, 0), fade)

    draw = ImageDraw.Draw(canvas)
    draw.rectangle([(0, 0), (width - 1, height - 1)], outline=(58, 63, 69), width=2)
    draw.rectangle([(64, 96), (70, 300)], fill=RED)

    spaced(draw, (98, 96), kicker, font("consola.ttf", 20), AMBER, 4)
    draw.text((94, 136), title, font=font("arialbd.ttf", 104), fill=PAPER)
    draw.rectangle([(98, 292), (218, 300)], fill=RED)
    draw.text((98, 330), subtitle, font=font("arial.ttf", 26), fill=GREY)
    draw.text((98, 540), footer, font=font("arial.ttf", 20), fill=(142, 148, 143))

    canvas.save(IMG / out_name, "JPEG", quality=88, optimize=True, progressive=True)
    print(f"  og       {out_name}")


def build_icons() -> None:
    for size, name in ((180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")):
        canvas = Image.new("RGB", (size, size), (22, 24, 28))
        draw = ImageDraw.Draw(canvas)
        pad = max(2, size // 16)
        draw.rectangle([(pad, pad), (size - pad - 1, size - pad - 1)], outline=RED, width=max(2, size // 16))
        draw.rectangle([(pad * 3, pad * 3), (pad * 3 + size // 4, pad * 3 + size // 7)], fill=RED)
        fnt = font("arialbd.ttf", int(size * 0.34))
        text = "82.1"
        tw = draw.textlength(text, font=fnt)
        draw.text(((size - tw) / 2, size * 0.44), text, font=fnt, fill=PAPER)
        canvas.save(STATIC / name, "PNG", optimize=True)
        print(f"  icon     {name}")

    manifest = {
        "name": "Интерактивная VR-модель МТЗ 82.1",
        "short_name": "МТЗ 82.1 VR",
        "description": "Проект Национального детского технопарка: VR-тренажёр трактора МТЗ 82.1.",
        "lang": "ru",
        "start_url": "/",
        "scope": "/",
        "display": "standalone",
        "background_color": "#16181c",
        "theme_color": "#16181c",
        "icons": [
            {"src": "/static/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "/static/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "/static/favicon.svg", "sizes": "any", "type": "image/svg+xml"},
        ],
    }
    (STATIC / "manifest.webmanifest").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print("  file     manifest.webmanifest")


def main() -> int:
    IMG.mkdir(parents=True, exist_ok=True)
    STATIC.mkdir(parents=True, exist_ok=True)
    build_gallery()
    build_og(
        "ru",
        "og-ru.jpg",
        "ИНТЕРАКТИВНАЯ VR-МОДЕЛЬ",
        "МТЗ 82.1",
        "12 локаций · устройство · физика · ИИ-ассистент",
        "Национальный детский технопарк · Минск · 2026",
    )
    build_og(
        "en",
        "og-en.jpg",
        "INTERACTIVE VR MODEL",
        "MTZ 82.1",
        "12 locations · anatomy · physics · AI assistant",
        "National Children's Technopark · Minsk · 2026",
    )
    build_icons()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
