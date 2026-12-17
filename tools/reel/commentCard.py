"""コメントのカードを作る：SNS に届いたコメントの文面だけを、自前の吹き出しで見せる（アカウント名・アイコン・SNS の画面は出さない）。

使い方: python tools/reel/commentCard.py <出力.png> "コメントの文面" [--label "コメントより"] [--bg 背景.jpg]
  出力は 1080×1920。--bg が無ければ透明の地（動画に重ねる用）。--bg を付けると、その絵を暗くした上に置く（確認用の見本）。
  文面は届いたままの字で出す（言い回しを直さない）。長い文は自動で折り返す（| を入れた所で改行できる）。上220px・下420px には置かない。
"""
import sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

args = sys.argv[1:]


def opt(name, default=None):
    if name not in args:
        return default
    i = args.index(name)
    v = args[i + 1]
    del args[i:i + 2]
    return v


label = opt('--label', 'コメントより')
bg = opt('--bg')
out, text = args
W, H = 1080, 1920
FONT = 'C:/Windows/Fonts/YuGothB.ttc'
NAVY = (11, 34, 71)
big = ImageFont.truetype(FONT, 68)
chip = ImageFont.truetype(FONT, 44)

im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
if bg:
    base = ImageEnhance.Brightness(Image.open(bg).convert('RGB').resize((W, H))).enhance(0.45)
    im = base.convert('RGBA')
d = ImageDraw.Draw(im)

# 折り返し：文面に | を入れた所で改行する。無ければ幅に収まる字数で折る（行の頭に来てはいけない字は前の行に残す）
MAXW = 860
quoted = f'「{text}」'
if len(quoted) > 16:
    big = ImageFont.truetype(FONT, 56)
NO_HEAD = '」』）、。〜ーゃゅょっァィゥェォャュョッ・！？'
lines, cur = [], ''
for ch in quoted:
    if ch == '|':
        lines.append(cur)
        cur = ''
        continue
    if cur and ch not in NO_HEAD and d.textlength(cur + ch, font=big) > MAXW:
        lines.append(cur)
        cur = ''
    cur += ch
lines.append(cur)
LH = round(big.size * 1.5)
bw = max(d.textlength(s, font=big) for s in lines) + 120
bh = len(lines) * LH + 96
cy = 820  # 見える範囲（220〜1500）の中ほど
x0, y0 = (W - bw) / 2, cy - bh / 2
# 札
cw = d.textlength(label, font=chip) + 64
d.rounded_rectangle((x0, y0 - 96, x0 + cw, y0 - 24), radius=36, fill=(255, 216, 74, 255))
d.text((x0 + cw / 2, y0 - 60), label, font=chip, fill=NAVY, anchor='mm')
# 吹き出し（左下にしっぽ）
d.rounded_rectangle((x0, y0, x0 + bw, y0 + bh), radius=56, fill=(255, 255, 255, 255))
d.polygon([(x0 + 70, y0 + bh - 4), (x0 + 150, y0 + bh - 4), (x0 + 60, y0 + bh + 64)], fill=(255, 255, 255, 255))
for i, s in enumerate(lines):
    d.text((W / 2, y0 + 48 + LH / 2 + i * LH), s, font=big, fill=NAVY, anchor='mm')
(im.convert('RGB') if out.lower().endswith(('.jpg', '.jpeg')) else im).save(out)
print(out)
