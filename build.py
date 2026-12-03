#!/usr/bin/env python3
"""Tiny static build: wraps every _pages/*.html body in the shared <head> and scripts.
Run `python3 build.py` after editing a page. Output goes to the repo root (served by GitHub Pages)."""
import pathlib, re, hashlib

ROOT = pathlib.Path(__file__).parent
SITE = "https://tanyaaisen07-uiux.github.io/raum-form/"

HEAD = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="theme-color" content="#0A0A0A">
<meta property="og:type" content="website">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{site}assets/img/og.jpg">
<meta property="og:url" content="{site}{file}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/inter-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/hanken-grotesk-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/style.css?v={ver}">
</head>
<body data-page="{page}" data-section="{section}"{extra}>
<a class="skip-link" href="#main">Skip to content</a>
<div id="site-header"{header}></div>
<main id="main">
"""

FOOT = """</main>
{footer}
<script src="assets/js/data.js?v={ver}"></script>
<script src="assets/js/core.js?v={ver}"></script>
{scripts}
</body>
</html>
"""

def build():
    ver = hashlib.md5(b"".join(f.read_bytes() for f in sorted((ROOT / "assets").rglob("*.*")) if f.suffix in (".css", ".js"))).hexdigest()[:8]
    for src in sorted((ROOT / "_pages").glob("*.html")):
        text = src.read_text(encoding="utf-8")
        m = re.match(r"<!--(.*?)-->\s*", text, re.S)
        meta = {}
        if m:
            for line in m.group(1).strip().splitlines():
                k, _, v = line.partition(":")
                meta[k.strip()] = v.strip()
            text = text[m.end():]
        page = meta.get("page", src.stem)
        scripts = "\n".join(f'<script src="assets/js/pages/{s.strip()}?v={ver}"></script>' for s in meta.get("scripts", "").split(",") if s.strip())
        out = HEAD.format(
            title=meta.get("title", "Raum & Form"),
            description=meta.get("description", "Collectible furniture from 1950 to 1990. Concept marketplace by Tania Aisen."),
            site=SITE, file="" if src.name == "index.html" else src.name,
            page=page, section=meta.get("section", page),
            extra=' data-proto="off"' if meta.get("proto") == "off" else "",
            header=' data-variant="checkout"' if meta.get("header") == "checkout" else "",
            ver=ver,
        ) + text.strip() + "\n" + FOOT.format(
            footer="" if meta.get("footer") == "off" else '<div id="site-footer"></div>',
            scripts=scripts, ver=ver,
        )
        (ROOT / src.name).write_text(out, encoding="utf-8")
        print("built", src.name)

if __name__ == "__main__":
    build()
