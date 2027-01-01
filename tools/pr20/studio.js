/**
 * PR 動画（20本・各45秒）を1コマずつ描いて MP4 にする撮影ページ（開発用。動かすのは run.mjs）。
 * 作品は films/*.js の FILMS。1本 = { id, sets: () => ({ 名前: 舞台 }), shots: [{ d: 秒, set, cam, on? }], lines: [{ at, to, cap }], grade, pre }
 */
import * as THREE from 'three';
import { Muxer, ArrayBufferTarget } from '/@pr20/mp4-muxer.mjs';
import { clamp01, smooth } from './kit.js';
import { watchCues } from './cues.js';
import { WAVE_PARAMS, bakeWaves, waveCacheKey } from '/src/water/waveBaker.js';
import { loadCached, saveCached, loadShipped } from '/src/water/waveCache.js';
import { setWaveData } from '/src/water/waterSurface.js';
import { FILMS } from './films/index.js';

export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const DUR = 45;
const DT = 1 / FPS;
/** 1本の長さ（秒）。film.dur が無ければ 45 秒 */
const durOf = (film) => film.dur ?? DUR;
const FONT = '"Yu Gothic", "YuGothic", "Meiryo", sans-serif';
const RECV = new URLSearchParams(location.search).get('recv');

const APP = window.__app; // ゲーム本体のページで動かすとき（館内の回。hallSet.js）は、ゲームの描画器を使う
const gl = APP ? APP.sceneMgr.renderer.domElement : document.createElement('canvas');
const renderer = APP?.sceneMgr.renderer ?? new THREE.WebGLRenderer({ canvas: gl, antialias: true, stencil: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
if (!APP) renderer.toneMapping = THREE.ACESFilmicToneMapping;
const out = document.createElement('canvas');
[out.width, out.height] = [W, H];
document.body.append(out);
const ctx = out.getContext('2d');
const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 500);

function text(s, x, y, size, color = '#fff', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(2,10,28,0.85)';
  ctx.lineWidth = size * 0.17;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

/** 字幕・仕上げの色・暗転 */
function compose(film, t, shot, lt, bare) {
  const g = { ...film.grade, ...shot.grade };
  ctx.globalAlpha = 1;
  ctx.filter = `brightness(${g.bri ?? 1}) contrast(${g.con ?? 1.1}) saturate(${g.sat ?? 1.25})`;
  ctx.drawImage(gl, 0, 0);
  ctx.filter = 'none';
  if (g.tint) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = g.tint[1];
    ctx.fillStyle = g.tint[0];
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  const vg = ctx.createRadialGradient(W / 2, H * 0.52, H * 0.34, W / 2, H * 0.52, H * 0.72);
  vg.addColorStop(0, 'rgba(1,5,16,0)');
  vg.addColorStop(1, `rgba(1,5,16,${g.vig ?? 0.45})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  if (bare) return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const l of film.lines) {
    const to = l.to ?? l.at + 3;
    const a = Math.min(smooth(l.at, l.at + 0.18, t), 1 - smooth(to - 0.18, to, t));
    if (!l.cap || a <= 0) continue;
    ctx.globalAlpha = a;
    const size = l.size ?? 72;
    const rows = l.cap.split('\n');
    rows.forEach((s, i) => text(s, W / 2, (l.y ?? 370) + i * size * 1.32 - (1 - a) * 12, size, i === l.hot ? '#ffe27a' : '#fff'));
  }
  // 終わりの名札
  const e0 = film.end ?? durOf(film) - 4;
  const ea = smooth(e0, e0 + 0.35, t) * (1 - smooth(durOf(film) - 0.35, durOf(film) - 0.1, t));
  if (ea > 0) {
    ctx.globalAlpha = ea;
    text('水族館をつくるゲーム', W / 2, 372, 58);
    text('アクスタ', W / 2, 492, 124, '#aee4ff', 900);
    if (film.note) text(film.note, W / 2, 612, 40, '#ffffff', 700);
  }
  // 暗転（shot.fade：[入り, 終わり] 秒）と、最初・最後
  const [fi, fo] = shot.fade ?? [0, 0];
  const dark = Math.max(fi ? 1 - smooth(0, fi, lt) : 0, fo ? smooth(shot.d - fo, shot.d, lt) : 0, smooth(durOf(film) - 0.25, durOf(film), t));
  if (dark > 0) {
    ctx.globalAlpha = dark;
    ctx.fillStyle = '#01040c';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalAlpha = 1;
}

/** 1本を通しで動かす。each(k, t, 描いたか) を1コマごとに呼ぶ。want(k) が false のコマは動きだけ進めて描かない */
async function play(film, { want = () => true, each, bare = false, from = 0, to = durOf(film) }) {
  window.reseed(film.seed ?? 7);
  window.vt = 100000;
  const sets = await film.sets();
  const T0 = 100;
  const clock = {}; // 舞台ごとの時刻（映っていない間は止める）
  const p0 = new THREE.Vector3(0, 1, 5);
  for (const [n, s] of Object.entries(sets)) {
    clock[n] = T0;
    cam.position.copy(p0);
    const pre = Math.round((s.pre ?? film.pre ?? 12) * FPS);
    for (let i = 0; i < pre; i++) {
      clock[n] += DT;
      window.vt = clock[n] * 1000;
      s.step(clock[n], DT, cam, renderer, i === pre - 1);
      if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0)); // 裏で用意しているモデルを待つ
    }
  }
  const cues = watchCues(sets);
  let t0 = 0;
  let k = 0;
  for (const shot of film.shots) {
    const s = sets[shot.set ?? Object.keys(sets)[0]];
    const n = shot.set ?? Object.keys(sets)[0];
    const c = shot.make ? shot.make(s) : shot.cam;
    cues.pause();
    if (shot.skip) for (let i = 0; i < shot.skip * FPS; i++) {
      clock[n] += DT;
      window.vt = clock[n] * 1000;
      s.step(clock[n], DT, cam, renderer, false);
    }
    const frames = Math.round((t0 + shot.d) * FPS) - Math.round(t0 * FPS);
    shot.on?.(s, clock[n]);
    // until：条件がそろうまで、描かずに進める（最長 60 秒。跳ぶ瞬間などをカットの頭に合わせる）
    if (shot.until) for (let i = 0; i < 60 * FPS && !shot.until(s); i++) {
      clock[n] += DT;
      window.vt = clock[n] * 1000;
      s.step(clock[n], DT, cam, renderer, false);
    }
    for (let i = 0; i < frames && k < to * FPS; i++, k++) {
      const t = k / FPS;
      const lt = i / FPS;
      const rate = shot.rate ?? 1; // 1 より小さいとスローモーション
      clock[n] += DT * rate;
      window.vt = clock[n] * 1000;
      const draw = t >= from && want(k);
      shot.each?.(s, lt / shot.d, lt, clock[n], DT * rate);
      const v = c(clamp01(lt / shot.d), DT * rate, s, lt);
      cam.position.set(...v.p);
      cam.up.set(Math.sin(v.roll ?? 0), Math.cos(v.roll ?? 0), 0);
      cam.near = v.near ?? shot.near ?? 0.05;
      cam.far = 500;
      cam.fov = v.fov ?? 40;
      cam.updateProjectionMatrix();
      cam.lookAt(...v.t);
      cam.userData.target = v.t;
      cam.updateMatrixWorld();
      cues.tick(s, cam, t);
      s.step(clock[n], DT * rate, cam, renderer, draw);
      if (draw) {
        if (!s.selfDraw) renderer.toneMappingExposure = v.exp ?? shot.exp ?? film.exp ?? 1;
        if (!s.selfDraw) renderer.render(s.scene, cam);
        compose(film, t, shot, lt, bare);
        await each(k, t, s, (b) => compose(film, t, shot, lt, b));
      }
    }
    t0 += shot.d;
  }
  window.vt = null;
  return cues.list;
}

const post = (name, body) => fetch(`${RECV}/${name}`, { method: 'POST', body });
const find = (id) => FILMS.find((f) => f.id === id || f.id.startsWith(id));

/** 確認用：times の秒のコマを縮めて1枚に並べる */
async function probe(id, { times = null, step = 3, cols = 5, w = 360, bare = false, name = null } = {}) {
  const film = find(id);
  const list = times ?? Array.from({ length: Math.floor(durOf(film) / step) }, (_, i) => i * step + step / 2);
  const ks = new Set(list.map((t) => Math.round(t * FPS)));
  const h = Math.round((w * H) / W);
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [w * Math.min(cols, ks.size), h * Math.ceil(ks.size / cols)];
  const c = sheet.getContext('2d');
  let i = 0;
  const t0 = realNow();
  await play(film, { bare, want: (k) => ks.has(k), to: Math.max(...ks) / FPS + DT, each: async (k, t) => {
    const x = (i % cols) * w;
    const y = Math.floor(i / cols) * h;
    c.drawImage(out, x, y, w, h);
    c.fillStyle = '#ff0';
    c.font = '700 20px sans-serif';
    c.fillText(`${t.toFixed(1)}s`, x + 8, y + h - 10);
    i++;
  } });
  const blob = await new Promise((r) => sheet.toBlob(r, 'image/jpeg', 0.88));
  await post(`${name ?? `probe-${film.id}`}.jpg`, blob);
  return { sec: ((realNow() - t0) / 1000).toFixed(1), n: i };
}

/** 1コマを原寸で */
async function still(id, t, name, bare = true) {
  const film = find(id);
  const k0 = Math.round(t * FPS);
  await play(film, { bare, want: (k) => k === k0, to: t + 2 * DT, each: async () => post(`${name}.jpg`, await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.95))) });
}

/** 本撮影：MP4（音なし）を受け取りサーバーへ送る。bare は字幕なし（海外版の元。終わりの暗転も付かない） */
async function record(id, { from = 0, to = durOf(find(id)), name = null, bitrate = 16e6, stills = null, bare = false } = {}) {
  const film = find(id);
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, fastStart: 'in-memory', video: { codec: 'avc', width: W, height: H, frameRate: FPS }, firstTimestampBehavior: 'offset' });
  let err = null;
  const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => (err = e) });
  enc.configure({ codec: 'avc1.64002a', width: W, height: H, framerate: FPS, bitrate, bitrateMode: 'variable', latencyMode: 'quality' });
  const t0 = realNow();
  window.prog = 0;
  const ks = new Set((stills ?? [film.cover ?? 3]).map((s) => Math.round(s * FPS)));
  const cues = await play(film, { from, to, bare, each: async (k, t, s, again) => {
    if (err) throw err;
    const f = new VideoFrame(out, { timestamp: Math.round((k * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    enc.encode(f, { keyFrame: k % 60 === 0 });
    f.close();
    window.prog = k;
    if (ks.has(k)) {
      again(true); // 字幕なし（表紙用）
      await post(`${name ?? film.id}-still.jpg`, await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.95)));
    }
    while (enc.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 4));
    if (k % 15 === 0) await new Promise((r) => setTimeout(r, 0));
  } });
  await enc.flush();
  muxer.finalize();
  await post(`${name ?? film.id}.raw.mp4`, target.buffer);
  await post(`${name ?? film.id}.cues.json`, JSON.stringify(cues));
  return { sec: ((realNow() - t0) / 1000).toFixed(0), mb: (target.buffer.byteLength / 1e6).toFixed(1) };
}

window.PR = { probe, still, record, play, find, renderer, cam, THREE, FILMS };
// 水面の波（ゲームの起動時と同じ。配った物か、なければその場で計算）
if (!APP) {
const key = waveCacheKey();
let waves = (await loadCached(key)) ?? (await loadShipped(key));
if (!waves) {
  waves = await bakeWaves(WAVE_PARAMS, () => {});
  saveCached(key, waves);
}
setWaveData(waves);
}
window.ready = true;
