"""Reescala JPG a lado maximo 2400 px, calidad 82, sin metadatos (EXIF/ICC/XMP).
Conserva el nombre. Aplica la orientacion EXIF antes de quitarla para que la
foto no quede girada. Imprime CSV: archivo,antes_bytes,despues_bytes,antes_px,despues_px"""
import sys, os, io
from PIL import Image, ImageOps
MAX = 2400
files = sys.argv[1:]
tb = ta = 0
print("archivo,antes_kb,despues_kb,antes_px,despues_px")
for f in files:
    before = os.path.getsize(f)
    with Image.open(f) as im:
        w0, h0 = im.size
        im = ImageOps.exif_transpose(im)
        if im.mode not in ("RGB", "L"):
            im = im.convert("RGB")
        im.thumbnail((MAX, MAX), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=82, optimize=True, progressive=True)
        w1, h1 = im.size
    data = buf.getvalue()
    if len(data) < before:
        with open(f, "wb") as out:
            out.write(data)
    after = os.path.getsize(f)
    tb += before; ta += after
    print(f"{os.path.relpath(f)},{before//1024},{after//1024},{w0}x{h0},{w1}x{h1}")
print(f"TOTAL,{tb//1024},{ta//1024},,")
