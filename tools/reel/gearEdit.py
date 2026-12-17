"""漁法の PR リールを組み立てる：全面で撮った漁の場面（gearReel.js のコマ）と、実画面の録画（gearRecord.mjs）をつなぎ、短い字幕を重ねて縦 1080×1920 の MP4 にする。

使い方: python tools/reel/gearEdit.py <漁の場面のコマのフォルダ> <録画フォルダ> <編集の指定.json>
  漁の場面 … f_0000.jpg…（30コマ/秒）
  録画フォルダ … f_*.jpg と times.json。はじめに full.mp4（30コマ/秒）へまとめる
  編集の指定 … { "out", "water"（水の音。無ければ無音）, "grade"（漁の場面の色。ffmpeg の eq の指定。無ければそのまま）,
                 "segments": [{ "src": "scene", "a", "b", "caption" } | { "src": "rec", "a", "b", "speed", "caption" }] }
               scene の a・b はコマ番号（b は含まない）、rec の a・b は録画の秒（marks.json を見て決める）。
               "fadeIn"・"fadeOut"（秒）を付けると、その場面の入り・終わりを暗い紺へなじませる。rec に "crop": [x, y, 幅, 高さ] を付けると、画面の一部へ寄る。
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
DARK = '0x071833'

scene, rec = Path(sys.argv[1]), Path(sys.argv[2])
spec = json.loads(Path(sys.argv[3]).read_text(encoding='utf-8'))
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
    run('-f', 'concat', '-i', rec / 'list.txt', '-vf', 'fps=30', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', full)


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
    card(s.get('caption', ''), png)
    out = work / f'seg_{i}.mp4'
    if s['src'] == 'scene':
        dur = (s['b'] - s['a']) / 30
        src = ['-framerate', '30', '-start_number', s['a'], '-i', scene / 'f_%04d.jpg']
        pre = f"eq={spec['grade']}," if spec.get('grade') else ''
    else:
        sp = s.get('speed', 1)
        dur = (s['b'] - s['a']) / sp
        src = ['-ss', s['a'], '-to', s['b'], '-i', full]
        pre = f'setpts=PTS/{sp},'
        if s.get('crop'):  # 画面の一部へ寄る（x, y, 幅, 高さ。9:16 で指定する）
            pre += 'crop={2}:{3}:{0}:{1},'.format(*s['crop'])
    fades = ''
    if s.get('fadeIn'):
        fades += f",fade=t=in:st=0:d={s['fadeIn']}:color={DARK}"
    if s.get('fadeOut'):
        fades += f",fade=t=out:st={dur - s['fadeOut']:.3f}:d={s['fadeOut']}:color={DARK}"
    run(*src, '-loop', '1', '-i', png,
        '-filter_complex', f'[0:v]{pre}fps=30,scale={W}:{H}:flags=lanczos{fades}[g];[g][1:v]overlay=0:0:shortest=1,format=yuv420p',
        '-t', f'{dur:.3f}', '-c:v', 'libx264', '-crf', '17', '-r', '30', out)
    clips.append(out)
    print(f'  {at:5.2f}  {s.get("caption", "")}')
    at += dur
(work / 'clips.txt').write_text('\n'.join(f"file '{c.name}'" for c in clips))
audio = ['-stream_loop', '-1', '-i', spec['water']] if spec.get('water') else ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']
run('-f', 'concat', '-i', work / 'clips.txt', *audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-t', f'{at:.3f}', '-movflags', '+faststart', spec['out'])
print(f'✓ {spec["out"]}（{at:.1f}秒）')
