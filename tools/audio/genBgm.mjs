/**
 * 館内 BGM を計算で作って WAV に書き出す（#353）。譜面は bgmScore.js、音は bgmSynth.mjs、効果と仕上げは bgmFx.mjs。
 *   node tools/audio/genBgm.mjs --out tools/audio/out/bgm-hikari.wav
 *   --seed <数>   粒の音の抜き方・揺れの乱数（既定 7）
 *   --tail        余韻を頭へ折り返さず、曲の後ろに付けたまま書き出す（ゲーム用。長さは曲 + 余韻 12 秒）
 * --tail なしの WAV は頭と終わりがつながる（そのままループできる。試聴用）。
 * ゲームに入れる形（public/audio/bgm-hikari.mp3。22.05kHz・80kbps）は、--tail の WAV から作る：
 *   node tools/audio/genBgm.mjs --tail --out tools/audio/out/bgm-hikari-tail.wav
 *   ffmpeg -y -i tools/audio/out/bgm-hikari-tail.wav -ar 22050 -c:a libmp3lame -b:a 80k public/audio/bgm-hikari.mp3
 * ゲームは同じ曲を「曲の長さ」ごとに重ねて鳴らす（src/audio/bgmPlayer.js）。圧縮で頭に入る無音がどちらにも同じだけ入るので、つなぎ目がずれない。
 * 曲の長さを変えたら src/audio/audioData.js の BGM.loop も直す。
 */
import fs from 'node:fs';
import path from 'node:path';
import { BPM, BEATS, CHORDS, SECTIONS, MELODIES, FORM, ARP_PATTERNS } from './bgmScore.js';
import { SR, rng, makeBus, pad, bass, pluck, lead } from './bgmSynth.mjs';
import { pingPong, reverb, foldLoop, master, wav } from './bgmFx.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const out = path.resolve(arg('out', 'tools/audio/out/bgm-hikari.wav'));
const rand = rng(Number(arg('seed', 7)));
const keepTail = process.argv.includes('--tail');

const beat = 60 / BPM;
const bar = beat * BEATS;
const bars = FORM.length * 8;
const loopLen = Math.round(bars * bar * SR);
const TAIL = 12; // 余韻の分（秒）。あとで頭へ折り返す
const bus = makeBus(loopLen + TAIL * SR);

FORM.forEach((part, p) => {
  const chords = SECTIONS[part.section];
  chords.forEach((name, b) => {
    const c = CHORDS[name];
    const t0 = (p * 8 + b) * bar;
    for (const m of c.pad) pad(bus, rand, m, t0, bar, 0.05);
    pad(bus, rand, c.bass + 12, t0, bar, 0.035);
    bass(bus, c.bass, t0, bar - 0.12, 0.3 * part.bass);
    // 粒の音：8分音符。小節の頭は必ず鳴らし、ほかは密度に応じて抜く
    const pat = ARP_PATTERNS[b % 2];
    pat.forEach((k, s) => {
      if (s > 0 && rand() > part.arp) return;
      const vel = s === 0 ? 0.95 : s === 4 ? 0.8 : 0.5 + rand() * 0.25;
      const late = s % 2 ? 0.012 : 0; // 裏の音を少し遅らせて、機械的に聞こえないようにする
      pluck(bus, c.pad[k] + part.arpOct, Math.max(0, t0 + s * beat * 0.5 + late + (rand() - 0.5) * 0.008), vel, s % 2 ? 0.45 : -0.4, 0.085);
    });
  });
  if (part.melody) {
    for (const [b, bt, len, m] of MELODIES[part.section]) lead(bus, m, (p * 8 + b) * bar + bt * beat, len * beat - 0.05, 0.062);
  }
});

pingPong(bus, beat * 0.75, 0.36);
reverb(bus, { room: 0.94, damp: 0.38, wet: 0.5 });
const ch = keepTail ? [bus.dryL, bus.dryR] : foldLoop(bus, loopLen);
const stat = master(ch);

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, wav(ch, rand));
console.log(`${out}\n${keepTail ? `余韻つき（+${TAIL} 秒）  ` : ''}長さ ${(loopLen / SR).toFixed(1)} 秒（${bars} 小節・${BPM} BPM）  ピーク ${stat.peakDb.toFixed(1)} dBFS  RMS ${stat.rmsDb.toFixed(1)} dBFS  つなぎ目の差 ${stat.seam.toFixed(2)} 倍`);
