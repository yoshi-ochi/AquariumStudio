"""コメントのカードを作る：SNS に届いたコメントを、コメント欄を写したような見た目で見せる（フォロワー参加型のリール用）。
実際の画面を写したものではなく、届いた文面をもとに組んだ再現。アカウント名とアイコンは出さない（名前はぼかし、アイコンは無地の人型）。
いいねの数・日時など、確かめていないものは描かない。

実際のスクショを使うとき（名前とアイコンが本物のまま出る。ユーザーが撮ったスクショからコメントの行だけを切り出す）:
  python tools/reel/commentCard.py <出力.png> --shot <スクショ.png> --crop x,y,幅,高さ [--bg 背景.jpg]
  スクショには人の名前が入るので git に入れない（docs/sns/**/shot-* は .gitignore 済み）。

再現で作るとき: python tools/reel/commentCard.py <出力.png> "コメントの文面" [--bg 背景.jpg] [--dark]
  出力は 1080×1920。--bg が無ければ透明の地（動画に重ねる用）。--bg を付けると、その絵を暗くした上に置く（確認用の見本）。
  --dark で黒い地のコメント欄にする。
  文面は届いたままの字で出す（言い回しを直さない）。長い文は自動で折り返す（| を入れた所で改行できる）。上220px・下420px には置かない。
"""
import math
import sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

sys.stdout.reconfigure(encoding='utf-8')
args = sys.argv[1:]


def opt(name, default=None, flag=False):
    if name not in args:
        return default
    i = args.index(name)
    if flag:
        del args[i]
        return True
    v = args[i + 1]
    del args[i:i + 2]
    return v


bg = opt('--bg')
dark = opt('--dark', False, flag=True)
shot = opt('--shot')
crop = opt('--crop')
out, text = (args + [''])[:2]
W, H = 1080, 1920
SS = 2  # 2倍で描いて縮める（丸や線をなめらかに）
PAPER, INK, SUB, AVATAR, BLUR = ((0, 0, 0), (245, 245, 245), (168, 168, 168), (54, 54, 54), (120, 120, 120)) if dark else ((255, 255, 255), (0, 0, 0), (115, 115, 115), (219, 219, 219), (150, 150, 150))
body = ImageFont.truetype('C:/Windows/Fonts/YuGothM.ttc', 50 * SS)
small = ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc', 36 * SS)

card = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))
d = ImageDraw.Draw(card)
s = lambda v: round(v * SS)


def finish(card):
    """カードを背景（あれば）に重ねて書き出す"""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    if bg:
        im = ImageEnhance.Brightness(Image.open(bg).convert('RGB').resize((W, H))).enhance(0.45).convert('RGBA')
    im.alpha_composite(card)
    (im.convert('RGB') if out.lower().endswith(('.jpg', '.jpeg')) else im).save(out)
    print(out)
    sys.exit(0)


if shot:
    # 実際のスクショ：コメントの行を切り出し、幅 960 に合わせて角を丸める
    src = Image.open(shot).convert('RGB')
    if crop:
        x, y, w, h = map(int, crop.split(','))
        src = src.crop((x, y, x + w, y + h))
    cw = 960
    chh = round(src.height * cw / src.width)
    src = src.resize((cw, chh), Image.LANCZOS)
    m = Image.new('L', (cw * 2, chh * 2), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, cw * 2, chh * 2), radius=72, fill=255)
    one = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    one.paste(src, ((W - cw) // 2, 820 - chh // 2), m.resize((cw, chh), Image.LANCZOS))
    finish(one)

# 折り返し：| を入れた所で改行。無ければ幅に収まる字数で折る（行の頭に来てはいけない字は前の行に残す）
CW = 960  # カードの幅
X0 = (W - CW) / 2
TX = X0 + 40 + 96 + 28  # 文の左端（アイコンの右）
MAXW = CW - (TX - X0) - 40 - 70  # 右のハートの分を空ける
NO_HEAD = '」』）、。〜ーゃゅょっァィゥェォャュョッ・！？'
lines, cur = [], ''
for ch in text:
    if ch == '|':
        lines.append(cur)
        cur = ''
        continue
    if cur and ch not in NO_HEAD and d.textlength(cur + ch, font=body) > s(MAXW):
        lines.append(cur)
        cur = ''
    cur += ch
lines.append(cur)
LH = 74
ch_h = 44 + 44 + 14 + len(lines) * LH + 18 + 44 + 40  # 上の余白・名前・文・返信する・下の余白
cy = 820  # 見える範囲（220〜1500）の中ほど
Y0 = cy - ch_h / 2

d.rounded_rectangle((s(X0), s(Y0), s(X0 + CW), s(Y0 + ch_h)), radius=s(36), fill=PAPER + (255,))
# アイコン：無地の丸に人型（実際のアイコンは使わない）
ax, ay, ar = X0 + 40 + 48, Y0 + 44 + 48, 48
av = Image.new('RGBA', (s(96), s(96)), (0, 0, 0, 0))
ad = ImageDraw.Draw(av)
ad.ellipse((0, 0, s(96), s(96)), fill=AVATAR + (255,))
ad.ellipse((s(30), s(18), s(66), s(54)), fill=PAPER + (255,))
ad.ellipse((s(12), s(60), s(84), s(132)), fill=PAPER + (255,))
mask = Image.new('L', (s(96), s(96)), 0)
ImageDraw.Draw(mask).ellipse((0, 0, s(96), s(96)), fill=255)
card.paste(av, (s(ax - ar), s(ay - ar)), mask)
# 名前：ぼかした帯（読めない）
name = Image.new('RGBA', (s(300), s(60)), (0, 0, 0, 0))
nd = ImageDraw.Draw(name)
x = 20
for w in (34, 22, 40, 18, 30, 26):
    nd.rounded_rectangle((s(x), s(16), s(x + w), s(44)), radius=s(8), fill=BLUR + (255,))
    x += w + 6
name = name.filter(ImageFilter.GaussianBlur(s(7)))
card.alpha_composite(name, (s(TX - 20), s(Y0 + 44 - 12)))
# 文
ty = Y0 + 44 + 44 + 14
for i, line in enumerate(lines):
    d.text((s(TX), s(ty + i * LH + LH / 2)), line, font=body, fill=INK + (255,), anchor='lm')
# 返信する
d.text((s(TX), s(ty + len(lines) * LH + 18 + 22)), '返信する', font=small, fill=SUB + (255,), anchor='lm')
# ハート（線だけ。数は描かない）
hx, hy, hr = X0 + CW - 40 - 24, Y0 + 44 + 70, 1.5
pts = []
for k in range(0, 361, 6):
    a = math.radians(k)
    pts.append((s(hx + hr * 16 * math.sin(a) ** 3), s(hy - hr * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)))))
d.line(pts, fill=SUB + (255,), width=s(4), joint='curve')

finish(card.resize((W, H), Image.LANCZOS))
