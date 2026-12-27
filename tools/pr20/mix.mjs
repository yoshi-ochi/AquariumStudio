/**
 * 撮った動画（音なし）に、場の音・出来事の音・曲・声を付けて書き出す（開発用）。
 *   node tools/pr20/mix.mjs <撮影の出力フォルダ> <音の素材 docs/sns のある場所> <書き出し先> [01 02 …]
 * 曲は手元の自作 BGM。書き出しは H.264・AAC・faststart（Threads・Instagram の条件）、音の大きさは -15 LUFS（04 は静かに -19）
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { POSTS } from './posts.mjs';
import { writeSound } from './sound.mjs';

const [OUT, REPO, DEST, ...ONLY] = process.argv.slice(2);
const BGM = { loop: 'docs/sns/play-01/bgm_loop.wav', dreamy: 'docs/sns/reel-01/bgm_dreamy.wav', hikari: 'tools/audio/out/bgm-hikari.wav' };
const VOL = { loop: 0.32, dreamy: 0.4, hikari: 0.6 };
/** 映像の上限（kbps）。保存先は無料の 1GB なので控えめにし、細かい物が一斉に動く回だけ上げる（1本 50MB まで） */
const RATE = { '01': 7500, 14: 5500, 16: 5500 };
const run = (args) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...args], { encoding: 'utf8', maxBuffer: 2 ** 26 });
  if (r.status) throw new Error(r.stderr.slice(-1500));
  return r.stderr;
};

for (const [i, p] of POSTS.entries()) {
  const no = p.id.slice(0, 2);
  if (ONLY.length && !ONLY.includes(no)) continue;
  const f = (n) => path.join(OUT, n);
  const cues = JSON.parse(fs.readFileSync(f(`${p.id}.cues.json`), 'utf8'));
  writeSound(f(`${no}-amb.wav`), p.amb, cues, i + 1);
  const voice = no === '04' ? [] : JSON.parse(fs.readFileSync(f(`voice-${no}.json`), 'utf8'));
  const input = ['-i', f(`${no}-amb.wav`)];
  const parts = [];
  const mix = ['[0:a]'];
  if (BGM[p.bgm]) {
    input.push('-stream_loop', '-1', '-t', '45', '-i', path.join(REPO, BGM[p.bgm]));
    parts.push(`[1:a]aresample=48000,volume=${VOL[p.bgm]},afade=t=in:d=0.6,afade=t=out:st=43.2:d=1.8[m]`);
    mix.push('[m]');
  }
  const v0 = input.filter((x) => x === '-i').length;
  voice.forEach((v, k) => {
    input.push('-i', v.file);
    parts.push(`[${v0 + k}:a]adelay=${Math.round(v.at * 1000)}:all=1,volume=1.15[v${k}]`);
    mix.push(`[v${k}]`);
  });
  parts.push(`${mix.join('')}amix=inputs=${mix.length}:duration=first:normalize=0[a]`);
  const wav = f(`${no}-mix.wav`);
  run([...input, '-filter_complex', parts.join(';'), '-map', '[a]', '-c:a', 'pcm_f32le', '-ar', '48000', wav]);
  const lufs = Number(run(['-i', wav, '-af', 'ebur128', '-f', 'null', '-']).match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s)/)[1]);
  const gain = (no === '04' ? -19 : -15) - lufs;
  const mp4 = path.join(DEST, `${p.id}.mp4`);
  run(['-i', f(`${p.id}.raw.mp4`), '-i', wav, '-map', '0:v', '-map', '1:a', '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.79:level=false`, '-c:v', 'libx264', '-preset', 'medium', '-threads', '3', '-crf', '21', '-maxrate', `${RATE[no] ?? 3500}k`, '-bufsize', `${2 * (RATE[no] ?? 3500)}k`, '-pix_fmt', 'yuv420p', '-r', '30', '-g', '60', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-t', '45', '-movflags', '+faststart', mp4]);
  console.log(p.id, `${(fs.statSync(mp4).size / 1048576).toFixed(1)}MB`, `${lufs} → ${(lufs + gain).toFixed(1)} LUFS`, `音の合図 ${cues.length}`, `声 ${voice.length}`);
}
