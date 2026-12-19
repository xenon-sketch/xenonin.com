"""Builds the Bangla site in /bn/ from the English pages.

  python3 _i18n/bn.py extract   -> writes _i18n/todo.json with every English text that has no Bangla yet
  python3 _i18n/bn.py build     -> writes bn/<page>/index.html for every page in PAGES

Translations live in _i18n/bn.json as {"English text": "বাংলা"}. Inner tags are written
without attributes (<a>..</a>, <br/>, <strong>..</strong>); the build copies the original
attributes back in order. Text with no entry stays in English (brand names, prices, etc.).
Folders starting with _ are not published by GitHub Pages, so this stays private.
"""
import json, os, re, sys, copy
from bs4 import BeautifulSoup, NavigableString, Tag, Comment

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DICT = os.path.join(ROOT, "_i18n", "bn.json")
PAGES = ["", "pikobot/", "tofubot/", "zen-lamp/", "clock/", "about/", "contact/", "warranty/", "privacy/"]
INLINE = {"a", "br", "strong", "em", "b", "i", "span", "small", "abbr", "time", "sup", "sub", "u", "s", "code"}
SKIP = {"script", "style", "svg", "noscript", "template", "video", "audio", "iframe", "picture"}
ATTRS = ["alt", "aria-label", "title", "placeholder"]
META = {"description", "og:title", "og:description", "twitter:title", "twitter:description"}
BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")

def ws(s): return re.sub(r"\s+", " ", s).strip()

def has_text(el): return bool(ws(el.get_text()))

def is_unit(el):
    return isinstance(el, Tag) and el.name not in SKIP and has_text(el) and all(d.name in INLINE for d in el.find_all(True))

def key_of(el):
    """inner HTML with attributes removed from inner tags"""
    parts = []
    for c in el.children:
        if isinstance(c, Comment): continue
        if isinstance(c, NavigableString): parts.append(str(c))
        elif c.name == "br": parts.append("<br/>")
        else: parts.append(f"<{c.name}>{key_of(c)}</{c.name}>")
    return ws("".join(parts)).replace(" <br/> ", "<br/>").replace("<br/> ", "<br/>").replace(" <br/>", "<br/>")

def units(soup):
    out = []  # (kind, element/string, key, attr)
    def walk(el):
        for c in list(el.children):
            if isinstance(c, Comment): continue
            if isinstance(c, NavigableString):
                if ws(c) and el.name not in SKIP: out.append(("str", c, ws(c), None))
            elif c.name in SKIP: continue
            elif "nav__end" in (c.get("class") or []): walk(c)
            elif is_unit(c):
                out.append(("el", c, key_of(c), None))
            else: walk(c)
    walk(soup.body)
    for el in soup.find_all(True):
        if el.name == "svg" or el.find_parent("svg"): continue
        for a in ATTRS:
            if el.has_attr(a) and ws(el[a]): out.append(("attr", el, ws(el[a]), a))
    t = soup.find("title")
    if t: out.append(("title", t, ws(t.get_text()), None))
    for m in soup.find_all("meta"):
        n = m.get("name") or m.get("property")
        if n in META and m.get("content"): out.append(("attr", m, ws(m["content"]), "content"))
    return out

def fill(el, bn_html, soup):
    """replace el's children with bn_html, copying attributes of original inner tags in order"""
    orig = {}
    for d in el.find_all(True): orig.setdefault(d.name, []).append(dict(d.attrs))
    frag = BeautifulSoup(bn_html, "html.parser")
    used = {}
    for d in frag.find_all(True):
        i = used.get(d.name, 0); used[d.name] = i + 1
        if d.name in orig and i < len(orig[d.name]): d.attrs = dict(orig[d.name][i])
    el.clear()
    for c in list(frag.contents): el.append(c)

def load():
    return json.load(open(DICT, encoding="utf-8")) if os.path.exists(DICT) else {}

def page_soup(p):
    return BeautifulSoup(open(os.path.join(ROOT, p, "index.html"), encoding="utf-8").read(), "html.parser")

def extract():
    d = load(); todo = {}
    for p in PAGES:
        for kind, el, k, a in units(page_soup(p)):
            if k not in d and k not in todo: todo[k] = p or "home"
    json.dump(todo, open(os.path.join(ROOT, "_i18n", "todo.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(todo), "untranslated")

URL_ATTRS = ["href", "src", "poster", "data-src", "action"]
def fix_url(u, page):
    """English page at /<page>; Bangla copy at /bn/<page>. Links to translated pages stay in /bn/,
    everything else (assets, the gift app) points back to the English location."""
    if not u or re.match(r"^([a-z]+:|#|/|//|\?)", u): return u
    path, sep, frag = u.partition("#")
    path, q, query = path.partition("?")
    if path in ("", "./"): return u
    here = "/" + page
    target = os.path.normpath(os.path.join(here, path)) + ("/" if path.endswith("/") else "")
    if target.lstrip("/") in PAGES or target == "/":
        return u
    rel = os.path.relpath(target, "/bn" + here) + ("/" if path.endswith("/") else "")
    return rel + (q + query if q else "") + (sep + frag if sep else "")

def build():
    d = load(); missing = set()
    for p in PAGES:
        soup = page_soup(p)
        for kind, el, k, a in units(soup):
            v = d.get(k)
            if v is None: missing.add(k); continue
            if v == k: continue
            if kind == "str": el.replace_with(NavigableString(" " + v + " " if str(el)[:1].isspace() else v))
            elif kind == "el": fill(el, v, soup)
            elif kind == "attr": el[a] = v
            elif kind == "title": el.string = v
        soup.html["lang"] = "bn"
        f = soup.find("link", attrs={"data-i18n": True})
        if f: f["href"] = "https://fonts.googleapis.com/css2?family=Anek+Bangla:wdth,wght@75..125,100..800&display=swap"
        for el in soup.find_all(True):
            for a in URL_ATTRS:
                if el.has_attr(a): el[a] = fix_url(el[a], p)
            if el.has_attr("srcset"):
                el["srcset"] = ", ".join(fix_url(s.strip().split(" ")[0], p) + (" " + " ".join(s.strip().split(" ")[1:]) if len(s.strip().split(" ")) > 1 else "") for s in el["srcset"].split(","))
        en = "https://xenonin.com/" + p; bn = "https://xenonin.com/bn/" + p
        for el in soup.find_all(["link", "meta"]):
            if el.get("rel") == ["canonical"]: el["href"] = bn
            if el.get("property") == "og:url": el["content"] = bn
            if el.get("property") == "og:locale": el["content"] = "bn_BD"
        for el in soup.find_all("link", rel="alternate"): el.decompose()
        canon = soup.find("link", rel="canonical")
        for lang, href in (("en", en), ("bn", bn), ("x-default", en)):
            t = soup.new_tag("link", rel="alternate", hreflang=lang, href=href); canon.insert_after(t)
        sw = soup.find("a", class_="nav__lang")
        if sw:
            sw["href"] = ("../" * (p.count("/") + 1)) + p; sw["hreflang"] = "en"; sw["lang"] = "en"; sw.string = "English"
            sw["aria-label"] = "Switch to English"
        out = os.path.join(ROOT, "bn", p, "index.html"); os.makedirs(os.path.dirname(out), exist_ok=True)
        html = str(soup)
        open(out, "w", encoding="utf-8").write(html)
    print("built", len(PAGES), "pages;", len(missing), "texts kept in English")
    if "-v" in sys.argv:
        for m in sorted(missing): print("  EN:", m[:90])

if __name__ == "__main__":
    {"extract": extract, "build": build}[sys.argv[1]]()
