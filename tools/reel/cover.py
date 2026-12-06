"""リールの1コマから、表紙（1080x1920）と Threads 用の画像（3:4）を作る。
  python tools/reel/cover.py <字幕の無いコマ.jpg> <出力フォルダ> "1行目" "2行目"
題はフィードの 4:5 の切り抜きに収まる高さに置く（reel01.js の still(t, name, title) と同じ見た目）。"""
import sys
from PIL import Image, ImageDraw, ImageFont

src, out, *lines = sys.argv[1:]
im = Image.open(src).convert('RGB')
d = ImageDraw.Draw(im)
big = ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc', 76)
small = ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc', 44)
for i, line in enumerate(lines):
    d.text((540, 385 + i * 96), line, font=big, fill='#ffffff', anchor='mm')
d.text((540, 372 + len(lines) * 96), '水族館をつくるゲーム「アクスタ」', font=small, fill='#bfe1ff', anchor='mm')
im.save(f'{out}/cover.jpg', quality=92)
im.crop((0, 290, 1080, 1730)).save(f'{out}/threads.jpg', quality=92)
