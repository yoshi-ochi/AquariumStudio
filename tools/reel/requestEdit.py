"""コメントの要望のリールをつなぐ：4種の場面 → 地図の場面（カードを上に重ねる）→ 終わりの全体。
使い方: python tools/reel/requestEdit.py <コマのフォルダ> <カード.png> <地図.mp4> <出力.mp4> [--at 22.2] [--fade 0.4] [--water 水の音.wav]
  コマは tools/reel/request01.js の capture が書いた f_0000.jpg〜（30コマ/秒）。--at は地図をはさむ秒（request01.js の MAP_AT）。
  カードは commentCard.py が作った 1080×1920 の透明な PNG。request01.js が小さくして上に残す位置（幅 680・上 236）と同じ所に重ねる。
  つなぎ目は --fade 秒で重ねて切り替える。--water を付けると水の音を入れる（動画より長い音を渡す。声と曲は、このあと voiceover.mjs で重ねる）。
"""
import subprocess
import sys
import tempfile
from PIL import Image

sys.stdout.reconfigure(encoding='utf-8')
args = sys.argv[1:]


def opt(name, default):
    if name not in args:
        return default
    i = args.index(name)
    v = float(args[i + 1])
    del args[i:i + 2]
    return v


AT, FADE = opt('--at', 22.2), opt('--fade', 0.4)
water = None
if '--water' in args:
    i = args.index('--water')
    water = args[i + 1]
    del args[i:i + 2]
frames, card_png, map_mp4, out = args
W, H, CW, CTOP = 1080, 1920, 680, 236

card = Image.open(card_png).convert('RGBA')
card = card.crop(card.getbbox())
card = card.resize((CW, round(card.height * CW / card.width)), Image.LANCZOS)
small = Image.new('RGBA', (W, H), (0, 0, 0, 0))
small.paste(card, ((W - CW) // 2, CTOP))
tmp = tempfile.NamedTemporaryFile(suffix='.png', delete=False).name
small.save(tmp)

probe = lambda f: float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
map_len = probe(map_mp4)
norm = 'fps=30,format=yuv420p,settb=AVTB'
fc = (
    f'[0:v]split[a0][b0];[a0]trim=0:{AT + FADE / 2},setpts=PTS-STARTPTS,{norm}[a];'
    f'[b0]trim=start={AT - FADE / 2},setpts=PTS-STARTPTS,{norm}[b];'
    f'[1:v][2:v]overlay=0:0,{norm}[m];'
    f'[a][m]xfade=transition=fade:duration={FADE}:offset={AT - FADE / 2}[am];'
    f'[am][b]xfade=transition=fade:duration={FADE}:offset={AT - FADE / 2 + map_len - FADE}[v]'
)
audio = ['-i', water] if water else []
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-start_number', '0', '-i', f'{frames}/f_%04d.jpg', '-i', map_mp4, '-loop', '1', '-t', str(map_len), '-i', tmp, *audio,
                '-filter_complex', fc, '-map', '[v]', *(['-map', '3:a', '-c:a', 'aac', '-b:a', '160k', '-shortest'] if water else []),
                '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-movflags', '+faststart', out], check=True)
print(out, f'{probe(out):.2f} 秒（地図は {AT - FADE / 2:.2f} 秒から。終わりの場面は {AT - FADE / 2 + map_len - FADE:.2f} 秒から＝4種の場面の {AT - FADE / 2:.2f} 秒の続き）')
