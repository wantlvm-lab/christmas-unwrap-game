#!/usr/bin/env python3
"""Optimise downloaded raw assets into web-ready files under public/assets.

Usage: python3 -I scripts/prepare_assets.py <raw_root> <solflare_tiles_dir> <out_dir>
raw_root layout:
  hdri/cps_01_2k.hdr, hdri/cps_03_2k.hdr
  wood/{diff,nor_gl,rough}.jpg
  velvet/{diff,nor_gl,rough}.jpg
  satin/{diff,nor_gl,rough}.jpg
  extracted/paper001/Paper001_1K-JPG_*.jpg
  extracted/paper003/Paper003_2K-JPG_*.jpg
  extracted/orn001/ChristmasTreeOrnament001_2K-JPG_*.jpg ...
"""
import os
import shutil
import sys
from PIL import Image

RAW, SOLFARE, OUT = sys.argv[1], sys.argv[2], sys.argv[3]


def save(img, rel, max_w, quality=88, mode="RGB"):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = img.convert(mode) if mode else img
    if im.width > max_w:
        h = round(im.height * max_w / im.width)
        im = im.resize((max_w, h), Image.LANCZOS)
    if rel.endswith(".jpg"):
        im.save(path, "JPEG", quality=quality, optimize=True, progressive=True, subsampling=1)
    else:
        im.save(path, optimize=True)
    print(f"  {rel}: {im.size[0]}x{im.size[1]} {os.path.getsize(path)//1024} KB")


def open_raw(*parts):
    return Image.open(os.path.join(RAW, *parts))


os.makedirs(OUT, exist_ok=True)

print("HDRI")
for src, name in [("cps_01_2k.hdr", "christmas_studio_01_2k.hdr")]:
    dst = os.path.join(OUT, "hdri", name)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(os.path.join(RAW, "hdri", src), dst)
    print(f"  {name}: {os.path.getsize(dst)//1024} KB")

print("Wrapping paper tiles (Solflare)")
tiles = {
    "evergreen": "Solflare-Wrap-Evergreen-Ornaments-seamless-tile-300dpi.png",
    "midnight": "Solflare-Wrap-Midnight-Blue-seamless-tile-300dpi.png",
    "snowday": "Solflare-Wrap-Snow-Day-Ornaments-seamless-tile-300dpi.png",
    "fairylights": "Solflare-Wrap-Fairy-Lights-seamless-tile-300dpi.png",
}
for key, fname in tiles.items():
    im = Image.open(os.path.join(SOLFARE, fname))
    save(im, f"wrap/{key}.jpg", 1400, quality=92)

print("Paper PBR")
save(open_raw("extracted/paper003/Paper003_2K-JPG_NormalGL.jpg"), "paper/crease_normal.jpg", 1024, 90)
save(open_raw("extracted/paper003/Paper003_2K-JPG_Roughness.jpg"), "paper/crease_rough.jpg", 1024, 88, mode="L")
save(open_raw("extracted/paper001/Paper001_1K-JPG_Color.jpg"), "paper/liner_color.jpg", 1024, 88)
save(open_raw("extracted/paper001/Paper001_1K-JPG_NormalGL.jpg"), "paper/liner_normal.jpg", 1024, 90)
save(open_raw("extracted/paper001/Paper001_1K-JPG_Roughness.jpg"), "paper/liner_rough.jpg", 512, 88, mode="L")

print("Satin")
save(open_raw("satin/nor_gl.jpg"), "satin/normal.jpg", 1024, 90)
save(open_raw("satin/rough.jpg"), "satin/rough.jpg", 512, 88, mode="L")

print("Velvet")
save(open_raw("velvet/diff.jpg"), "velvet/color.jpg", 1024, 88)
save(open_raw("velvet/nor_gl.jpg"), "velvet/normal.jpg", 1024, 90)
save(open_raw("velvet/rough.jpg"), "velvet/rough.jpg", 512, 88, mode="L")

print("Wood")
save(open_raw("wood/diff.jpg"), "wood/color.jpg", 2048, 88)
save(open_raw("wood/nor_gl.jpg"), "wood/normal.jpg", 1024, 90)
save(open_raw("wood/rough.jpg"), "wood/rough.jpg", 1024, 88, mode="L")

print("Ornaments")
for oid in ["001", "002", "006", "007", "013", "014"]:
    base = os.path.join(RAW, "extracted", f"orn{oid}", f"ChristmasTreeOrnament{oid}_2K-JPG_")
    save(Image.open(base + "Color.jpg"), f"ornaments/o{oid}/color.jpg", 1024, 90)
    save(Image.open(base + "NormalGL.jpg"), f"ornaments/o{oid}/normal.jpg", 1024, 90)
    save(Image.open(base + "Roughness.jpg"), f"ornaments/o{oid}/roughness.jpg", 512, 88, mode="L")
    save(Image.open(base + "Metalness.jpg"), f"ornaments/o{oid}/metalness.jpg", 512, 88, mode="L")

print("Total size:", sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs) // 1024, "KB")
