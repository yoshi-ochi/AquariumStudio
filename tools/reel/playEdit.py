"""プレー画面の動画を組み立てる：playRecord.mjs の録画から場面を切り出し、早送りし、短い字幕を重ねて縦 1080×1920 の MP4 にする。

使い方: python tools/reel/playEdit.py <録画フォルダ> <編集の指定.json>
  録画フォルダ … playRecord.mjs の出力（f_*.jpg と times.json）。はじめに full.mp4（30コマ/秒）へまとめる
  編集の指定 … { "out", "water"（水の音。例 docs/sns/reel-01/water.wav。無ければ無音）, "segments": [{ "a", "b", "speed", "caption" }] }
               a・b は録画の秒（marks.json を見て決める）。ゲーム画面を全面に映し、字幕だけを上に重ねる（題や手順の番号は付けない）
出力のあと、声と曲は voiceover.mjs で重ねる（各場面の始まりの秒を表示する）。
"""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding='utf-8')

W, H = 1080, 1920
CY = 330  # 字幕の高さ（上220px の外）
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
    """字幕1枚（透明の地に、暗い帯と白い文字）"""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    if caption:
        d = ImageDraw.Draw(im)
        font = ImageFont.truetype(FONT, 58)
        w = d.textlength(caption, font=font)
        d.rounded_rectangle([W / 2 - w / 2 - 36, CY - 58, W / 2 + w / 2 + 36, CY + 58], radius=58, fill=(4, 16, 40, 205))
        d.text((W / 2, CY), caption, font=font, fill=(255, 255, 255), anchor='mm')
    im.save(path)


clips = []
at = 0.0
print('場面の始まり（秒）と字幕：')
for i, s in enumerate(spec['segments']):
    png = work / f'card_{i}.png'
    card(s['caption'], png)
    sp = s.get('speed', 1)
    dur = (s['b'] - s['a']) / sp
    out = work / f'seg_{i}.mp4'
    run('-ss', s['a'], '-to', s['b'], '-i', full, '-loop', '1', '-i', png,
        '-filter_complex', f'[0:v]setpts=PTS/{sp},fps=30,scale={W}:{H}:flags=lanczos[g];[g][1:v]overlay=0:0:shortest=1,format=yuv420p',
        '-t', f'{dur:.3f}', '-c:v', 'libx264', '-crf', '18', '-r', '30', out)
    clips.append(out)
    print(f'  {at:5.1f}  {s["caption"]}')
    at += dur
(work / 'clips.txt').write_text('\n'.join(f"file '{c.name}'" for c in clips))
audio = ['-stream_loop', '-1', '-i', spec['water']] if spec.get('water') else ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']
run('-f', 'concat', '-i', work / 'clips.txt', *audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', f'{at:.3f}', '-movflags', '+faststart', spec['out'])
print(f'✓ {spec["out"]}（{at:.1f}秒）')
