/**
 * 「展示水槽」の見せ方で3種を順に紹介する20秒のリール（Day 18 以降）の共通の組み立て。
 * 円形水槽ではなく、実際の水族館のような壁にはまった長方形の窓の水槽（背面は回ごとの背景）を、
 * 来館者の目の高さの「水槽の外」と、生き物のそばの「水槽の中」の2つの視点で映す。
 * 字幕の時刻・光から生まれる入り・表紙の置き方は Day 14〜17（reelTrio.js）と同じ。回ごとのファイルは、水槽の寸法・置き物・背景・3種の動きとカメラだけを書く。
 * 座標は水槽ローカル（メートル）。x＝右、z＝手前（前面ガラスが +z）、y＝砂の面からの高さ。
 */
import * as THREE from 'three';
import { createStage, smooth } from './reelStage.js';
import { createActor } from './reelActor.js';

export const DURATION = 20;
const BORN = [0.5, 6.0, 10.6];
const BIRTH = [2.0, 1.8, 1.8];
const TIMES = [[0.3, 2.4], [2.6, 4.2], [4.4, 6.8], [7.4, 8.9], [9.1, 11.4], [12.0, 13.4], [13.6, 16.0], [16.4, 19.6]];
/** カメラを切り替える秒：最初の全景 → 1種目 → 2種目 → 3種目 → 終わりの全景 */
const CUT = [2.6, 5.8, 10.4, 15.8];

/** 0〜1 の乱数（seed で決まる） */
const rng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

/**
 * 岩とサンゴたちの置き方の道具。どれも [0, id, x, z, opt] の行を返す（reelStage の layoutObjects の形）
 * mound：中心 (x, z) に岩 n 個を積む（下に大きい岩・上に小さい岩）。flora：同じ場所に生き物を載せる
 */
export function rockwork(seed = 5) {
  const r = rng(seed);
  const rows = [];
  const flora = [];
  const mound = (x, z, ids, { n = 3, spread = 0.12, s = 1, lift = 0.08 } = {}) => {
    for (let i = 0; i < n; i++) {
      const id = ids[Math.min(ids.length - 1, i % ids.length)];
      rows.push([0, id, x + (r() - 0.5) * spread * 2, z + (r() - 0.5) * spread * 2, { y: i * lift * s, ry: r() * 6.28, s: s * (1 - 0.12 * i) }]);
    }
  };
  const grow = (id, x, z, { s = 1.3, seed: sd = 3, g } = {}) => flora.push([0, id, x, z, { s, seed: sd, g }]);
  return { mound, grow, rock: (id, x, z, o = {}) => rows.push([0, id, x, z, { ry: r() * 6.28, ...o }]), objects: () => [...rows, ...flora] };
}

/** 壁にはまった窓：窓の形に穴の開いた壁・台・背面の色板・手すり・来館者の影を足す */
function gallery(scene, tank, { w, h, d, ground, floorY, wall = ['#2a5a74', '#060c14'], back = ['#0c3a66', '#041428'], visitors = [], rail = true, floorColor = 0x05080e, tint = 0xffffff, plaque = null }) {
  const hw = w / 2;
  const front = d / 2;
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0 });
  // 床
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.45, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, ground, 2);
  scene.add(floor);
  // 窓の壁（穴あき）
  const sh = new THREE.Shape();
  sh.moveTo(-9, ground);
  sh.lineTo(9, ground);
  sh.lineTo(9, 4);
  sh.lineTo(-9, 4);
  sh.lineTo(-9, ground);
  const hole = new THREE.Path();
  const wx = hw + 0.015;
  hole.moveTo(-wx, floorY);
  hole.lineTo(wx, floorY);
  hole.lineTo(wx, h + 0.05);
  hole.lineTo(-wx, h + 0.05);
  hole.lineTo(-wx, floorY);
  sh.holes.push(hole);
  // 壁：窓のまわりが水槽の光でほんのり明るく、遠ざかるほど暗い
  const wc = document.createElement('canvas');
  wc.width = wc.height = 256;
  const wg = wc.getContext('2d');
  const wr = wg.createRadialGradient(128, 128, 6, 128, 128, 128);
  wr.addColorStop(0, wall[0]);
  wr.addColorStop(1, wall[1]);
  wg.fillStyle = wr;
  wg.fillRect(0, 0, 256, 256);
  wg.fillStyle = 'rgba(0,0,0,0.5)';
  wg.fillRect(0, 0, 256, 256);
  const wtex = new THREE.CanvasTexture(wc);
  wtex.colorSpace = THREE.SRGBColorSpace;
  const WR = 5.5;
  wtex.repeat.set(1 / WR, 1 / WR);
  wtex.offset.set(0.5, 0.5 - ((floorY + h) / 2) / WR);
  const wallMesh = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ map: wtex, toneMapped: false }));
  wallMesh.position.z = front + 0.012;
  scene.add(wallMesh);
  // 窓のふち（細い黒い枠）
  const fr = mat(0x020409);
  for (const [px, py, sx, sy] of [[0, h + 0.07, w + 0.14, 0.05], [0, floorY - 0.03, w + 0.14, 0.05], [-wx - 0.02, (h + floorY) / 2 + 0.03, 0.05, h - floorY + 0.12], [wx + 0.02, (h + floorY) / 2 + 0.03, 0.05, h - floorY + 0.12]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, 0.05), fr);
    b.position.set(px, py, front + 0.04);
    scene.add(b);
  }
  // 台（窓の下の壁は上の壁と同じ面）と、窓の奥の部屋（水槽の後ろを覆う背面の色板）
  const cab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, floorY - ground, d + 0.2), mat(0x04070c));
  cab.position.set(0, (floorY + ground) / 2, 0);
  // 窓の下の解説パネル（光る帯）
  const pq = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.6, 1.1), 0.09), new THREE.MeshBasicMaterial({ color: plaque, toneMapped: false }));
  pq.position.set(0, floorY - 0.2, front + 0.02);
  if (plaque != null) scene.add(pq);
  const cv = document.createElement('canvas');
  cv.width = 4;
  cv.height = 256;
  const g = cv.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 256);
  lg.addColorStop(0, back[0]);
  lg.addColorStop(1, back[1]);
  g.fillStyle = lg;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.1, h + 0.25), new THREE.MeshBasicMaterial({ map: tex, color: tint, toneMapped: false }));
  board.position.set(0, h / 2 + 0.1, -front - 0.05);
  scene.add(board);
  const sideB = new THREE.MeshBasicMaterial({ map: tex, color: tint, toneMapped: false, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) {
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(d, h + 0.25), sideB);
    sb.rotation.y = Math.PI / 2;
    sb.position.set(sx * (hw + 0.04), h / 2 + 0.1, -0.005);
    scene.add(sb);
  }
  // 手すり
  if (rail) {
    const m = new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.3, metalness: 0.8 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, w + 1.2, 12), m);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, floorY - 0.2, front + 0.55);
    scene.add(bar);
    for (const px of [-hw - 0.5, hw + 0.5]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, floorY - 0.2 - ground, 10), m);
      p.position.set(px, (floorY - 0.2 + ground) / 2, front + 0.55);
      scene.add(p);
    }
  }
  // 来館者の影（水槽の光でふちだけ青く見える黒い人影）
  const sil = new THREE.MeshBasicMaterial({ color: 0x03050a });
  for (const { x, z, s = 1, face = 0 } of visitors) {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.62, 6, 12), sil);
    body.position.y = 0.55;
    body.scale.set(1.15, 1, 0.7);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), sil);
    head.position.y = 1.05;
    grp.add(body, head);
    grp.position.set(x, ground + 0.34 * s, z);
    grp.scale.setScalar(s);
    grp.rotation.y = face;
    scene.add(grp);
  }
}

/**
 * @param {object} o
 * @param {{ w: number, h: number, d: number }} o.dims 水槽の寸法（cm）
 * @param {Array} o.objects 置き物（rockwork().objects() の戻り）
 * @param {{ top: string, bottom: string, glow?: number[] }} o.bg 画面の背景
 * @param {string[]} o.back 水槽の奥の色（上・下）。壁・床の色は wall・floorColor
 * @param {string[]} o.lines 7行：題／1種目の名前／ひとこと／2種目の名前／ひとこと／3種目の名前／ひとこと
 * @param {object[]} o.subjects 3種。{ id, sc, at: [x, y, z], vel?, bob?, turn?, pitch?, pose?, n?, spread?, shot }
 *   shot（カメラ）：{ mode: 'out'|'in', frame: 画面の高さに入れる長さ（m）, side: 横へずらす比（-1〜1）, up: 見る高さの足し（m）, gap: ガラスからの距離（out）,
 *                    az: 'in' のとき生き物から見たカメラの向き（0＝正面のガラス側）, dist: 'in' のときの距離（m）, sweep: 向きの回り込み（rad）, hold: 目線を生き物から外す量 }
 * @param {object} [o.wide] 全景のカメラ：{ z: 離れる距離, fov, x0, x1, y }
 */
export function createExhibit({ dims, objects, bg, back, wall, floorColor, tint, lines, subjects, wide = {}, visitors = [], dim = 1, coverMode = false, cover = null, spots = null, rail = true, mood = {} }) {
  const w = dims.w / 100;
  const h = dims.h / 100;
  const d = dims.d / 100;
  const vx = Math.min(w / 2 + 0.2, 0.72);
  visitors = [{ x: -vx, z: 1.3, s: 0.8 }, { x: vx * 0.95, z: 1.7, s: 0.75 }];
  const captions = [...lines, 'ほしい生き物、コメントで募集中'].map((s, i) => [...TIMES[i], s]);
  const geo = {};
  const nSpot = Math.max(1, Math.round(w / 0.95));
  const stage = createStage({
    tank: { shape: 'box', w: dims.w, h: dims.h, d: dims.d },
    layout: null,
    layoutObjects: { objects, home: { x: 0, z: 0 } },
    duration: DURATION,
    captions,
    tagline: [16.8, 19.6],
    captionY: 300,
    near: 0.05,
    far: 40,
    bg,
    spots: spots ?? Array.from({ length: nSpot }, (_, i) => [(i - (nSpot - 1) / 2) * (w / nSpot), 0]),
    onScene: (scene, tank, interior) => {
      const mid = (interior.floorY + interior.waterTop) / 2;
      geo.mid = mid;
      geo.ground = mid - 1.25;
      gallery(scene, tank, { w, h, d, ground: geo.ground, floorY: interior.floorY, back, wall, floorColor, visitors, tint, rail, plaque: mood.plaque });
    },
  });
  const { F, interior } = stage;
  const hw = interior.halfW;
  const hd = interior.halfD;
  const glassZ = d / 2;
  const EYE = geo.mid + 0.05; // 来館者の目の高さ（地面から約 1.3m。水槽の中ほど）
  const WT = interior.waterTop;
  const at = (x, y, z) => new THREE.Vector3(x, F + y, z);

  const actors = subjects.map((s, i) => {
    const [x, y, z] = s.at;
    const [vx, vy, vz] = s.vel ?? [0, 0, 0];
    const bob = s.bob ?? 0.015;
    const t0 = BORN[i] + BIRTH[i] + 0.4;
    const path = (t) => {
      const k = Math.max(0, t - t0);
      return at(x + vx * k, y + vy * k + bob * Math.sin(0.7 * t + 2 * i), z + vz * k + 0.006 * Math.sin(0.4 * t + i));
    };
    const a = createActor(stage, {
      id: s.id, sc: s.sc, born: BORN[i], birth: BIRTH[i], at: at(x, y, z), path, face: s.face ?? 0, turn: s.turn ?? (() => 0), pitch: s.pitch ?? null,
      sway: s.sway ?? 0.008, n: s.n ?? 240, spread: s.spread ?? 0.45, seed: [7, 23, 41][i], join: 2.0, size: s.size ?? 0.035,
    });
    a.pose = s.pose ?? null;
    a.shot = s.shot ?? {};
    return a;
  });

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = (k) => k * k * (3 - 2 * k);
  const clampIn = (p) => V(Math.min(hw - 0.12, Math.max(-hw + 0.12, p.x)), Math.min(WT - 0.1, Math.max(F + 0.06, p.y)), Math.min(glassZ - 0.08, Math.max(-hd + 0.1, p.z)));

  /** 全景：来館者の目の高さで窓の正面から。x0→x1 へ歩くように横へ寄り、z を離す／近づく */
  const wideCam = (p, kind) => {
    const e = sm(p);
    const x0 = wide.x0 ?? -0.35;
    const x1 = wide.x1 ?? 0.35;
    const x = x0 + (x1 - x0) * e;
    const z = (wide.z ?? 3.4) + (wide.dz ?? 0) * (kind === 'end' ? e : 1 - e);
    return { pos: V(x, EYE, z), target: V(x * 0.4, F + (wide.ty ?? 0.3), 0), fov: wide.fov ?? 38 };
  };

  const shotCam = (i, t, p) => {
    const A = actors[i];
    const s = A.shot;
    const sp = A.pos(t);
    const tgt = sp.clone().add(V((s.hold ?? 0) * (s.side ?? 0), s.up ?? 0, 0));
    if (s.mode === 'in' && t >= A.done + 0.5) {
      // 水の中から。向き az を選び、水槽の壁に当たらない距離で、frame（画面の高さに入れる長さ）が映る画角にする
      const sweep = (s.sweep ?? 0) * sm(p);
      const el = s.el ?? 0.1;
      const want = (s.dist ?? 0.5) * (1 + 1.6 * (1 - smooth(A.done - 0.2, A.done + 1.2, t))); // 生まれる間は遠くから（光が近すぎると白く飛ぶ）
      const free = (az) => {
        const dx = Math.sin(az) * Math.cos(el);
        const dz = Math.cos(az) * Math.cos(el);
        const dy = Math.sin(el);
        let m = want;
        if (dx > 1e-3) m = Math.min(m, (hw - 0.1 - sp.x) / dx);
        if (dx < -1e-3) m = Math.min(m, (-hw + 0.1 - sp.x) / dx);
        if (dz > 1e-3) m = Math.min(m, (glassZ - 0.06 - sp.z) / dz);
        if (dz < -1e-3) m = Math.min(m, (-hd + 0.08 - sp.z) / dz);
        if (dy > 1e-3) m = Math.min(m, (WT - 0.08 - sp.y) / dy);
        return Math.max(0.12, m);
      };
      let az = (s.az ?? 0) + sweep;
      if (free(-(s.az ?? 0) - sweep) > free(az) * 1.2) az = -(s.az ?? 0) - sweep;
      const dist = free(az);
      const pos = sp.clone().add(V(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist));
      const fov = THREE.MathUtils.radToDeg(2 * Math.atan((s.frame ?? 0.5) / 2 / dist));
      return { pos, target: tgt, fov: Math.min(75, fov) };
    }
    // out：ガラスの外から（in の生まれる間も、外から広く映す）。横へずらしてななめに見る。画面の高さに frame メートルが入るよう画角を決める
    const gap = s.gap ?? 0.35;
    const pre = s.mode === 'in';
    const cz = glassZ + gap + (s.drift ?? 0) * sm(p);
    const cx = sp.x + (s.side ?? 0) * (cz - sp.z) * 0.6;
    const pos = V(cx, Math.max(F + 0.1, Math.min(EYE + 0.2, sp.y + (s.camUp ?? 0))), cz);
    const dist = pos.distanceTo(tgt);
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan((pre ? 2.2 * (s.frame ?? 0.5) : s.frame ?? 0.5) / 2 / dist));
    return { pos, target: tgt, fov };
  };

  const coverCam = () => {
    const c = cover ?? {};
    return { pos: V(c.x ?? 0, c.y ?? EYE, c.z ?? 3.0), target: V(c.tx ?? 0, F + (c.ty ?? 0.4), 0), fov: c.fov ?? 36 };
  };

  const view = (t) => {
    if (coverMode) return coverCam();
    if (t < CUT[0]) return wideCam(t / CUT[0], 'start');
    if (t < CUT[1]) return shotCam(0, t, (t - CUT[0]) / (CUT[1] - CUT[0]));
    if (t < CUT[2]) return shotCam(1, t, (t - CUT[1]) / (CUT[2] - CUT[1]));
    if (t < CUT[3]) return shotCam(2, t, (t - CUT[2]) / (CUT[3] - CUT[2]));
    return wideCam((t - CUT[3]) / (DURATION - CUT[3]), 'end');
  };
  const dip = (x, y, t) => smooth(x, x + 0.5, t) * (1 - smooth(y - 0.3, y + 0.7, t));
  const [a, b, c] = actors;
  const inside = (t) => (t >= CUT[0] && t < CUT[3] ? actors[t < CUT[1] ? 0 : t < CUT[2] ? 1 : 2].shot.mode === 'in' && t >= actors[t < CUT[1] ? 0 : t < CUT[2] ? 1 : 2].done + 0.5 : false);
  const light = (t) => (inside(t) ? 0.72 : 1) * dim * (0.3 + 0.7 * smooth(a.done - 0.5, a.done + 0.9, t)) * (1 - 0.3 * dip(b.born, b.done, t)) * (1 - 0.3 * dip(c.born, c.done, t));
  const update = (t) => {
    for (const x of actors) {
      x.update(t);
      if (x.pose) x.o.userData.uni.uPose.value.set(...x.pose(t));
    }
  };
  const reel = stage.run({ view, light, update });
  return { ...reel, stage, actors, view };
}
