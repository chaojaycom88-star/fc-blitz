# icon.png, icon-mask.png → 안드로이드 아이콘(일반 + 적응형)
import sys
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1], sys.argv[2]
import os
def save(im, d, n):
    os.makedirs(f'{out}/{d}', exist_ok=True); im.save(f'{out}/{d}/{n}.png', optimize=True)
flat = Image.open(f'{src}/icon.png').convert('RGB'); mask = Image.open(f'{src}/icon-mask.png').convert('RGB')
# 적응형 아이콘은 108dp 중 가운데 72dp만 보인다. 그림을 82%로 줄이고 가장자리 색을 늘여 바깥을 채운다
N, K = 864, 708; g = mask.resize((K, K), Image.LANCZOS); o = (N - K) // 2
bg = Image.new('RGB', (N, N)); bg.paste(g.resize((N, N)).filter(ImageFilter.GaussianBlur(40)))
e = Image.new('RGB', (N, N))
for y in range(N): e.paste(g.crop((0, min(K - 1, max(0, y - o)), K, min(K - 1, max(0, y - o)) + 1)), (o, y))
e.paste(e.crop((o, 0, o + 1, N)).resize((o, N)), (0, 0)); e.paste(e.crop((o + K - 1, 0, o + K, N)).resize((N - o - K, N)), (o + K, 0))
e = e.filter(ImageFilter.GaussianBlur(6)); m = Image.new('L', (K, K), 0); ImageDraw.Draw(m).rectangle((14, 14, K - 15, K - 15), fill=255); e.paste(g, (o, o), m.filter(ImageFilter.GaussianBlur(6)))
for d, s in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
    S = s * 4; r = Image.new('L', (S, S), 0); ImageDraw.Draw(r).rounded_rectangle((S * .04, S * .04, S * .96, S * .96), S * .2, fill=255)
    im = Image.new('RGBA', (S, S)); im.paste(flat.resize((S, S), Image.LANCZOS), (0, 0), r); save(im.resize((s, s), Image.LANCZOS), f'mipmap-{d}', 'ic_launcher')
    save(e.resize((s * 108 // 48,) * 2, Image.LANCZOS), f'mipmap-{d}', 'ic_layer')
os.makedirs(f'{out}/mipmap-anydpi-v26', exist_ok=True)
open(f'{out}/mipmap-anydpi-v26/ic_launcher.xml', 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@mipmap/ic_layer" />\n  <foreground android:drawable="@android:color/transparent" />\n</adaptive-icon>\n')
