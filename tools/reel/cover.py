"""リールの1コマから、表紙（1080x1920）と Threads 用の画像（3:4）を作る。
  python tools/reel/cover.py <字幕の無いコマ.jpg> <出力フォルダ> "1行目" "2行目" [--tag "Day 1"] [--note "ほしい生き物、コメントで募集中"]
題はフィードの 4:5 の切り抜きに収まる高さに置く（reel01.js の still(t, name, title) と同じ見た目）。
--tag を付けると、表紙の題の上に札（例「Day 1」）を出す（Threads 用の画像には出さない）。
--note を付けると、表紙の題の下に枠つきの1行を出す（Threads 用の画像には出さない）。
生き物を追加する動画の表紙には、コメントで募集していることを --note で入れる（docs/areas/sns.md の決まりごと）。
--threads-labels を付けると、Threads 用の画像にも札と募集の枠を出す（2026-12-21 ユーザーの指示。Day 15 から）。
--bold を付けると、題を大きくして紺の縁取りを付ける（空や氷など、明るい背景でも読める。tools/pr20）。"""
import sys
from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
labeled = '--threads-labels' in args
if labeled:
    args.remove('--threads-labels')
bold = '--bold' in args
if bold:
    args.remove('--bold')
tag = None
if '--tag' in args:
    i = args.index('--tag')
    tag = args[i + 1]
    del args[i:i + 2]
note = None
if '--note' in args:
    i = args.index('--note')
    note = args[i + 1]
    del args[i:i + 2]
src, out, *lines = args
FONT = 'C:/Windows/Fonts/YuGothB.ttc'
SIZE = 108 if bold else 76
STEP = 128 if bold else 96
LINE = {'stroke_width': 9, 'stroke_fill': '#0b2247'} if bold else {}
big = ImageFont.truetype(FONT, SIZE)
small = ImageFont.truetype(FONT, 44)


def draw(top, badge, memo=None):
    im = Image.open(src).convert('RGB')
    d = ImageDraw.Draw(im)
    if badge:
        f = ImageFont.truetype(FONT, 60)
        w = d.textlength(badge, font=f) + 76
        d.rounded_rectangle((540 - w / 2, top - 98, 540 + w / 2, top - 6), radius=46, fill='#ffd84a')
        d.text((540, top - 54), badge, font=f, fill='#0b2247', anchor='mm')
        top += 70
    for i, line in enumerate(lines):
        d.text((540, top + i * STEP), line, font=big, fill='#ffffff', anchor='mm', **LINE)
    d.text((540, top - 13 + len(lines) * STEP), '水族館をつくるゲーム「アクスタ」', font=small, fill='#bfe1ff', anchor='mm', **({**LINE, 'stroke_width': 6} if bold else {}))
    if memo:
        y = top + 80 + len(lines) * STEP
        w = d.textlength(memo, font=small) + 72
        d.rounded_rectangle((540 - w / 2, y - 40, 540 + w / 2, y + 40), radius=40, fill='#0b2247', outline='#ffffff', width=3)
        d.text((540, y - 1), memo, font=small, fill='#ffffff', anchor='mm')
    return im


draw(385, tag, note).save(f'{out}/cover.jpg', quality=92)
# --threads-labels：Threads 用の画像にも札と募集の枠を付ける（下の生き物と札の両方が入るよう、字を少し下げて切る）
top = 300 if labeled else 290
(draw(420, tag, note) if labeled else draw(385, None)).crop((0, top, 1080, top + 1440)).save(f'{out}/threads.jpg', quality=92)
