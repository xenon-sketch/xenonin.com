"""Adds the language switch, hreflang links and the tiny Bangla font subset to the English pages.
Safe to run again. Run before bn.py build."""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from bn import PAGES
FONT_EN = '<link href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wdth,wght@125,600&amp;text=%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE&amp;display=swap" rel="stylesheet" data-i18n />'
for p in PAGES:
    f = os.path.join(ROOT, p, "index.html"); s = open(f, encoding="utf-8").read()
    up = "../" * p.count("/")
    lang = f'<a class="nav__lang" href="{up}bn/{p}" hreflang="bn" lang="bn" aria-label="বাংলায় দেখুন">বাংলা</a>'
    if "nav__lang" not in s:
        s, n = re.subn(r'(<a class="btn[^"]*nav__cta"[^>]*>.*?</a>)', r'<div class="nav__end">' + lang.replace("\\", "\\\\") + r'\1</div>', s, count=1)
        assert n == 1, p
    if "data-i18n" not in s:
        s = s.replace('<link rel="stylesheet" href="', FONT_EN + '\n<link rel="stylesheet" href="', 1)
    if 'hreflang="bn" href' not in s:
        en, bn = "https://xenonin.com/" + p, "https://xenonin.com/bn/" + p
        alt = f'\n<link rel="alternate" hreflang="en" href="{en}" />\n<link rel="alternate" hreflang="bn" href="{bn}" />\n<link rel="alternate" hreflang="x-default" href="{en}" />'
        s = re.sub(r'(<link rel="canonical"[^>]*>)', lambda m: m.group(1) + alt, s, count=1)
    open(f, "w", encoding="utf-8").write(s)
print("patched", len(PAGES))

# cache-busting: ?v=<md5> on site.css and site.js in every page
import hashlib, glob
for asset in ("css/site.css", "js/site.js"):
    v = hashlib.md5(open(os.path.join(ROOT, asset), "rb").read()).hexdigest()[:8]
    name = os.path.basename(asset)
    for f in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True):
        if "/bn/" in f: continue
        s = open(f, encoding="utf-8").read()
        s2 = re.sub(re.escape(name) + r'\?v=[0-9a-f]+', f"{name}?v={v}", s)
        if s2 != s: open(f, "w", encoding="utf-8").write(s2)
print("asset versions updated")
