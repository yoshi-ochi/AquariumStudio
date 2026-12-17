"""波の音（ザー…と寄せては引く音）を ffmpeg だけで作る。海の上の場面（漁法のリールなど）で、水槽の泡の音の代わりに使う。

使い方: python tools/reel/waveSound.py <出力.wav> [秒=40] [平均の大きさ dB=-26]
  低いうねり（ずっと鳴る）＋ 寄せる波（約6.5秒ごと）＋ 泡立つ高い音（約9.7秒ごと。少しずらす）を左右別の雑音から作って重ねる。
  動画より長く作る（つなぎ目はなめらかにならない）。出来た音は git に入れない。
"""
import os
import re
import subprocess
import sys

out = sys.argv[1]
sec = float(sys.argv[2]) if len(sys.argv) > 2 else 40
target = float(sys.argv[3]) if len(sys.argv) > 3 else -26
sys.stdout.reconfigure(encoding='utf-8')


def swell(period, shift, rise, floor):
    """寄せて（rise の割合で立ち上がり）引く波の大きさ。0〜1"""
    ph = f'(mod(t+{shift},{period})/{period})'
    return f"{floor}+{1 - floor}*if(lt({ph},{rise}),pow(sin({ph}/{rise}*PI/2),2),pow(cos(({ph}-{rise})/{1 - rise}*PI/2),3))"


def side(seed, late):  # late：左右で波の届く時刻を少しずらす（秒）
    n = lambda color, k: f'anoisesrc=color={color}:sample_rate=48000:duration={sec}:seed={seed + k}'
    return (
        f"{n('brown', 0)},lowpass=f=400,volume=0.22[lo{seed}];"
        f"{n('pink', 1)},highpass=f=350,lowpass=f=5500,volume='2.6*({swell(6.5, late, 0.28, 0.3)})':eval=frame[mid{seed}];"
        f"{n('white', 2)},highpass=f=2500,lowpass=f=9000,volume='0.55*({swell(9.7, 3.1 + late, 0.22, 0.08)})':eval=frame[hi{seed}];"
        f'[lo{seed}][mid{seed}][hi{seed}]amix=inputs=3:normalize=0[ch{seed}]'
    )


graph = f'{side(11, 0)};{side(29, 0.35)};[ch11][ch29]join=inputs=2:channel_layout=stereo'
raw = out + '.raw.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-filter_complex', graph + '[a]', '-map', '[a]', raw], check=True)
# 平均の大きさを合わせる（声と曲の下で鳴らす）。入りと終わりは短くなじませる
log = subprocess.run(['ffmpeg', '-i', raw, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
mean = float(re.search(r'mean_volume: (-?[\d.]+)', log).group(1))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={target - mean:.2f}dB,afade=t=in:d=0.4,afade=t=out:st={sec - 0.6}:d=0.6,alimiter=limit=0.9', out], check=True)
os.remove(raw)
print(f'✓ {out}（{sec:.0f}秒・平均 {target}dB）')
