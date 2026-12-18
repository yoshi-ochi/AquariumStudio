"""リールの1コマから、表紙（1080x1920）と Threads 用の画像（3:4）を作る。
  python tools/reel/cover.py <字幕の無いコマ.jpg> <出力フォルダ> "1行目" "2行目" [--tag "Day 1"]
題はフィードの 4:5 の切り抜きに収まる高さに置く（reel01.js の still(t, name, title) と同じ見た目）。
--tag を付けると、表紙の題の上に札（例「Day 1」）を出す（Threads 用の画像には出さない）。"""
import sys
from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
tag = None
if '--tag' in args:
    i = args.index('--tag')
    tag = args[i + 1]
    del args[i:i + 2]
src, out, *lines = args
FONT = 'C:/Windows/Fonts/YuGothB.ttc'
big = ImageFont.truetype(FONT, 76)
small = ImageFont.truetype(FONT, 44)


def draw(top, badge):
    im = Image.open(src).convert('RGB')
    d = ImageDraw.Draw(im)
    if badge:
        f = ImageFont.truetype(FONT, 60)
        w = d.textlength(badge, font=f) + 76
        d.rounded_rectangle((540 - w / 2, top - 98, 540 + w / 2, top - 6), radius=46, fill='#ffd84a')
        d.text((540, top - 54), badge, font=f, fill='#0b2247', anchor='mm')
        top += 70
    for i, line in enumerate(lines):
        d.text((540, top + i * 96), line, font=big, fill='#ffffff', anchor='mm')
    d.text((540, top - 13 + len(lines) * 96), '水族館をつくるゲーム「アクスタ」', font=small, fill='#bfe1ff', anchor='mm')
    return im


draw(385, tag).save(f'{out}/cover.jpg', quality=92)
draw(385, None).crop((0, 290, 1080, 1730)).save(f'{out}/threads.jpg', quality=92)
