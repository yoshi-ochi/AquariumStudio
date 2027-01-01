/**
 * 「生き物の話」のリール（Day 2 以降）で共通に使う舞台：水槽・照明・レイアウト・字幕・コマの送り出し。
 * 回ごとのファイル（reel03.js など）は、生き物の動きとカメラ・字幕だけを書く。
 * 絵づくりの決まりは docs/sns/reel-edit.md（水面・水紋・揺れを時刻で動かす、上から照らす、彩度を少し上げる）。
 */
import * as THREE from 'three';
import { CREATURES } from '/src/expedition/creatureData.js';
import { buildCreature } from '/src/expedition/creatureBuilder.js';
import { getDef } from '/src/tanks/tankData.js';
import { registerCustom } from '/src/tanks/customTanks.js';
import { buildObject } from '/src/tanks/tankBuilder.js';
import { createClipUniforms, updateClipUniforms, applyClip } from '/src/tanks/tankClip.js';
import { updateCaustics } from '/src/tanks/sandLook.js';
import { castSurface, surfaceTargets, conformFlora } from '/src/flora/floraSurface.js';
import { setSwayTime } from '/src/flora/floraMaterial.js';
import { updateWater } from '/src/water/waterSurface.js';
import { getLayout } from './reel01Layouts.js';

export const W = 1080;
export const H = 1920;
export const FPS = 30;
const RECV = 'http://localhost:5297/';
const FONT = '"Yu Gothic", "YuGothic", "Meiryo", sans-serif';
const CAU = ['uCauOn', 'uCauTex', 'uCauOrigin', 'uCauSize', 'uCauTop', 'uCauVanish'];

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** はずむ拡大（0→1、少し行き過ぎて戻る） */
export const back = (k) => 1 + 2.9 * (k - 1) ** 3 + 1.9 * (k - 1) ** 2;

/**
 * @param {object} o
 * @param {string|object} o.tank 水槽の id（'round'）か、建造水槽の寸法 { shape, w, h, d }（cm）
 * @param {string|null} o.layout reel01Layouts.js のレイアウト名。null なら砂だけ
 * @param {string[]} [o.skip] レイアウトから抜く置き物の id（底をはう生き物の通り道を手前に空けるとき）
 * @param {number} o.k 水槽の大きさの倍率（円形水槽＝1）。照明の届く距離とカメラの描く範囲に掛ける
 * @param {number} o.duration 秒
 * @param {Array} o.captions [出る秒, 消える秒, 文]
 * @param {[number, number]} o.tagline 最後の「水族館をつくるゲーム『アクスタ』」を出す秒・消す秒
 * @param {number} [o.captionY] 字幕の高さ（上にカードを置く回は下げる）
 * @param {number} [o.near] カメラが描きはじめる距離（小さな生き物にガラスの外から寄る回は小さくする）
 * @param {boolean} [o.black] 黒い水槽（水・砂・背景を黒くして水紋を消す。クラゲのように透ける生き物の回）
 */
export function createStage({ tank: tankSpec = 'round', layout = 'valley', layoutObjects = null, skip = [], k = 1, duration, captions, tagline, captionY = 300, near = null, black = false, bg = null, spots = [[0, 0]], far = null, onScene = null }) {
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
  const tankDef = typeof tankSpec === 'string' ? getDef(tankSpec) : registerCustom(tankSpec);
  const tank = buildObject(tankDef);
  scene.add(tank);
  const interior = tank.userData.interior;
  const F = interior.floorY;
  // 照明：水槽の真上から。長い水槽は spots（[x, z] の列）で何灯かに分ける
  const LIGHTS = [[hemi, 1.0], [key, 1.8]];
  scene.add(hemi, key);
  for (const [sx, sz] of spots) {
    const topLight = new THREE.SpotLight(0xe6f6ff, 14 * k, 7 * k, 0.5, 0.6, 1);
    topLight.position.set(sx, interior.waterTop + 2.2 * k, sz);
    topLight.target.position.set(sx, 0, sz);
    scene.add(topLight, topLight.target);
    LIGHTS.push([topLight, 14 * k]);
  }
  onScene?.(scene, tank, interior);
  const clip = createClipUniforms(interior);
  clip.uCauOn.value = 1;
  tank.userData.clip = clip;
  updateClipUniforms(tank);
  if (black) darken(tank, clip);

  // 岩を先に置き、サンゴたちは真上から落として conformFlora で面に沿わせる（1本目と同じ置き方）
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
  const HOME = new THREE.Vector3(0, F + 0.3, 0);
  if (layout || layoutObjects) {
    const { objects: all, home } = layoutObjects ?? getLayout(layout);
    const objects = all.filter((r) => !skip.includes(r[1]));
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
      if (id === 'heteractis') HOME.set(home.x, o.position.y, home.z);
    };
    const isRock = (r) => !getDef(r[1]).flora;
    [...objects.filter(isRock), ...objects.filter((r) => !isRock(r))].forEach(build);
  }

  /** 生き物を1匹作って場面に足す（水紋はこの水槽のものを映す） */
  function addCreature(id) {
    const o = buildCreature(CREATURES.find((c) => c.id === id));
    o.rotation.order = 'YZX';
    o.visible = false;
    for (const u of CAU) if (o.userData.uni && clip[u]) o.userData.uni[u] = clip[u];
    scene.add(o);
    return o;
  }

  const cam = new THREE.PerspectiveCamera(22, W / H, near ?? 1 * k, far ?? 12 * k);

  /**
   * 回ごとの動きを受け取り、コマを作る関数を返す。
   * @param {{ view: (t: number) => { pos: THREE.Vector3, target: THREE.Vector3, fov?: number }, light: (t: number) => number, update: (t: number) => void, overlay?: (ctx: CanvasRenderingContext2D, t: number) => void }} show
   *   view の fov は画角（度。省くと 22）。小さな生き物を遠くから大きく映すときに狭くする
   *   overlay は字幕の上に重ねて描くもの（コメントのカードなど）。題だけのコマには描かない
   */
  function run({ view, light, update, overlay = null }) {
    function frame(t, title = null) {
      const v = view(t);
      cam.position.copy(v.pos);
      cam.lookAt(v.target);
      if (cam.fov !== (v.fov ?? 22)) {
        cam.fov = v.fov ?? 22;
        cam.updateProjectionMatrix();
      }
      updateWater(t);
      setSwayTime(t);
      const lit = light(t); // 生まれる間は水槽を暗くして、光を目立たせる
      for (const [l, v0] of LIGHTS) l.intensity = v0 * lit;
      update(t);
      updateCaustics(t, renderer, [tank], cam, { everyFrame: true });
      renderer.render(scene, cam);

      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, bg?.top ?? (black ? '#000' : '#0c2852'));
      g.addColorStop(1, bg?.bottom ?? (black ? '#000' : '#030c22'));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // 水槽の後ろににじむ光。bg.glow（[r, g, b]）で色を変える
      const gc = bg?.glow ?? [80, 170, 255];
      const rg = ctx.createRadialGradient(W / 2, 1080, 60, W / 2, 1080, 820);
      rg.addColorStop(0, `rgba(${gc},${(black ? 0 : bg ? 0.3 : 0.42) * lit})`);
      rg.addColorStop(1, `rgba(${gc},0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
      ctx.filter = 'saturate(1.45) contrast(1.08)';
      ctx.drawImage(gl, 0, 0);
      ctx.filter = 'none';

      // 字幕の後ろを少し暗くして、水槽に重なっても読めるようにする
      const band = ctx.createLinearGradient(0, 0, 0, 260 + captionY);
      band.addColorStop(0, 'rgba(3,12,34,0.8)');
      band.addColorStop(0.6, 'rgba(3,12,34,0.5)');
      band.addColorStop(1, 'rgba(3,12,34,0)');
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, W, 260 + captionY);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      if (title) {
        ctx.font = `700 76px ${FONT}`;
        title.forEach((line, i) => ctx.fillText(line, W / 2, 385 + i * 96));
        return;
      }
      if (!globalThis.REEL_BARE) for (const [a, b, s] of captions) {
        const al = Math.min(smooth(a, a + 0.25, t), 1 - smooth(b - 0.25, b, t));
        if (al <= 0) continue;
        ctx.globalAlpha = al;
        ctx.font = `700 64px ${FONT}`;
        s.split('\n').forEach((line, i) => ctx.fillText(line, W / 2, captionY + i * 84 - (1 - smooth(a, a + 0.25, t)) * 14));
      }
      const ta = smooth(tagline[0], tagline[0] + 0.4, t) * (1 - smooth(tagline[1] - 0.25, tagline[1], t));
      if (ta > 0 && !globalThis.REEL_BARE) {
        ctx.globalAlpha = ta;
        ctx.fillStyle = '#bfe1ff';
        ctx.font = `700 46px ${FONT}`;
        ctx.fillText('水族館をつくるゲーム「アクスタ」', W / 2, captionY + 96);
      }
      if (overlay && !globalThis.REEL_BARE) {
        ctx.globalAlpha = 1;
        overlay(ctx, t);
      }
      const fade = Math.max(1 - smooth(0, 0.35, t), smooth(duration - 0.4, duration, t));
      if (fade > 0) {
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#071833';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.globalAlpha = 1;
    }

    const send = async (name, quality = 0.93) => (await fetch(`${RECV}?name=${name}`, { method: 'POST', body: out.toDataURL('image/jpeg', quality).split(',')[1] })).text();

    /** 秒を指定して1枚だけ送る（確認用。title を渡すと字幕の代わりに題を出す） */
    async function still(t, name, title = null) {
      frame(t, title);
      return send(name, 0.85);
    }

    /** コマ番号 from 以上 to 未満を送る（dir は受け取り側の下の入れ先。例 'd2/'） */
    async function capture(dir = '', from = 0, to = FPS * duration) {
      frame(from / FPS);
      await new Promise((r) => setTimeout(r, 1000));
      for (let i = from; i < to; i++) {
        frame(i / FPS);
        await send(`${dir}f_${String(i).padStart(4, '0')}.jpg`);
      }
      return to;
    }
    return { frame, still, capture, canvas: out };
  }

  return { scene, tank, interior, F, HOME, addCreature, run };
}

/** 水槽を黒くする：砂と水は黒、ガラスは薄く残して円い形がわかるようにする */
function darken(tank, clip) {
  clip.uCauOn.value = 0;
  tank.traverse((m) => {
    if (!m.isMesh) return;
    if (m.name === 'waterSurface') {
      for (const k of ['uShallow', 'uDeep', 'uSkyTop']) m.material.uniforms[k]?.value.set?.(0x05070a);
      m.visible = false;
      return;
    }
    m.material = m.material.clone();
    if (m.name === 'sand') m.material.color.set(0x07080a);
    else if (m.material.transparent) {
      m.material.color.set(0x0a1018);
      m.material.opacity *= 0.5;
    }
  });
}

/** カメラの位置：target のまわりを向き th・仰角 el・距離 dist で見る */
export const orbitCam = (target, th, el, dist) => ({
  target,
  pos: new THREE.Vector3(Math.sin(th) * Math.cos(el), Math.sin(el), Math.cos(th) * Math.cos(el)).multiplyScalar(dist).add(target),
});
