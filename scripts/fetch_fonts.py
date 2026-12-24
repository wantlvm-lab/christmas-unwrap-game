"""Build local webfont subsets (variable fonts, one file per family/style) from Google Fonts
for the exact text used by the game.
usage: python3 /tmp/tools/fetch_fonts.py <out_fonts_dir> <css_path> <project_root>
"""
import sys, re, urllib.request, urllib.parse, os, glob

out_dir, css_path, root = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out_dir, exist_ok=True)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"

latin = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,'’·+-/%:&!?()×—’“”"

text = ""
for f in [os.path.join(root, "index.html")] + glob.glob(os.path.join(root, "src", "*.js")):
    s = open(f, encoding="utf-8").read()
    if f.endswith(".js"):
        s = re.sub(r"/\*.*?\*/", "", s, flags=re.S)
        s = re.sub(r"(?m)^\s*//.*$", "", s)
    text += s + "\n"
non_ascii = sorted(set(c for c in text if ord(c) > 0x7f and ord(c) < 0x1F000))
text_zh = "".join(sorted(set("".join(non_ascii) + latin)))
print(f"zh/punct chars: {len(non_ascii)}")

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()

jobs = [
    ("cinzel", "Cinzel:wght@500;600;700", latin),
    ("cormorant", "Cormorant+Garamond:ital,wght@1,500;1,600", latin),
    ("notoserif", "Noto+Serif+SC:wght@600;900", text_zh),
    ("notosans", "Noto+Sans+SC:wght@400;500;700", text_zh),
]
css_parts = ["/* Auto-generated local webfont subsets (Google Fonts, OFL). Rebuild with scripts/fetch_fonts.py. */\n"]
for key, fam, text_sel in jobs:
    url = f"https://fonts.googleapis.com/css2?family={fam}&text={urllib.parse.quote(text_sel)}&display=swap"
    css = fetch(url).decode("utf-8")
    blocks = re.findall(r"(@font-face\s*\{[^}]+\})", css)
    if not blocks:
        print("NO BLOCKS", key, css[:300]); sys.exit(1)
    # Google serves one variable-font file per style; group blocks by (style, url) and merge weights.
    groups = {}
    for block in blocks:
        def grab(pat):
            m = re.search(pat, block)
            return m.group(1) if m else None
        style = grab(r"font-style:\s*(\w+)")
        weight = int(grab(r"font-weight:\s*(\d+)"))
        family = grab(r"font-family:\s*'([^']+)'")
        src = grab(r"url\((https://[^)]+)\)")
        rng = grab(r"unicode-range:\s*([^;]+);")
        g = groups.setdefault((style, src), {"family": family, "weights": [], "rng": rng})
        g["weights"].append(weight)
        if rng and g["rng"] and rng != g["rng"]:
            print("WARN differing unicode-range within", key, style)
    for (style, src), g in groups.items():
        ws = sorted(g["weights"])
        fname = f"{key}-{style}.woff2"
        data = fetch(src)
        with open(os.path.join(out_dir, fname), "wb") as f:
            f.write(data)
        wdesc = f"{ws[0]} {ws[-1]}" if len(ws) > 1 else f"{ws[0]}"
        css_parts.append(
            "@font-face {\n"
            f"  font-family: '{g['family']}';\n  font-style: {style};\n  font-weight: {wdesc};\n  font-display: swap;\n"
            f"  src: url('./assets/fonts/{fname}') format('woff2');\n"
            + (f"  unicode-range: {g['rng']};\n" if g["rng"] else "") +
            "}\n"
        )
        print(f"{fname}: {len(data)} bytes  ({g['family']} {style} weight {wdesc})")
with open(css_path, "w", encoding="utf-8") as f:
    f.write("\n".join(css_parts))
print("CSS written:", css_path)
