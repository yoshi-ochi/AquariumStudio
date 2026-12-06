/**
 * 2本目のリール「新しい仲間：カクレクマノミ」（台本は docs/sns/reel-02.md）のコマを作る。
 * 光が集まってカクレクマノミが生まれ、イソギンチャクに住む話を見せる。水槽は1本目の完成形（凹型）。
 *
 * 使い方（開発サーバーのブラウザのコンソール。受け取り側は 1本目と同じ）：
 *   const { createReel } = await import('/tools/reel/reel02.js');
 *   const reel = createReel();
 *   await reel.still(2.4, 'birth');      // 確認用の1枚
 *   await reel.capture();                // 全コマ（30コマ/秒 × 18秒）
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
import { updateWater } from '/src/water/waterSurface.js';
import { getLayout } from './reel01Layouts.js';
import { createBirth } from './reelBirth.js';

const W = 1080;
const H = 1920;
export const FPS = 30;
export const DURATION = 18;
const RECV = 'http://localhost:5297/';
const FONT = '"Yu Gothic", "YuGothic", "Meiryo", sans-serif';
const TH = 1.9; // 1本目の最後と同じ向き（レイアウトはこの向きで組んである）

// カクレクマノミ3匹：sc 大きさ（大→小）、born 生まれる秒、r/yo/w/a0 イソギンチャクのまわりを回る半径・高さ・速さ・初めの角度
const FISH = [
  { sc: 5.5, born: 0.5, r: 0.13, yo: 0.2, w: 1.0, a0: 0.4, n: 320, spread: 0.95 },
  { sc: 4.3, born: 9.3, r: 0.2, yo: 0.3, w: -0.8, a0: 2.6, n: 110, spread: 0.45 },
  { sc: 3.3, born: 9.9, r: 0.25, yo: 0.14, w: 0.7, a0: 4.6, n: 90, spread: 0.4 },
];
const BIRTH = 2.3; // 光が集まり始めてから姿が出来上がるまでの秒

// 字幕：[出る秒, 消える秒, 文, 小さい文字か]
const CAPTIONS = [
  [0.3, 2.6, '新しい仲間'],
  [2.8, 4.8, 'カクレクマノミ'],
  [5.0, 8.4, '毒のある触手が、すみか'],
  [8.6, 11.0, '体をおおう粘液で、刺されない'],
  [11.2, 13.2, 'いちばん大きいのが、メス'],
  [13.3, 15.6, 'メスがいなくなると、\nオスがメスに変わる'],
  [15.9, 17.7, 'あなたの水槽にも、クマノミを。'],
];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const back = (k) => 1 + 2.9 * (k - 1) ** 3 + 1.9 * (k - 1) ** 2;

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
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6f86a8, 1.0);
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(1, 6, 3);
  const topLight = new THREE.SpotLight(0xe6f6ff, 14, 7, 0.5, 0.6, 1);
  topLight.position.set(0, 3.3, 0);
  scene.add(hemi, key, topLight, topLight.target);
  const LIGHTS = [[hemi, 1.0], [key, 1.8], [topLight, 14]];

  const tank = buildObject(getDef('round'));
  scene.add(tank);
  const F = tank.userData.interior.floorY;
  const clip = createClipUniforms(tank.userData.interior);
  clip.uCauOn.value = 1;
  tank.userData.clip = clip;
  updateClipUniforms(tank);

  // 1本目と同じ置き方：岩を先に置き、サンゴたちは真上から落として conformFlora で面に沿わせる
  const placed = [];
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
  let homeY = F + 0.3;
  const build = ([, id, x, z, { y = 0, ry = 0, s = 1, seed = 1, g } = {}]) => {
    const def = getDef(id);
    let o = put(def, { seed, growth: g == null ? undefined : { s: g } }, x, F + y, z, ry, s);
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
    applyClip(o, clip);
    if (id === 'heteractis') homeY = o.position.y;
  };
  const isRock = (r) => !getDef(r[1]).flora;
  [...OBJECTS.filter(isRock), ...OBJECTS.filter((r) => !isRock(r))].forEach(build);
  const HOME = new THREE.Vector3(home.x, homeY, home.z);

  const def = CREATURES.find((c) => c.id === 'kakure');
  const fish = FISH.map((f) => {
    const o = buildCreature(def);
    o.rotation.order = 'YZX';
    o.visible = false;
    for (const k of ['uCauOn', 'uCauTex', 'uCauOrigin', 'uCauSize', 'uCauTop', 'uCauVanish']) if (o.userData.uni && clip[k]) o.userData.uni[k] = clip[k];
    scene.add(o);
    return { ...f, o };
  });

  // 生まれる場所：1匹目は水槽の上のほうの真ん中、2・3匹目はイソギンチャクの少し上
  const bornAt = (i) => (i === 0 ? new THREE.Vector3(0.02, F + 0.74, 0) : HOME.clone().add(new THREE.Vector3(i === 1 ? 0.2 : -0.14, 0.26 + 0.05 * i, 0.12)));
  const births = fish.map((f, i) => createBirth({ n: f.n, spread: f.spread, seed: 7 + i * 13, at: bornAt(i) }));
  for (const b of births) scene.add(b.group);

  const cam = new THREE.PerspectiveCamera(22, W / H, 1, 12);
  const WIDE = new THREE.Vector3(0, 0.8, 0);
  // 全体 → 生まれる所へ寄る → イソギンチャクへ寄る → 最後に全体へ戻る
  const view = (t) => {
    const b = smooth(0, 0.01, t) * (1 - smooth(3.0, 5.2, t)); // 誕生への寄り
    const z = smooth(4.4, 6.6, t) * (1 - smooth(15.4, 17.4, t)); // イソギンチャクへの寄り
    const target = WIDE.clone().lerp(bornAt(0), b * 0.75).lerp(HOME.clone().add(new THREE.Vector3(0, 0.2, 0)), z);
    const dist = 6.55 - 1.75 * b - 2.75 * z;
    const th = TH - 0.16 + 0.018 * t;
    const el = 0.3 - 0.06 * z;
    return { target, pos: new THREE.Vector3(Math.sin(th) * Math.cos(el), Math.sin(el), Math.cos(th) * Math.cos(el)).multiplyScalar(dist).add(target) };
  };

  const orbit = (i, t) => {
    const f = fish[i];
    const a = f.a0 + f.w * t;
    return new THREE.Vector3(HOME.x + f.r * Math.cos(a), HOME.y + f.yo + 0.035 * Math.sin(1.7 * t + i * 2), HOME.z + f.r * Math.sin(a));
  };
  // 生まれた場所でしばらく漂い、弧を描いてイソギンチャクへ降りる
  const posOf = (i, t) => {
    const f = fish[i];
    const done = f.born + BIRTH;
    const A = bornAt(i).add(new THREE.Vector3(0.05 * Math.sin(1.4 * t), 0.02 * Math.sin(2.1 * t), 0));
    const u = smooth(done + 0.3, done + (i === 0 ? 2.6 : 1.5), t);
    if (u <= 0) return A;
    return A.lerp(orbit(i, t), u);
  };

  function frame(t, title = null) {
    const v = view(t);
    cam.position.copy(v.pos);
    cam.lookAt(v.target);
    updateWater(t);
    setSwayTime(t);
    // 生まれる間は水槽を暗くして光を目立たせ、姿が出来たら明るくする
    const lit = 0.28 + 0.72 * smooth(fish[0].born + BIRTH - 0.5, fish[0].born + BIRTH + 0.9, t);
    for (const [l, v0] of LIGHTS) l.intensity = v0 * lit;
    fish.forEach((f, i) => {
      const u = (t - f.born) / BIRTH; // 0 光が集まり始める → 1 姿が出来上がる
      births[i].update(u, t);
      const k = smooth(0.78, 1.05, u);
      f.o.visible = k > 0;
      if (!f.o.visible) return;
      const p = posOf(i, t);
      const d = posOf(i, t + 0.03).sub(p);
      f.o.position.copy(p);
      f.o.scale.setScalar(f.sc * Math.max(0.001, back(k)));
      // 生まれた場所で漂う間は、体の横をカメラへ向ける。泳ぎ出したら進む向きへ
      const go = smooth(f.born + BIRTH + 0.3, f.born + BIRTH + 0.9, t);
      const head = Math.atan2(-d.z, d.x);
      const turn = Math.atan2(Math.sin(head - TH), Math.cos(head - TH));
      f.o.rotation.set(0, TH + turn * go, go * Math.max(-0.7, Math.min(0.7, Math.atan2(d.y, Math.hypot(d.x, d.z)))));
      f.o.userData.uni.uTime.value = t + i;
    });
    updateCaustics(t, renderer, [tank], cam, { everyFrame: true });
    renderer.render(scene, cam);

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c2852');
    g.addColorStop(1, '#030c22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W / 2, 1080, 60, W / 2, 1080, 820);
    rg.addColorStop(0, `rgba(80,170,255,${0.42 * lit})`);
    rg.addColorStop(1, 'rgba(80,170,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ctx.filter = 'saturate(1.45) contrast(1.08)';
    ctx.drawImage(gl, 0, 0);
    ctx.filter = 'none';

    // 字幕の後ろを少し暗くして、水槽に重なっても読めるようにする
    const band = ctx.createLinearGradient(0, 0, 0, 560);
    band.addColorStop(0, 'rgba(3,12,34,0.8)');
    band.addColorStop(0.6, 'rgba(3,12,34,0.5)');
    band.addColorStop(1, 'rgba(3,12,34,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, W, 560);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    if (title) {
      ctx.font = `700 76px ${FONT}`;
      title.forEach((line, i) => ctx.fillText(line, W / 2, 385 + i * 96));
      return;
    }
    for (const [a, b, s] of CAPTIONS) {
      const al = Math.min(smooth(a, a + 0.25, t), 1 - smooth(b - 0.25, b, t));
      if (al <= 0) continue;
      ctx.globalAlpha = al;
      ctx.font = `700 64px ${FONT}`;
      const lines = s.split('\n');
      lines.forEach((line, i) => ctx.fillText(line, W / 2, 300 + i * 84 - (1 - smooth(a, a + 0.25, t)) * 14));
    }
    const ta = smooth(16.2, 16.6, t) * (1 - smooth(17.45, 17.7, t));
    if (ta > 0) {
      ctx.globalAlpha = ta;
      ctx.fillStyle = '#bfe1ff';
      ctx.font = `700 46px ${FONT}`;
      ctx.fillText('水族館をつくるゲーム「アクスタ」', W / 2, 396);
    }
    const fade = Math.max(1 - smooth(0, 0.35, t), smooth(DURATION - 0.4, DURATION, t));
    if (fade > 0) {
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#071833';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = 1;
  }

  const send = async (name, quality = 0.93) => (await fetch(`${RECV}?name=${name}`, { method: 'POST', body: out.toDataURL('image/jpeg', quality).split(',')[1] })).text();

  /** 秒を指定して1枚だけ送る（確認用） */
  async function still(t, name, title = null) {
    frame(t, title);
    return send(name, 0.85);
  }

  /** コマ番号 from 以上 to 未満を送る */
  async function capture(from = 0, to = FPS * DURATION) {
    frame(from / FPS);
    await new Promise((r) => setTimeout(r, 1000));
    for (let i = from; i < to; i++) {
      frame(i / FPS);
      await send(`f_${String(i).padStart(4, '0')}.jpg`);
    }
    return to;
  }

  return { frame, still, capture, canvas: out };
}
