"""操作紹介の動画を組み立てる：playRecord.mjs の録画から場面を切り出し、早送りし、題と説明の文字を付けて縦 1080×1920 の MP4 にする。

使い方: python tools/reel/playEdit.py <録画フォルダ> <編集の指定.json>
  録画フォルダ … playRecord.mjs の出力（f_*.jpg と times.json）。はじめに full.mp4（30コマ/秒）へまとめる
  編集の指定 … { "out", "title", "water"（水の音。例 docs/sns/reel-01/water.wav。無ければ無音）, "segments": [{ "a", "b", "speed", "caption" }] }
               a・b は録画の秒（marks.json を見て決める）。ゲーム画面は縮めて中央に置き、上に題と説明を出す
出力のあと、声と曲は voiceover.mjs で重ねる（各場面の始まりの秒を表示する）。
"""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding='utf-8')

W, H = 1080, 1920
GW, GH, GX, GY = 734, 1306, 173, 300  # ゲーム画面の大きさと位置（上220px・下420px を避けて中央寄り）
FONT = 'C:/Windows/Fonts/YuGothB.ttc'

rec = Path(sys.argv[1])
spec = json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
work = rec / 'edit'
work.mkdir(exist_ok=True)
run = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True)

full = rec / 'full.mp4'
if not full.exists():
    t = json.loads((rec / 'times.json').read_text())
    lines = []
    for i, x in enumerate(t):
        d = max(0.001, (t[i + 1] if i + 1 < len(t) else x + 0.033) - x)
        lines += [f'file f_{i:05d}.jpg', f'duration {d:.4f}']
    (rec / 'list.txt').write_text('\n'.join(lines))
    run('-f', 'concat', '-i', rec / 'list.txt', '-vf', 'fps=30', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', full)


def card(caption, path):
    """背景・題・説明・ゲーム画面の枠を1枚に描く（ゲーム画面はこの上に重ねる）"""
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        k = y / H
        d.line([(0, y), (W, y)], fill=(int(12 - 9 * k), int(40 - 28 * k), int(82 - 48 * k)))
    small = ImageFont.truetype(FONT, 38)
    big = ImageFont.truetype(FONT, 56)
    d.text((W / 2, 128), spec['title'], font=small, fill=(191, 225, 255), anchor='mm')
    d.text((W / 2, 216), caption, font=big, fill=(255, 255, 255), anchor='mm')
    d.rounded_rectangle([GX - 6, GY - 6, GX + GW + 6, GY + GH + 6], radius=22, outline=(120, 190, 255), width=6)
    im.save(path)


clips = []
at = 0.0
print('場面の始まり（秒）と説明：')
for i, s in enumerate(spec['segments']):
    png = work / f'card_{i}.png'
    card(s['caption'], png)
    sp = s.get('speed', 1)
    dur = (s['b'] - s['a']) / sp
    out = work / f'seg_{i}.mp4'
    run('-ss', s['a'], '-to', s['b'], '-i', full, '-loop', '1', '-i', png,
        '-filter_complex', f'[0:v]setpts=PTS/{sp},fps=30,scale={GW}:{GH}:flags=lanczos[g];[1:v][g]overlay={GX}:{GY}:shortest=1,format=yuv420p',
        '-t', f'{dur:.3f}', '-c:v', 'libx264', '-crf', '18', '-r', '30', out)
    clips.append(out)
    print(f'  {at:5.1f}  {s["caption"]}')
    at += dur
(work / 'clips.txt').write_text('\n'.join(f"file '{c.name}'" for c in clips))
audio = ['-stream_loop', '-1', '-i', spec['water']] if spec.get('water') else ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']
run('-f', 'concat', '-i', work / 'clips.txt', *audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', f'{at:.3f}', '-movflags', '+faststart', spec['out'])
print(f'✓ {spec["out"]}（{at:.1f}秒）')
