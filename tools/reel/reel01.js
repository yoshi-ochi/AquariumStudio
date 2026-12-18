/**
 * 最初のリール動画「空っぽの水槽に、3匹がやってくる」のコマを作る（開発用）。
 * 縦 1080×1920・20秒・30コマ/秒。コマ（JPEG）を受け取りサーバーへ送り、ffmpeg で MP4 にまとめる。
 * 使い方（npm run dev 中のブラウザのコンソール）:
 *   const { createReel } = await import('/tools/reel/reel01.js');
 *   const reel = createReel({ layout: 'valley' }); // レイアウトは reel01Layouts.js（triangle / valley / island。採用は valley）
 *   await reel.capture(0, 600); // コマ番号の範囲
 */
import * as THREE from 'three';
import { CREATURES } from '/src/expedition/creatureData.js';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { getDef } from '/src/tanks/tankData.js';
import { buildObject } from '/src/tanks/tankBuilder.js';
import { createClipUniforms, updateClipUniforms, applyClip } from '/src/tanks/tankClip.js';
import { updateCaustics } from '/src/tanks/sandLook.js';
import { castSurface, surfaceTargets, conformFlora } from '/src/flora/floraSurface.js';
import { setSwayTime } from '/src/flora/floraMaterial.js';
import { getLayout } from './reel01Layouts.js';
import { updateWater } from '/src/water/waterSurface.js';

const W = 1080;
const H = 1920;
export const FPS = 30;
export const DURATION = 20;
const RECV = 'http://localhost:5297/';
const FONT = '"Yu Gothic", "YuGothic", "Meiryo", sans-serif';

// 魚：sc 見やすくする拡大、r/y/w/a0 水槽内を回る半径・高さ・速さ・初めの角度、s〜e 外から水槽へ入る秒
const FISH = [
  { id: 'kakure', sc: 5.5, r: 0.36, y: 0.56, w: 0.9, a0: 1.0, s: 2.0, e: 4.6 },
  { id: 'nanyouhagi', sc: 4.2, r: 0.38, y: 0.8, w: -0.7, a0: 3.0, s: 2.4, e: 5.8 },
  { id: 'tsunodashi', sc: 3.2, r: 0.33, y: 0.66, w: 0.6, a0: 5.0, s: 2.8, e: 7.0 },
];

// 字幕：[出る秒, 消える秒, 文]
const CAPTIONS = [
  [0.2, 2, '空っぽの水槽から、はじめます'],
  [2.1, 4.5, '沖縄の海から、3匹'],
  [4.6, 5.8, 'カクレクマノミ'],
  [5.8, 7.0, 'ナンヨウハギ'],
  [7.0, 8.2, 'ツノダシ'],
  [8.3, 11, '岩を組んで'],
  [11.1, 13, 'すみかを作って'],
  [13.1, 17, 'サンゴたちを植えて'],
  [17.2, 19.7, 'あなたの水槽を、つくろう。'],
];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const back = (k) => 1 + 2.9 * (k - 1) ** 3 + 1.9 * (k - 1) ** 2; // 少し行き過ぎて戻る

export function createReel({ layout = 'valley' } = {}) {
  const { objects: OBJECTS, home } = getLayout(layout);
  const gl = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d');

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6f86a8, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(1, 6, 3);
  scene.add(key);
  // 水槽の真上の照明：真下へ絞った光で水面・砂・サンゴを明るくし、水槽が輝いて見えるようにする
  const topLight = new THREE.SpotLight(0xe6f6ff, 14, 7, 0.5, 0.6, 1);
  topLight.position.set(0, 3.3, 0);
  topLight.target.position.set(0, 0, 0);
  scene.add(topLight, topLight.target);

  const tank = buildObject(getDef('round'));
  scene.add(tank);
  const F = tank.userData.interior.floorY;
  // アプリと同じ側面クリップ（ガラスの外へはみ出た岩やサンゴを切り取る）と水紋（光の揺らぎ）。ゲームと同じ見た目にする
  const clip = createClipUniforms(tank.userData.interior);
  clip.uCauOn.value = 1;
  tank.userData.clip = clip;
  updateClipUniforms(tank);

  // seed：色（種ごとに3色。seed を3で割った余り）、g：育ち具合 0〜1（大きさと枝ぶり。ゲームの成長と同じ）
  // 岩を先に置き、サンゴたちは真上から落として岩や砂の面に載せ、ゲームと同じ conformFlora で面に沿わせる（浮かせない）
  const placed = [];
  const outside = [];
  const shim = { interiorItems: () => placed };
  const down = new THREE.Vector3(0, -1, 0);
  const put = (def, opt, x, y, z, ry, s) => {
    const o = buildObject(def, opt);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.scale.setScalar(s);
    tank.add(o);
    return o;
  };
  const build = ([t0, id, x, z, { y = 0, ry = 0, s = 1, seed = 1, g } = {}]) => {
    const def = getDef(id);
    const opt = { seed, growth: g == null ? undefined : { s: g } };
    let o = put(def, opt, x, F + y, z, ry, s);
    if (def.flora) {
      const hit = castSurface(tank, surfaceTargets(shim, tank, o), new THREE.Vector3(x, F + 1.5, z), down);
      if (hit) o.position.y = hit.p.y;
      o.updateMatrix();
      conformFlora(shim, tank, o);
      const grown = put(def, { seed, growth: o.userData.growth }, x, o.position.y, z, ry, s);
      tank.remove(o);
      o = grown;
    }
    o.updateMatrixWorld(true);
    placed.push(o);
    // ガラスを突き抜ける物は切り口が見えてしまうので、置く位置の点検用に、はみ出した長さを記録する
    const box = new THREE.Box3().setFromObject(o);
    const R = tank.userData.interior.radius;
    const far = Math.max(...[box.min.x, box.max.x].flatMap((bx) => [box.min.z, box.max.z].map((bz) => Math.hypot(bx, bz))));
    if (far > R) outside.push(`${id} +${(far - R).toFixed(2)}`);
    applyClip(o, clip);
    return { o, t0, s, y: o.position.y };
  };
  const isRock = (r) => !getDef(r[1]).flora;
  const objs = [...OBJECTS.filter(isRock).map(build), ...OBJECTS.filter((r) => !isRock(r)).map(build)];
  for (const { o } of objs) o.visible = false;

  const fish = FISH.map((f) => {
    const o = buildCreature(CREATURES.find((c) => c.id === f.id));
    o.scale.setScalar(f.sc);
    o.rotation.order = 'YZX';
    o.visible = false;
    // 生き物にも水紋を映す（ゲームの tankLife.js と同じ）
    for (const k of ['uCauOn', 'uCauTex', 'uCauOrigin', 'uCauSize', 'uCauTop', 'uCauVanish']) if (o.userData.uni && clip[k]) o.userData.uni[k] = clip[k];
    scene.add(o);
    return { ...f, o };
  });

  const cam = new THREE.PerspectiveCamera(22, W / H, 3, 12);
  const target = new THREE.Vector3(0, 0.8, 0);
  // 少し斜め上からゆっくり回り、最後に大きく回る
  const camAt = (t) => {
    const th = 0.2 + 0.1 * t + smooth(17, 20, t) * 1.5;
    const el = 0.3;
    return new THREE.Vector3(Math.sin(th) * Math.cos(el), Math.sin(el), Math.cos(th) * Math.cos(el)).multiplyScalar(6.55).add(target);
  };

  const inTank = (i, t) => {
    const f = fish[i];
    let { r } = f;
    let cx = 0;
    let cz = 0;
    let y = F + f.y;
    if (i === 0) {
      // カクレクマノミはイソギンチャクが置かれたら近くへ寄る
      const m = smooth(11.4, 12.6, t);
      r += (0.17 - r) * m;
      cx = home.x * m;
      cz = home.z * m;
      y += 0.1 * m;
    }
    const a = f.a0 + f.w * t;
    return new THREE.Vector3(cx + r * Math.cos(a), y + 0.03 * Math.sin(1.3 * t + i * 2), cz + r * Math.sin(a));
  };
  // 画面の右の外 → 水槽の真上 → 水槽の中
  const right = new THREE.Vector3().subVectors(target, camAt(3)).cross(new THREE.Vector3(0, 1, 0)).normalize();
  const posOf = (i, t) => {
    const f = fish[i];
    if (t >= f.e) return inTank(i, t);
    const u = smooth(f.s, f.e, t);
    const A = right.clone().multiplyScalar(1.25).add(new THREE.Vector3(0, 1.22 + 0.08 * i, 0));
    const B = new THREE.Vector3(0.1, 1.5, 0);
    const C = inTank(i, f.e);
    return A.multiplyScalar((1 - u) ** 2).add(B.multiplyScalar(2 * u * (1 - u))).add(C.multiplyScalar(u * u));
  };

  function frame(t, title = null) {
    cam.position.copy(camAt(t));
    cam.lookAt(target);
    // 水面・水草の揺れ・水紋は、コマの時刻 t だけで決める（撮影の速さに左右されず、途切れずに動く）。
    // 水面は6秒で1周なので、20秒で3周ちょうどになるよう 0.9 倍で進め、最後のコマが最初につながるようにする
    updateWater(t * 0.9);
    setSwayTime(t);
    for (const { o, t0, s, y } of objs) {
      const k = (t - t0) / 0.45;
      o.visible = k > 0;
      if (!o.visible) continue;
      const e = Math.min(k, 1);
      o.scale.setScalar(s * Math.max(0.001, back(e)));
      o.position.y = y + (1 - e) * 0.12;
    }
    fish.forEach((f, i) => {
      f.o.visible = t >= f.s;
      if (!f.o.visible) return;
      const p = posOf(i, t);
      const d = posOf(i, t + 0.03).sub(p);
      f.o.position.copy(p);
      f.o.rotation.set(0, Math.atan2(-d.z, d.x), Math.max(-0.9, Math.min(0.9, Math.atan2(d.y, Math.hypot(d.x, d.z)))));
      f.o.userData.uni.uTime.value = t + i;
    });
    updateCaustics(t, renderer, [tank], cam, { everyFrame: true });
    renderer.render(scene, cam);

    // 背景（夜の紺と、水槽の後ろの光）→ 3D → 字幕
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c2852');
    g.addColorStop(1, '#030c22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W / 2, 1080, 60, W / 2, 1080, 820);
    rg.addColorStop(0, 'rgba(80,170,255,0.42)');
    rg.addColorStop(1, 'rgba(80,170,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    // 水越しで色が白っぽく沈むので、動画では彩度とメリハリを少し上げる（サンゴの色を見せる）
    ctx.filter = 'saturate(1.45) contrast(1.08)';
    ctx.drawImage(gl, 0, 0);
    ctx.filter = 'none';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 表紙・Threads 用の1枚：字幕の代わりに題を出す（フィードの 4:5 の切り抜きに収まる高さ）
    if (title) {
      ctx.fillStyle = '#fff';
      ctx.font = `700 76px ${FONT}`;
      title.forEach((line, i) => ctx.fillText(line, W / 2, 385 + i * 96));
      ctx.fillStyle = '#bfe1ff';
      ctx.font = `700 40px ${FONT}`;
      ctx.fillText('水族館をつくるゲーム「アクスタ」', W / 2, 372 + title.length * 96);
      return;
    }
    for (const [a, b, s] of CAPTIONS) {
      const al = Math.min(smooth(a, a + 0.25, t), 1 - smooth(b - 0.25, b, t));
      if (al <= 0) continue;
      ctx.globalAlpha = al;
      ctx.fillStyle = '#fff';
      ctx.font = `700 68px ${FONT}`;
      ctx.fillText(s, W / 2, 300 - (1 - smooth(a, a + 0.25, t)) * 14);
    }
    const ta = smooth(17.6, 18.0, t) * (1 - smooth(19.45, 19.7, t));
    if (ta > 0) {
      ctx.globalAlpha = ta;
      ctx.fillStyle = '#bfe1ff';
      ctx.font = `700 46px ${FONT}`;
      ctx.fillText('水族館をつくるゲーム「アクスタ」', W / 2, 396);
    }
    // 最初と最後を同じ色へ溶かして、繰り返しのつなぎ目を目立たなくする
    const fade = Math.max(1 - smooth(0, 0.35, t), smooth(19.6, 20, t));
    if (fade > 0) {
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#071833';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = 1;
  }

  const send = async (name, quality = 0.93) => (await fetch(`${RECV}?name=${name}`, { method: 'POST', body: out.toDataURL('image/jpeg', quality).split(',')[1] })).text();

  /** 秒を指定して1枚だけ送る（確認用。title を渡すと表紙：still(18.3, 'cover', ['空っぽの水槽に、', '3匹がやってくる'])） */
  async function still(t, name, title = null) {
    frame(t, title);
    return send(name, 0.85);
  }

  /** コマ番号 from 以上 to 未満を送る */
  async function capture(from = 0, to = FPS * DURATION) {
    // 水面の模様などの読み込みが済むまで、1枚描いて少し待つ（最初のコマだけ水面が平らになるのを防ぐ）
    frame(from / FPS);
    await new Promise((r) => setTimeout(r, 1000));
    for (let i = from; i < to; i++) {
      frame(i / FPS);
      await send(`f_${String(i).padStart(4, '0')}.jpg`);
    }
    return to;
  }

  return { frame, still, capture, canvas: out, outside };
}
