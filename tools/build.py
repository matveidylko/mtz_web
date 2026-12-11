#!/usr/bin/env python3
"""Static site builder for the MTZ 82.1 VR project page.

No third-party dependencies: reads JSON content + HTML templates and writes a
deployable site into dist/.

Usage:  python tools/build.py
"""

from __future__ import annotations

import html
import hashlib
import json
import re
import shutil
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
TEMPLATES = SRC / "templates"
CONTENT = SRC / "content"
DIST = ROOT / "dist"

# Cloudflare Web Analytics: вставить токен из панели Cloudflare (Workers & Pages →
# Web Analytics → сайт → JS snippet). Пусто — сниппет в страницы не попадает.
CF_ANALYTICS_TOKEN = ""

TAG_RE = re.compile(r"{%\s*(.*?)\s*%}", re.S)
VAR_RE = re.compile(r"{{\s*(.*?)\s*}}", re.S)


# ---------------------------------------------------------------- template engine


def tokenize(text: str):
    out = []
    pos = 0
    for match in TAG_RE.finditer(text):
        if match.start() > pos:
            out.append(("text", text[pos:match.start()]))
        out.append(("tag", match.group(1).strip()))
        pos = match.end()
    if pos < len(text):
        out.append(("text", text[pos:]))
    return out


def parse(tokens, i=0, endtags=()):
    nodes = []
    while i < len(tokens):
        kind, value = tokens[i]
        if kind == "text":
            nodes.append(("text", value))
            i += 1
            continue
        head = value.split(None, 1)[0] if value else ""
        if head in endtags:
            return nodes, i, value
        if head == "for":
            match = re.match(r"for\s+(\w+)\s+in\s+([\w.]+)$", value)
            if not match:
                raise ValueError(f"bad for-tag: {value}")
            body, i, _ = parse(tokens, i + 1, ("endfor",))
            nodes.append(("for", match.group(1), match.group(2), body))
            i += 1
            continue
        if head == "if":
            cond = value[2:].strip()
            body, i, end = parse(tokens, i + 1, ("else", "endif"))
            alt = []
            if end.startswith("else"):
                alt, i, _ = parse(tokens, i + 1, ("endif",))
            nodes.append(("if", cond, body, alt))
            i += 1
            continue
        if head == "include":
            match = re.match(r'include\s+"([^"]+)"', value)
            if not match:
                raise ValueError(f"bad include-tag: {value}")
            nodes.append(("include", match.group(1)))
            i += 1
            continue
        raise ValueError(f"unknown tag: {value}")
    return nodes, i, ""


def resolve(expr: str, ctx):
    expr = expr.strip()
    if (expr.startswith('"') and expr.endswith('"')) or (expr.startswith("'") and expr.endswith("'")):
        return expr[1:-1]
    value = ctx
    for part in expr.split("."):
        if isinstance(value, dict):
            value = value.get(part)
        else:
            return None
        if value is None:
            return None
    return value


def truthy(value) -> bool:
    if isinstance(value, (list, dict, str)):
        return bool(value)
    return value is not None and value is not False and value != 0


def eval_cond(cond: str, ctx) -> bool:
    cond = cond.strip()
    if cond.startswith("not "):
        return not truthy(resolve(cond[4:], ctx))
    if "==" in cond:
        left, right = cond.split("==", 1)
        return str(resolve(left, ctx)) == str(resolve(right, ctx))
    return truthy(resolve(cond, ctx))


def render_text(text: str, ctx) -> str:
    def sub(match):
        expr = match.group(1)
        raw = False
        filters = []
        if "|" in expr:
            expr, *filters = [part.strip() for part in expr.split("|")]
            raw = "safe" in filters
        value = resolve(expr, ctx)
        if value is None:
            return ""
        if "json" in filters:
            # Встраиваем JSON в <script>: "<" экранируем, чтобы строка не закрыла тег.
            return json.dumps(value, ensure_ascii=False).replace("<", "\\u003c")
        value = str(value)
        return value if raw else html.escape(value, quote=True)

    return VAR_RE.sub(sub, text)


def render_nodes(nodes, ctx) -> str:
    out = []
    for node in nodes:
        kind = node[0]
        if kind == "text":
            out.append(render_text(node[1], ctx))
        elif kind == "include":
            out.append(render_template(node[1], ctx))
        elif kind == "for":
            _, var, expr, body = node
            items = resolve(expr, ctx) or []
            for index, item in enumerate(items):
                local = dict(ctx)
                local[var] = item
                local["loop"] = {
                    "index": index + 1,
                    "first": index == 0,
                    "last": index == len(items) - 1,
                }
                out.append(render_nodes(body, local))
        elif kind == "if":
            _, cond, body, alt = node
            out.append(render_nodes(body if eval_cond(cond, ctx) else alt, ctx))
    return "".join(out)


def render_template(name: str, ctx) -> str:
    source = (TEMPLATES / name).read_text(encoding="utf-8")
    nodes, _, _ = parse(tokenize(source))
    return render_nodes(nodes, ctx)


# ---------------------------------------------------------------- build steps


def load_content(lang: str):
    path = CONTENT / f"{lang}.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def json_ld(data: dict) -> str:
    meta = data["meta"]
    team = data["team"]
    authors = [
        {"@type": "Person", "name": person["name"], "jobTitle": person["role"]}
        for person in team["authors"]
    ]
    payload = [
        {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": data["site"]["project"],
            "applicationCategory": "EducationalApplication",
            "operatingSystem": "Android (Meta Quest 2)",
            "inLanguage": meta["lang"],
            "url": meta["canonical"],
            "description": meta["description"],
            "author": authors,
            "creator": {
                "@type": "Organization",
                "name": data["site"].get("org", "Национальный детский технопарк"),
                "address": {
                    "@type": "PostalAddress",
                    "addressLocality": data["site"].get("city", "Минск"),
                    "addressCountry": "BY",
                },
            },
        },
        {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "inLanguage": meta["lang"],
            "url": meta["canonical"],
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": item["q"],
                    "acceptedAnswer": {"@type": "Answer", "text": item["a"]},
                }
                for item in data["faq"]["items"]
            ],
        },
    ]

    # Хлебные крошки: главная + разделы страницы (якоря).
    home_name = "Главная" if meta["lang"] == "ru" else "Home"
    crumbs = [{"@type": "ListItem", "position": 1, "name": home_name, "item": meta["canonical"]}]
    for index, item in enumerate(data.get("nav", []), start=2):
        crumbs.append(
            {
                "@type": "ListItem",
                "position": index,
                "name": item["label"],
                "item": meta["canonical"].split("#")[0] + item["href"],
            }
        )
    contacts = data.get("contacts") or {}
    if contacts.get("enabled"):
        crumbs.append(
            {
                "@type": "ListItem",
                "position": len(crumbs) + 1,
                "name": contacts["nav_label"],
                "item": meta["canonical"].split("#")[0] + "#contacts",
            }
        )
    payload.append(
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": crumbs,
        }
    )

    # VideoObject — только когда видео-блок включён.
    video = data.get("video") or {}
    if video.get("enabled"):
        for item in video.get("items", []):
            payload.append(
                {
                    "@context": "https://schema.org",
                    "@type": "VideoObject",
                    "name": item["title"],
                    "description": item["desc"],
                    "thumbnailUrl": f"https://img.youtube.com/vi/{item['id']}/hqdefault.jpg",
                    "embedUrl": f"https://www.youtube-nocookie.com/embed/{item['id']}",
                    "inLanguage": meta["lang"],
                }
            )

    return json.dumps(payload, ensure_ascii=False, indent=2)


def apply_root(data: dict, root: str) -> dict:
    """Делает пути в контенте относительными к корню сайта.

    root = "" для страницы в корне (RU) и "../" для вложенной (EN):
    так сайт одинаково работает и в корне домена, и в подкаталоге
    (например, matveidylko.github.io/mtz_web/).
    """
    data = dict(data)
    meta = dict(data["meta"])
    meta["switch_href"] = root + meta["switch_href"].lstrip("/")
    data["meta"] = meta
    data["root"] = root

    for section, fields in (("gallery", ("src", "thumb")), ("docs", ("href",))):
        block = data.get(section)
        if not block:
            continue
        block = json.loads(json.dumps(block, ensure_ascii=False))
        for item in block["items"]:
            for field in fields:
                value = item.get(field, "")
                if value and not value.startswith(("http://", "https://", "//")):
                    item[field] = root + value.lstrip("/")
        data[section] = block
    return data


def build_page(lang: str, data: dict, out_dir: Path, root: str = "") -> None:
    data = apply_root(data, root)
    data["jsonld"] = json_ld(data)
    data["cf_analytics"] = CF_ANALYTICS_TOKEN
    page = render_template("base.html", data)
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "index.html").write_text(page, encoding="utf-8")
    print(f"  page  {out_dir / 'index.html'}")


def copy_files() -> None:
    css_dir = DIST / "assets" / "css"
    js_dir = DIST / "assets" / "js"
    css_dir.mkdir(parents=True, exist_ok=True)
    js_dir.mkdir(parents=True, exist_ok=True)

    for path in (SRC / "css").glob("*.css"):
        shutil.copy2(path, css_dir / path.name)

    for path in (SRC / "js").glob("*.js"):
        if path.name.startswith("legacy-"):
            continue
        shutil.copy2(path, js_dir / path.name)

    facts = CONTENT / "chat-facts.json"
    if facts.exists():
        payload = json.loads(facts.read_text(encoding="utf-8"))
        (js_dir / "chat-facts.js").write_text(
            "export const CHAT_FACTS = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
            encoding="utf-8",
        )

    static_dir = DIST / "static"
    static_dir.mkdir(parents=True, exist_ok=True)
    for path in (SRC / "static").glob("*"):
        if path.is_file():
            shutil.copy2(path, static_dir / path.name)

    src_assets = SRC / "assets"
    if src_assets.exists():
        for path in src_assets.rglob("*"):
            if path.is_file():
                target = DIST / "assets" / path.relative_to(src_assets)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(path, target)

    assets = ROOT / "assets"
    if assets.exists():
        for path in assets.rglob("*"):
            if path.is_file():
                target = DIST / "assets" / path.relative_to(assets)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(path, target)

    models_dir = DIST / "models"
    models_dir.mkdir(parents=True, exist_ok=True)
    for path in (ROOT / "models").glob("*.glb"):
        shutil.copy2(path, models_dir / path.name)

    print("  assets copied")


SCREENSHOTS = ROOT / "assets-src" / "screenshots"
SHOT_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp"}


def build_screenshots_zip() -> None:
    """Pack all source screenshots into a downloadable archive.

    The originals live in assets-src/screenshots/ (not published as separate
    files); the site exposes them as a single ZIP in the Materials section.
    """
    if not SCREENSHOTS.exists():
        return
    files = sorted(
        path
        for path in SCREENSHOTS.rglob("*")
        if path.is_file() and path.suffix.lower() in SHOT_SUFFIXES
    )
    if not files:
        return
    target = DIST / "assets" / "docs" / "screenshots.zip"
    target.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for path in files:
            archive.write(path, arcname="screenshots/" + path.name)
    size = target.stat().st_size / 1024 / 1024
    print(f"  file  assets/docs/screenshots.zip ({len(files)} files, {size:.1f} MB)")


def build_manifest(base: str) -> None:
    """Записывает манифест PWA с абсолютными URL (важно для подкаталога на GitHub Pages)."""
    source = DIST / "static" / "manifest.webmanifest"
    if not source.exists():
        return
    manifest = json.loads(source.read_text(encoding="utf-8"))
    manifest["start_url"] = base + "/"
    manifest["scope"] = base + "/"
    for icon in manifest.get("icons", []):
        if icon.get("src", "").startswith("/"):
            icon["src"] = base + icon["src"]
    source.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("  file  static/manifest.webmanifest (base-aware)")


def build_404(ru: dict, en: dict | None) -> None:
    base = ru["meta"]["base"].rstrip("/")
    pages = [("ru", ru, DIST / "404.html", base + "/", base + "/en/")]
    if en is not None:
        pages.append(("en", en, DIST / "en" / "404.html", base + "/en/", base + "/"))
    for lang, data, target, home, other in pages:
        nf = data["not_found"]
        page = f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#16181c">
<meta name="robots" content="noindex">
<title>404 — {html.escape(data['site']['project'])}</title>
<link rel="icon" href="{base}/static/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{base}/assets/css/fonts.css">
<link rel="stylesheet" href="{base}/assets/css/site.css">
</head>
<body>
<main class="section light-texture" style="min-height:100vh;display:grid;place-items:center;text-align:center">
<div class="container">
<p class="section-index">{html.escape(nf['label'])}</p>
<h1 style="font-size:clamp(40px,10vw,96px);margin:0 0 18px">{html.escape(nf['title'])}</h1>
<p class="section-lead" style="margin:0 auto 28px">{html.escape(nf['lead'])}</p>
<p><a class="btn" href="{home}">{html.escape(nf['home'])}</a>
<a class="btn secondary" href="{other}" style="margin-left:10px">{html.escape(nf['other'])}</a></p>
</div>
</main>
</body>
</html>
"""
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(page, encoding="utf-8")
        print(f"  page  {target.relative_to(DIST)}")


def build_sw() -> None:
    """Собирает dist/sw.js с версией по хешу стилей, скриптов и медиа.

    Медиа (модели, PDF, галерея) тоже входят в хеш: service worker отдаёт их
    из кэша, поэтому при замене файла версия обязана измениться — иначе
    вернувшийся посетитель увидит старую модель или старый PDF.
    """
    hasher = hashlib.sha256()
    hasher.update((SRC / "sw.js").read_bytes())
    for path in (DIST / "index.html", DIST / "en" / "index.html", DIST / "404.html", DIST / "en" / "404.html"):
        if path.exists():
            hasher.update(path.read_bytes())
    for name in ("fonts.css", "site.css", "extra.css"):
        path = DIST / "assets" / "css" / name
        if path.exists():
            hasher.update(path.read_bytes())
    for path in sorted((DIST / "assets" / "js").glob("*.js")):
        hasher.update(path.read_bytes())
    for pattern in ("models/*.glb", "assets/draco/*", "assets/docs/*", "assets/img/gallery/*"):
        for path in sorted(DIST.glob(pattern)):
            if path.is_file():
                hasher.update(path.name.encode("utf-8"))
                hasher.update(path.read_bytes())
    version = hasher.hexdigest()[:10]
    source = (SRC / "sw.js").read_text(encoding="utf-8").replace("__SW_VERSION__", version)
    (DIST / "sw.js").write_text(source, encoding="utf-8")
    print(f"  file  sw.js (version {version})")


def build_headers(data: dict) -> None:
    (DIST / "_headers").write_text(
        """/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Frame-Options: SAMEORIGIN

/assets/*
  Cache-Control: public, max-age=3600, must-revalidate

/models/*
  Cache-Control: public, max-age=0, must-revalidate

/static/*
  Cache-Control: public, max-age=3600, must-revalidate

/index.html
  Cache-Control: public, max-age=0, must-revalidate

/en/index.html
  Cache-Control: public, max-age=0, must-revalidate

/404.html
  Cache-Control: public, max-age=0, must-revalidate

/en/404.html
  Cache-Control: public, max-age=0, must-revalidate

/sw.js
  Cache-Control: public, max-age=0, must-revalidate
""",
        encoding="utf-8",
    )
    print("  file  _headers (Cloudflare Pages)")


def build_robots_and_sitemap(data: dict, langs: list[str]) -> None:
    base = data["meta"]["base"].rstrip("/")
    (DIST / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {base}/sitemap.xml\n", encoding="utf-8"
    )
    urls = []
    for lang in langs:
        urls.append(f"{base}/" if lang == "ru" else f"{base}/en/")
    entries = "\n".join(f"  <url><loc>{url}</loc></url>" for url in urls)
    (DIST / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{entries}\n</urlset>\n",
        encoding="utf-8",
    )
    print("  files robots.txt, sitemap.xml")


def main() -> int:
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    built = []
    ru = load_content("ru")
    if ru is None:
        print("error: src/content/ru.json not found", file=sys.stderr)
        return 1
    build_page("ru", ru, DIST, root="")
    built.append("ru")

    en = load_content("en")
    if en is not None:
        build_page("en", en, DIST / "en", root="../")
        built.append("en")

    copy_files()
    build_screenshots_zip()
    build_manifest(ru["meta"]["base"].rstrip("/"))
    build_sw()
    build_404(ru, en)
    build_headers(ru)
    build_robots_and_sitemap(ru, built)

    size = sum(path.stat().st_size for path in DIST.rglob("*") if path.is_file())
    print(f"done: {len(built)} page(s), {size / 1024:.0f} KB in dist/")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
