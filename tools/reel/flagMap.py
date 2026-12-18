"""採取地の場面：簡易世界地図に、旗が順に立つ（リールの1場面。1080×1920・30fps）。
使い方: python tools/reel/flagMap.py <陸地.json> <場面.json> <出力.mp4> [--still 秒 出力.png] [--alpha]
  陸地.json は node tools/reel/flagMapLand.mjs で作る。
  場面.json: { "title": "…", "seconds": 7, "flags": [ { "at": 0.6, "lat": 24, "lon": -77, "place": "カリブ海", "name": "アメリカマナティー", "color": "#ffd24a" }, … ] }
    同じ name の旗は同じ色にして、下の一覧には1行にまとめる（採取地は「・」でつなぐ）。
    採取地の名前の位置は anchor（lt 左寄せ・mt 中央・rt 右寄せ）と dx・dy でずらす。出力を - にすると動画を作らない。
  地図は経度 -125〜165・緯度 -48〜62 の正距円筒図法。文字は上220px・下420px に置かない。影は付けない。
"""
import json
import math
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding='utf-8')
args = sys.argv[1:]
still = None
if '--still' in args:
    i = args.index('--still')
    still = (float(args[i + 1]), args[i + 2])
    del args[i:i + 3]
land_path, spec_path, out = args[:3]
spec = json.load(open(spec_path, encoding='utf-8'))
rings = json.load(open(land_path, encoding='utf-8'))
W, H, FPS, SS = 1080, 1920, 30, 2
SEA, LAND, GRID, INK, SUB = (12, 46, 66), (38, 104, 116), (22, 64, 86), (255, 255, 255), (170, 205, 220)
LON0, LON1, LAT0, LAT1 = -125, 165, -48, 62
MX, MY = 30, 600  # 地図の左上
K = (W - 2 * MX) / (LON1 - LON0)  # 1度あたりの px
MH = K * (LAT1 - LAT0)
xy = lambda lon, lat: (MX + (lon - LON0) * K, MY + (LAT1 - lat) * K)
s = lambda v: round(v * SS)
font = lambda px, bold=True: ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc' if bold else 'C:/Windows/Fonts/YuGothM.ttc', s(px))
F_TITLE, F_PLACE, F_NAME, F_SUB = font(58), font(30), font(40), font(32, False)
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
ease_out = lambda u: 1 - (1 - min(1, max(0, u))) ** 3
def back(u):  # 少し行き過ぎて戻る
    u = min(1, max(0, u))
    return 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2

# 地図（動かないので1回だけ描く）
base = Image.new('RGB', (W * SS, H * SS), SEA)
d = ImageDraw.Draw(base)
for lon in range(-120, 166, 30):
    d.line((s(xy(lon, 0)[0]), s(MY), s(xy(lon, 0)[0]), s(MY + MH)), fill=GRID, width=s(1.5))
for lat in range(-30, 61, 30):
    d.line((s(MX), s(xy(0, lat)[1]), s(W - MX), s(xy(0, lat)[1])), fill=GRID, width=s(1.5))
clip = Image.new('L', base.size, 0)
ImageDraw.Draw(clip).rounded_rectangle((s(MX), s(MY), s(W - MX), s(MY + MH)), radius=s(28), fill=255)
landim = Image.new('RGB', base.size, SEA)
ld = ImageDraw.Draw(landim)
for ring in rings:
    if max(p[1] for p in ring) < LAT0 - 5:
        continue  # 南極は描かない
    ld.polygon([(s(xy(lon, lat)[0]), s(xy(lon, lat)[1])) for lon, lat in ring], fill=LAND)
base.paste(landim, (0, 0), Image.composite(clip, Image.new('L', base.size, 0), landim.convert('L').point(lambda v: 255 if v > SEA[1] + 20 else 0)))
ImageDraw.Draw(base).rounded_rectangle((s(MX), s(MY), s(W - MX), s(MY + MH)), radius=s(28), outline=GRID, width=s(3))

flags = spec['flags']
names = []
for f in flags:
    if f['name'] not in [n['name'] for n in names]:
        names.append({'name': f['name'], 'color': f['color'], 'at': f['at'], 'places': []})
    next(n for n in names if n['name'] == f['name'])['places'].append(f['place'])

def frame(t):
    im = base.copy()
    d = ImageDraw.Draw(im, 'RGBA')
    # 題
    a = ease_out(t / 0.5)
    tw = d.textlength(spec['title'], font=F_TITLE)
    cy = 480
    d.rounded_rectangle((s(W / 2) - tw / 2 - s(36), s(cy - 52), s(W / 2) + tw / 2 + s(36), s(cy + 52)), radius=s(26), fill=(8, 24, 40, round(255 * a)))
    d.text((s(W / 2), s(cy)), spec['title'], font=F_TITLE, fill=INK + (round(255 * a),), anchor='mm')
    for f in flags:
        u = (t - f['at']) / 0.45
        if u <= 0:
            continue
        col = hexc(f['color'])
        x, y = xy(f['lon'], f['lat'])
        # 立った所から広がる輪
        r = (t - f['at'] - 0.3) / 0.7
        if 0 < r < 1:
            rr = 10 + 46 * ease_out(r)
            d.ellipse((s(x - rr), s(y - rr * 0.5), s(x + rr), s(y + rr * 0.5)), outline=col + (round(230 * (1 - r)),), width=s(4))
        drop = (1 - back(u)) * 150  # 上から落ちてきて、少し沈んで止まる
        top = y - 74 - drop
        d.ellipse((s(x - 7), s(y - 4), s(x + 7), s(y + 4)), fill=col + (255,))
        d.line((s(x), s(y - drop), s(x), s(top)), fill=(240, 244, 248, 255), width=s(5))
        wave = 5 * math.sin(6 * (t - f['at']))  # 旗の先がゆれる
        d.polygon([(s(x + 2), s(top)), (s(x + 52), s(top + 17 + wave)), (s(x + 2), s(top + 36))], fill=col + (255,))
        # 採取地の名前（旗が立ってから出る）
        la = ease_out((t - f['at'] - 0.35) / 0.3)
        if la > 0:
            lx, ly, anc = x + f.get('dx', 0), y + f.get('dy', 16), f.get('anchor', 'mt')  # 名前の位置は旗ごとにずらせる
            pw = d.textlength(f['place'], font=F_PLACE)
            ox = {'m': -pw / 2, 'l': 0, 'r': -pw}[anc[0]]
            d.rounded_rectangle((s(lx) + ox - s(10), s(ly - 4), s(lx) + ox + pw + s(10), s(ly + 38)), radius=s(10), fill=(8, 24, 40, round(215 * la)))
            d.text((s(lx) + ox, s(ly + 17)), f['place'], font=F_PLACE, fill=INK + (round(255 * la),), anchor='lm')
    # 下の一覧（旗の色・生き物・採取地）
    ly0 = MY + MH + 60
    for i, n in enumerate(names):
        a = ease_out((t - n['at'] - 0.3) / 0.4)
        if a <= 0:
            continue
        y = ly0 + i * 92 + (1 - a) * 14
        col = hexc(n['color'])
        d.line((s(84), s(y - 26), s(84), s(y + 26)), fill=(240, 244, 248, round(255 * a)), width=s(4))
        d.polygon([(s(86), s(y - 26)), (s(122), s(y - 13)), (s(86), s(y))], fill=col + (round(255 * a),))
        d.text((s(146), s(y - 4)), n['name'], font=F_NAME, fill=INK + (round(255 * a),), anchor='lm')
        nw = d.textlength(n['name'], font=F_NAME)
        d.text((s(146) + nw + s(22), s(y - 2)), '・'.join(n['places']), font=F_SUB, fill=SUB + (round(255 * a),), anchor='lm')
    return im.resize((W, H), Image.LANCZOS)

if still:
    frame(still[0]).save(still[1])
    print(still[1])
if out != '-':
    n = round(spec['seconds'] * FPS)
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    for i in range(n):
        ff.stdin.write(frame(i / FPS).tobytes())
    ff.stdin.close()
    ff.wait()
    print(out, n, 'frames')
