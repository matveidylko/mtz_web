# -*- coding: utf-8 -*-
"""Скачивает шрифты Google Fonts в assets/fonts/ и генерирует src/css/fonts.css.

Нужен только при смене набора шрифтов/весов: сайт собирается без интернета.
Запуск: python tools/fetch_fonts.py
"""
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "assets" / "fonts"
CSS_OUT = ROOT / "src" / "css" / "fonts.css"

CSS_URL = (
    "https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700"
    "&family=JetBrains+Mono:wght@400;500;600;700&family=Russo+One&display=swap"
)
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)
# Кириллица для RU и латиница для EN; latin-ext/греческий/вьетнамский не нужны.
SUBSETS = {"cyrillic", "latin"}
SLUG = {"Golos Text": "golos-text", "JetBrains Mono": "jetbrains-mono", "Russo One": "russo-one"}


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read()


def main() -> int:
    css = fetch(CSS_URL).decode("utf-8")
    blocks = re.findall(r"/\* ([a-z-]+) \*/\s*@font-face \{(.*?)\}", css, re.S)

    entries: dict[tuple[str, str], dict] = {}
    for subset, body in blocks:
        if subset not in SUBSETS:
            continue
        family = re.search(r"font-family: '([^']+)'", body).group(1)
        weight = int(re.search(r"font-weight: (\d+)", body).group(1))
        url = re.search(r"url\((https://[^)]+\.woff2)\)", body).group(1)
        unicode_range = re.search(r"unicode-range: ([^;]+);", body).group(1).strip()
        key = (family, subset)
        entry = entries.setdefault(
            key,
            {"urls": set(), "weights": set(), "unicode_range": unicode_range},
        )
        entry["urls"].add(url)
        entry["weights"].add(weight)

    FONT_DIR.mkdir(parents=True, exist_ok=True)
    rules = []
    total = 0
    for (family, subset), entry in sorted(entries.items()):
        if len(entry["urls"]) != 1:
            print(f"error: {family}/{subset}: разные файлы на разные веса", file=sys.stderr)
            return 1
        url = next(iter(entry["urls"]))
        name = f"{SLUG.get(family, family.lower().replace(' ', '-'))}-{subset}.woff2"
        data = fetch(url)
        (FONT_DIR / name).write_bytes(data)
        total += len(data)
        weights = entry["weights"]
        weight_decl = f"{min(weights)} {max(weights)}" if len(weights) > 1 else str(min(weights))
        rules.append(
            "@font-face {\n"
            f"  font-family: '{family}';\n"
            "  font-style: normal;\n"
            f"  font-weight: {weight_decl};\n"
            "  font-display: swap;\n"
            f'  src: url("/assets/fonts/{name}") format("woff2");\n'
            "  unicode-range: " + entry["unicode_range"] + ";\n"
            "}"
        )
        print(f"  {name:34s} {len(data) / 1024:6.1f} KB  weights {weight_decl}")

    CSS_OUT.write_text(
        "/* Локальные шрифты (сгенерировано tools/fetch_fonts.py, не редактировать вручную). */\n\n"
        + "\n\n".join(rules)
        + "\n",
        encoding="utf-8",
    )
    print(f"done: {len(rules)} font files, {total / 1024:.0f} KB in assets/fonts/, {CSS_OUT.name} written")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
