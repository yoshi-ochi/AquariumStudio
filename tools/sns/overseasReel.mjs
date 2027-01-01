/**
 * 海外版リールを作る：字幕なしの元に、言語ごとの字幕と声（Google Cloud TTS）を載せて書き出す。手順は docs/sns/overseas.md。
 *   node tools/sns/overseasReel.mjs voice [動画,…] [言語,…]   … 声だけ作り、時間に収まるかを一覧にする
 *   node tools/sns/overseasReel.mjs sheet [動画,…]             … 全言語の字幕を1枚に並べた確認用の絵（<作業>/sheet-*.jpg）
 *   node tools/sns/overseasReel.mjs build [動画,…] [言語,…]   … D:/AquariumStudio_reels/voice/<言語>/<動画>_<言語>_voice.mp4
 * 台本：docs/sns/overseas-lines.txt（書き方はファイルの先頭）。字幕なしの元：D:/AquariumStudio_reels/master/<動画>.mp4
 *   （撮り方：tools/pr20/run.mjs の /rec に {"bare":true}、または tools/reel/capture.mjs の --bare）
 * 鍵は D:/tools/google-tts.key（ユーザーが置いた。中身を表示しない）。playwright-core の場所は PW_CORE、作業フォルダは OV_TMP で渡せる。
 */
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { LOOK } from './overseasCover.mjs';

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MAIN = process.env.SNS_MAIN ?? 'D:/claude_app/AquariumApp'; // 日本語の動画と曲は本体フォルダにだけある
const REELS = process.env.SNS_REELS ?? 'D:/AquariumStudio_reels';
const TMP = process.env.OV_TMP ?? path.join(os.tmpdir(), 'overseas-reel');
const LANGS = ['en', 'ko', 'zh-TW', 'zh-HK', 'es', 'th'];
const VOICE = { en: 'en-US-Chirp3-HD-Leda', ko: 'ko-KR-Chirp3-HD-Leda', 'zh-TW': 'cmn-TW-Wavenet-A', 'zh-HK': 'yue-HK-Chirp3-HD-Leda', es: 'es-US-Chirp3-HD-Leda', th: 'th-TH-Chirp3-HD-Leda' };
const [BASE, MAX] = [1.08, 1.4]; // 読む速さ（ふだん・時間に収まらないとき）
const SR = 48000;
/** 種類ごとの字の大きさと高さ（日本語の動画と同じ） */
const STYLE = { T: [88, 370], N: [84, 370], F: [58, 560], P: [54, 600], BRAND: [46, 590], ASK: [76, 370] };

// ---------- 台本 ----------
const cells = (s) => {
  const c = s.split(' | ').map((x) => x.trim());
  return Object.fromEntries(LANGS.map((l, i) => [l, c[i] === '=' ? (i === 3 ? c[2] : null) : c[i]]));
};
function load() {
  const common = {};
  const out = [];
  for (const row of fs.readFileSync(path.join(ROOT, 'docs/sns/overseas-lines.txt'), 'utf8').split(/\r?\n/)) {
    if (!row.trim() || row.startsWith(';')) continue;
    if (row.startsWith('# ')) {
      const [video, src, dur] = row.slice(2).split('|').map((s) => s.trim());
      out.push({ video, src, dur: Number(dur), lines: [] });
      continue;
    }
    const [head, ...rest] = row.split(' | ');
    const body = rest.join(' | ');
    const [a, b, kind] = head.trim().split(' ');
    const v = out.at(-1);
    if (!v) common[a] = cells(body);
    else if (a === 'say') {
      const s = cells(body);
      s['zh-HK'] = body.split(' | ')[3].trim() === '=' ? null : s['zh-HK'];
      v.lines.at(-1).say = s;
    } else if (kind === 'ASK' || kind === 'REQ') {
      v.lines.push({ at: +a, to: +b, kind: 'ASK', t: common[kind] }, { at: +a + 0.4, to: +b, kind: 'BRAND', mute: true, t: Object.fromEntries(LANGS.map((l) => [l, LOOK[l].brand])) });
    } else if (/^P\d/.test(kind)) {
      v.lines.push({ at: +a, to: +b, kind: 'P', mute: true, t: Object.fromEntries(LANGS.map((l) => [l, common.P[l].replace('#', kind.slice(1))])) });
    } else v.lines.push({ at: +a, to: +b, kind, mute: kind === 'CARD', t: cells(body) });
  }
  for (const v of out) for (const x of v.lines) for (const l of LANGS) if (!x.t[l]) throw new Error(`${v.video} ${x.at}秒 ${l} の文がありません`);
  return out;
}

// ---------- 字幕の絵 ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const CSS = `*{margin:0;box-sizing:border-box}body{background:transparent;width:1080px;height:1920px;position:relative;overflow:hidden}
.l{position:absolute;left:0;width:1080px;text-align:center;white-space:nowrap;font-weight:800;color:#fff;line-height:1.32;paint-order:stroke fill;-webkit-text-stroke:.17em rgba(2,10,28,.85);stroke-linejoin:round}
.BRAND{color:#aee4ff}
.card{position:absolute;left:60px;width:960px;top:820px;transform:translateY(-50%);background:#fff;border-radius:36px;padding:44px 110px 40px 164px;font-weight:500;font-size:46px;line-height:1.45;color:#000}
.card svg{position:absolute}.name{width:250px;height:28px;border-radius:8px;background:#969696;filter:blur(7px);margin-bottom:20px}.sub{font-size:30px;color:#737373;font-weight:700;margin-top:14px}`;
const TRANSLATED = { en: 'Translated from Japanese', ko: '일본어에서 번역됨', 'zh-TW': '譯自日文', 'zh-HK': '譯自日文', es: 'Traducido del japonés', th: 'แปลจากภาษาญี่ปุ่น' };
function html(x, l) {
  const rows = x.t[l].split('/').map(esc).join('<br>');
  const font = `font-family:'${LOOK[l].font}'`;
  if (x.kind === 'CARD') {
    return `<div class="card" lang="${l}" style="${font}"><svg style="left:40px;top:44px" width="96" height="96" viewBox="0 0 96 96"><defs><clipPath id="c"><circle cx="48" cy="48" r="48"/></clipPath></defs><g clip-path="url(#c)"><rect width="96" height="96" fill="#dbdbdb"/><circle cx="48" cy="36" r="18" fill="#fff"/><circle cx="48" cy="96" r="36" fill="#fff"/></g></svg><div class="name"></div>${rows}<div class="sub">${TRANSLATED[l]}</div><svg style="right:38px;top:96px" width="50" height="46" viewBox="0 0 50 46"><path d="M25 42C5 27 3 19 3 14 3 7 8 3 14 3c5 0 9 3 11 7 2-4 6-7 11-7 6 0 11 4 11 11 0 5-2 13-22 28z" fill="none" stroke="#737373" stroke-width="4"/></svg></div>`;
  }
  const [size, y] = STYLE[x.kind];
  // 名前が2行のとき、下の一言はその分だけ下げる
  const top = y + (x.drop ?? 0) - size * 0.66;
  return `<div class="l ${x.kind}" lang="${l}" style="${font};font-size:${size}px;top:${top}px" data-top="${y + (x.drop ?? 0)}"><span>${rows}</span></div>`;
}
let _page;
let _browser;
async function page() {
  if (_page) return _page;
  const { chromium } = await import(process.env.PW_CORE ? pathToFileURL(process.env.PW_CORE).href : 'playwright-core');
  _browser = await chromium.launch({ channel: 'chrome', headless: true });
  _page = await _browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await _page.setContent(`<style>${CSS}</style><main></main>`);
  return _page;
}
/** 1枚を描き、必要な範囲だけの PNG にする。幅 1000px を超える字は縮める */
async function png(x, l) {
  const src = html(x, l);
  const base = path.join(TMP, 'cap', createHash('sha1').update(CSS + src).digest('hex').slice(0, 16));
  if (!fs.existsSync(`${base}.json`)) {
    fs.mkdirSync(path.dirname(base), { recursive: true });
    const p = await page();
    const r = await p.evaluate((h) => {
      document.querySelector('main').innerHTML = h;
      const e = document.querySelector('.l') ?? document.querySelector('.card');
      const s = e.querySelector('span');
      let px = parseFloat(getComputedStyle(e).fontSize);
      const want = px;
      if (s) while (s.getBoundingClientRect().width > 1000) {
        e.style.fontSize = `${--px}px`;
        e.style.top = `${e.dataset.top - px * 0.66}px`;
      }
      const b = (s ?? e).getBoundingClientRect();
      const m = s ? px * 0.35 : 12;
      const [X, Y] = [Math.max(0, Math.floor(b.x - m)), Math.floor(b.y - m)];
      return { x: X, y: Y, width: Math.min(1080 - X, Math.ceil(b.width + 2 * m)), height: Math.ceil(b.height + 2 * m), px, want };
    }, src);
    await p.screenshot({ path: `${base}.png`, omitBackground: true, clip: { x: r.x, y: r.y, width: r.width, height: r.height } });
    fs.writeFileSync(`${base}.json`, JSON.stringify(r));
  }
  const r = JSON.parse(fs.readFileSync(`${base}.json`, 'utf8'));
  if (r.px < r.want * 0.72) console.log(`  小さい字 ${l} ${r.px}/${r.want}px ${x.t[l]}`);
  return { file: `${base}.png`, ...r };
}

// ---------- 声 ----------
function spoken(x, l) {
  let t = x.say?.[l] ?? x.t[l];
  const zh = l.startsWith('zh');
  t = t.replace(/[：:]\//g, zh ? '，' : ', ').replace(/\//g, zh ? '' : l === 'th' ? ' ' : ' ').replace(/[“”‘’「」『』]/g, (c) => (l === 'en' && c === '’' ? "'" : ''));
  if (zh) t = t.replace(/(\d+)公分/, '$1公分').replace(/30厘米/, '三十厘米');
  return l !== 'th' && !/[.!?。！？]$/.test(t) ? t + (zh ? '。' : '.') : t;
}
let key;
async function tts(text, l, rate) {
  const file = path.join(TMP, 'tts', `${createHash('sha1').update(`${VOICE[l]}|${rate.toFixed(2)}|${text}`).digest('hex').slice(0, 16)}.wav`);
  if (!fs.existsSync(file)) {
    key ??= fs.readFileSync('D:/tools/google-tts.key', 'utf8').replace(/^\uFEFF/, '').trim();
    const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', { method: 'POST', headers: { 'X-Goog-Api-Key': key, 'Content-Type': 'application/json' }, body: JSON.stringify({ input: { text }, voice: { languageCode: VOICE[l].split('-').slice(0, 2).join('-'), name: VOICE[l] }, audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: SR, speakingRate: rate } }) });
    const j = await r.json();
    if (!r.ok) throw new Error(`TTS ${r.status}: ${(j.error?.message ?? '').replaceAll(key, '***').slice(0, 300)}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(`${file}.part`, Buffer.from(j.audioContent, 'base64'));
    fs.renameSync(`${file}.part`, file);
  }
  const b = fs.readFileSync(file);
  const i = b.indexOf('data') + 8;
  const x = Float32Array.from({ length: (b.length - i) >> 1 }, (_, n) => b.readInt16LE(i + 2 * n) / 32768);
  // 前後の無音を落とす（語頭の弱い音のため、前は 0.12 秒残す）
  let [s, e] = [0, x.length - 1];
  while (s < e && Math.abs(x[s]) < 0.012) s++;
  while (e > s && Math.abs(x[e]) < 0.012) e--;
  if (e - s < SR * 0.1) throw new Error(`無音：${l} ${text}`);
  return x.subarray(Math.max(0, s - 0.12 * SR), Math.min(x.length, e + 0.08 * SR));
}
/** 1本分の声：始まる秒・長さ・速さ。次の文や終わりにかかるときは速くする */
async function voices(v, l) {
  const list = v.lines.filter((x) => !x.mute).sort((a, b) => a.at - b.at);
  const out = [];
  let end = 0;
  for (const [i, x] of list.entries()) {
    const at = Math.max(x.at + 0.1, end + 0.05);
    const room = (list[i + 1]?.at ?? v.dur - 0.3) + (list[i + 1] ? 0.1 : 0) - at - 0.05;
    const text = spoken(x, l);
    let rate = BASE;
    let w;
    for (let k = 0; k < 4; k++) {
      w = await tts(text, l, rate);
      if (w.length / SR <= room || rate >= MAX) break;
      rate = Math.min(MAX, Math.round(rate * Math.max(1.03, (w.length / SR / room) * 1.02) * 100) / 100);
    }
    const len = w.length / SR;
    end = at + len;
    out.push({ at, len, rate, room, text, w, late: at - x.at - 0.1 });
  }
  return out;
}
/** 声を1本の波にする（文ごとに大きさをそろえる） */
function track(list, dur) {
  const y = new Float32Array(Math.ceil((dur + 0.5) * SR));
  for (const { at, w } of list) {
    let [s, n] = [0, 0];
    for (const a of w) if (Math.abs(a) > 0.01) { s += a * a; n++; }
    const g = 10 ** (-19.5 / 20) / Math.sqrt(s / n);
    const o = Math.round(at * SR);
    for (let i = 0; i < w.length && o + i < y.length; i++) y[o + i] += w[i] * g;
  }
  return Buffer.from(y.buffer);
}

// ---------- 書き出し ----------
const masterOf = (v) => path.join(REELS, 'master', `${v.video}.mp4`);
/** 名前が2行になる言語では、下の一言を1行分下げる */
const placed = (v, l) => v.lines.map((x) => {
  if (x.kind !== 'F' && x.kind !== 'P' && x.kind !== 'BRAND') return x;
  const up = v.lines.find((o) => 'TN'.includes(o.kind) && o.at <= x.at && o.to >= x.at);
  const rows = (up?.t[l] ?? x.t[l]).split('/').length;
  return x.kind === 'F' && rows > 1 ? { ...x, drop: 84 } : x;
});
async function build(v, l) {
  const list = await voices(v, l);
  const caps = [];
  for (const x of placed(v, l)) caps.push([x, await png(x, l)]);
  const dir = path.join(REELS, 'voice', l);
  fs.mkdirSync(dir, { recursive: true });
  const wav = path.join(TMP, `${v.video}-${l}.f32`);
  fs.writeFileSync(wav, track(list, v.dur));
  const dest = path.join(dir, `${v.video}_${l}_voice.mp4`);
  const inputs = ['-i', masterOf(v), '-i', `${MAIN}/docs/sns/${v.src}/${v.src}.mp4`, '-i', `${MAIN}/docs/sns/gear-01/bgm_loop.wav`, '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', wav];
  const g = [];
  let last = '[0:v]';
  caps.forEach(([x, p], i) => {
    const d = x.to - x.at;
    inputs.push('-i', p.file);
    const n = Math.round(d * 30);
    // PNG を1回だけ読んで繰り返す（-loop 1 だとコマごとに読み直して遅い）
    g.push(`[${i + 4}:v]format=yuva420p,loop=loop=${n - 1}:size=1:start=0,setpts=N/30/TB,fade=t=in:d=0.2:alpha=1,fade=t=out:st=${(d - 0.2).toFixed(3)}:d=0.2:alpha=1,setpts=PTS+${x.at}/TB[c${i}]`);
    g.push(`${last}[c${i}]overlay=${p.x}:${p.y}:eof_action=pass[o${i}]`);
    last = `[o${i}]`;
  });
  g.push(`${last}fade=t=out:st=${v.dur - 0.25}:d=0.25:color=0x01040c,format=yuv420p[v]`);
  g.push(`[2:a]volume=0.45,afade=t=in:d=1,afade=t=out:st=${v.dur - 1.5}:d=1.5[m];[1:a]aresample=${SR}[amb];[amb][m]amix=inputs=2:duration=first:normalize=0[b];[3:a]lowpass=f=11000,pan=stereo|c0=c0|c1=c0,asplit[s][k];[b][k]sidechaincompress=threshold=0.03:ratio=2:attack=60:release=400[d];[d][s]amix=inputs=2:duration=first:normalize=0,volume=2.7dB,alimiter=limit=0.95:level=false[a]`);
  const part = `${dest}.part.mp4`;
  const enc = (codec) => run('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', g.join(';'), '-map', '[v]', '-map', '[a]', '-t', String(v.dur), '-r', '30', ...codec, '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', part], { maxBuffer: 1 << 24 });
  await enc(['-c:v', 'h264_qsv', '-preset', 'slow', '-global_quality', '19', '-maxrate', '14M', '-bufsize', '28M'])
    .catch(() => enc(['-threads', '4', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-maxrate', '14M', '-bufsize', '28M']));
  fs.renameSync(part, dest);
  fs.rmSync(wav);
  return (fs.statSync(dest).size / 1048576).toFixed(1);
}

/** 確認用：字幕ごとに、真ん中の秒のコマへ重ねて言語を横に並べる */
async function sheet(v) {
  const times = [...new Set(v.lines.filter((x) => x.kind !== 'BRAND' && x.kind !== 'P').map((x) => Math.min(x.to - 0.3, x.at + 0.9)))];
  const rows = [];
  for (const [n, t] of times.entries()) {
    const bg = path.join(TMP, `bg-${v.video}-${n}.png`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', masterOf(v), '-frames:v', '1', bg]);
    for (const l of LANGS) {
      const on = [];
      for (const x of placed(v, l)) if (x.at <= t && x.to >= t) on.push(await png(x, l));
      rows.push({ bg, on });
    }
  }
  const args = rows.flatMap((r) => [r.bg, ...r.on.map((p) => p.file)].flatMap((f) => ['-i', f]));
  const g = [];
  let k = 0;
  const cells = rows.map((r, i) => {
    let last = `[${k++}:v]`;
    for (const [j, p] of r.on.entries()) {
      g.push(`${last}[${k++}:v]overlay=${p.x}:${p.y}[q${i}_${j}]`);
      last = `[q${i}_${j}]`;
    }
    g.push(`${last}crop=1080:1200:0:200,scale=300:-1[z${i}]`);
    return `[z${i}]`;
  });
  const lay = rows.map((_, i) => `${300 * (i % 12)}_${334 * Math.floor(i / 12)}`).join('|');
  g.push(`${cells.join('')}xstack=inputs=${rows.length}:layout=${lay}:fill=black[out]`);
  const out = path.join(TMP, `sheet-${v.video}.jpg`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...args, '-filter_complex', g.join(';'), '-map', '[out]', '-frames:v', '1', '-q:v', '3', out]);
  return out;
}

const [cmd, pick = 'all', only = 'all'] = process.argv.slice(2);
if (!['voice', 'sheet', 'build'].includes(cmd)) {
  console.error('使い方：node tools/sns/overseasReel.mjs voice|sheet|build [動画,…|all] [言語,…|all]');
  process.exit(1);
}
fs.mkdirSync(TMP, { recursive: true });
const videos = load().filter((v) => pick === 'all' || pick.split(',').includes(v.video));
const langs = only === 'all' ? LANGS : only.split(',');
try {
  for (const v of videos) {
    if (cmd === 'sheet') {
      console.log(await sheet(v));
      continue;
    }
    for (const l of langs) {
      if (cmd === 'build') {
        console.log(`✓ ${v.video} ${l} ${await build(v, l)}MB`);
        continue;
      }
      for (const o of await voices(v, l)) {
        if (o.len > o.room + 0.02) console.log(`✗ 長い ${v.video} ${l} ${o.len.toFixed(2)}/${o.room.toFixed(2)}秒 x${o.rate} ${o.text}`);
        else if (o.rate > 1.25 || o.late > 0.3) console.log(`  速い・遅れ ${v.video} ${l} x${o.rate} +${o.late.toFixed(2)}秒 ${o.text}`);
      }
    }
  }
} finally {
  await _browser?.close();
}
