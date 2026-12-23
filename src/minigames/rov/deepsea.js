import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ユメナマコ・ジュウモンジダコ・ダイダラボッチのモデル（オオイトヒキイワシは tripodfish.js）。
// 前方 = +Z、体長 ≒ 2、いちばん下 = y -0.83。ジオメトリと材質は全個体で共有する。

const ball = (r, sx, sy, sz, x, y, z, w = 14, h = 10) =>
  new THREE.SphereGeometry(r, w, h).scale(sx, sy, sz).translate(x, y, z);
const mat = (color, glow, opt = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.4, metalness: 0, emissive: glow, emissiveIntensity: 0.4, ...opt,
});
const clear = (color, glow, opacity) =>
  mat(color, glow, { transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });

// ---------- ユメナマコ (Enypniastes)：透ける赤紫の体。前の帆と後ろのひだで泳ぐ ----------
/** 膜でつながった指の並び（根元 = 原点、+Y へ扇形に広がる）。n 本・長さ len・開き角 open */
function veilGeometry(n, len, open) {
  const pos = [0, 0, 0], idx = [];
  const steps = n * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps - 0.5) * open;
    const r = len * (0.87 + 0.13 * Math.cos((i / 4) * Math.PI * 2)); // 指先だけ膜から出る
    pos.push(Math.sin(a) * r, Math.cos(a) * r, Math.cos(a * 2) * r * 0.18);
    if (i) idx.push(0, i, i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const YUME = {
  body: ball(1, 0.42, 0.42, 0.85, 0, 0, 0, 20, 14),
  gut: mergeGeometries([
    new THREE.TorusGeometry(0.2, 0.06, 6, 18).rotateY(Math.PI / 2),
    ball(0.1, 1, 1, 3.4, 0, -0.1, 0.35),
  ]),
  veil: veilGeometry(12, 0.75, 2.5),
  tail: veilGeometry(9, 0.4, 2.2),
  mouth: mergeGeometries(Array.from({ length: 10 }, (_, k) => {
    const a = (k / 10) * Math.PI * 2;
    return ball(0.055, 1, 1, 1.6, Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0, 6, 5);
  })),
  mBody: mat(0xd8486c, 0x7a1c3c, { transparent: true, opacity: 0.62, depthWrite: false }),
  mVeil: clear(0xe8688a, 0x8a2444, 0.55),
  mGut: mat(0x7a2c1c, 0x4a1810),
  mMouth: mat(0xf0a0a8, 0x6b3040),
};

export function createYumenamako() {
  const root = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    root.add(o);
    return o;
  };
  add(YUME.gut, YUME.mGut);
  const body = add(YUME.body, YUME.mBody);
  const veil = add(YUME.veil, YUME.mVeil, 0, 0.28, 0.5);
  const tail = add(YUME.tail, YUME.mVeil, 0, 0.05, -0.75);
  add(YUME.mouth, YUME.mMouth, 0, -0.16, 0.8);
  return {
    root,
    update(t, gait = 1) {
      const beat = Math.sin(t * (1.2 + gait * 0.8));
      veil.rotation.x = 0.25 + beat * 0.6;               // 帆を前後にあおぐ
      tail.rotation.x = -1.35 + Math.sin(t * (1.2 + gait * 0.8) - 1.2) * 0.35;
      body.scale.set(1 + beat * 0.04, 1 - beat * 0.04, 1);
    },
  };
}

// ---------- ジュウモンジダコ (Grimpoteuthis)：耳のようなひれと、膜でつながった腕 ----------
/** 腕と膜のスカート（上 = y 0、下へ広がる）。8本の腕の所だけ長い */
function skirtGeometry() {
  const seg = 48, rows = 7;
  const g = new THREE.CylinderGeometry(1, 1, 1, seg, rows, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.5 - p.getY(i);                          // 0 上 → 1 下
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const arm = 0.5 + 0.5 * Math.cos(a * 8);
    const r = 0.3 + 0.5 * Math.sin(k * 1.9) + arm * 0.05 * k;
    p.setXYZ(i, Math.cos(a) * r, -k * (0.6 + arm * 0.22), Math.sin(a) * r);
  }
  g.computeVertexNormals();
  return g;
}

/** 耳のひれ：根元 = 原点、+X へ伸びる平たい楕円 */
const earGeometry = () => ball(0.3, 1, 0.16, 0.62, 0.27, 0, 0, 14, 8);

const DUMBO = {
  head: mergeGeometries([ball(0.46, 0.95, 1.12, 0.95, 0, 0.22, 0, 20, 14), ball(0.34, 1, 0.7, 1, 0, -0.1, 0)]),
  eyes: mergeGeometries([ball(0.085, 1, 1, 1, 0.25, -0.02, 0.27), ball(0.085, 1, 1, 1, -0.25, -0.02, 0.27)]),
  skirt: skirtGeometry(),
  ear: earGeometry(),
  mBody: mat(0xf0a878, 0x6b3a24),
  mSkirt: mat(0xe08a68, 0x6b3020, { side: THREE.DoubleSide }),
  mEye: mat(0x101418, 0x000000, { roughness: 0.15 }),
};

export function createJumonjidako() {
  const root = new THREE.Group();
  const tilt = new THREE.Group();                       // 腕を後ろへ流す傾き
  root.add(tilt);
  tilt.add(new THREE.Mesh(DUMBO.head, DUMBO.mBody), new THREE.Mesh(DUMBO.eyes, DUMBO.mEye));
  const skirt = new THREE.Mesh(DUMBO.skirt, DUMBO.mSkirt);
  skirt.position.y = -0.05;
  tilt.add(skirt);
  const ears = [1, -1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 0.4, 0);
    pivot.rotation.y = side > 0 ? 0 : Math.PI;
    const ear = new THREE.Mesh(DUMBO.ear, DUMBO.mBody);
    pivot.add(ear);
    tilt.add(pivot);
    return ear;
  });
  return {
    root,
    update(t, gait = 1) {
      const w = t * (2 + gait * 1.2);
      for (const ear of ears) ear.rotation.z = 0.15 + Math.sin(w) * 0.65;
      const open = 1 + Math.sin(w * 0.5) * 0.14;
      skirt.scale.set(open, 2 - open, open);
      tilt.rotation.x = 0.15 + Math.min(gait, 3) * 0.12;
    },
  };
}

// ---------- ダイダラボッチ (Alicella gigantea)：超巨大なヨコエビ ----------
/** 背を丸めた、左右に平たい体節の並び */
function amphipodBody() {
  const parts = [];
  const N = 12;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1);                              // 0 頭 → 1 尾
    const z = 0.82 - k * 1.65;
    const y = 0.12 + Math.sin(k * Math.PI * 0.92 + 0.12) * 0.24 - k * k * 0.42;
    const h = i === 0 ? 0.2 : 0.36 * (1 - Math.max(0, k - 0.45) * 1.25);
    parts.push(ball(1, h * 0.6, h, 0.13, 0, y, z, 12, 8));
    if (i > 0 && i < 8) for (const s of [-1, 1]) parts.push(ball(1, 0.03, 0.2, 0.1, s * h * 0.5, y - h * 0.72, z, 8, 6)); // 底節板
  }
  return mergeGeometries(parts);
}

/** 2節の脚（根元 = 原点、下へ伸びる）。前後の開き lean は節の向きで作る */
function legGeometry(lean) {
  const up = new THREE.CylinderGeometry(0.04, 0.032, 0.36, 6).translate(0, -0.18, 0).rotateX(lean);
  const low = new THREE.CylinderGeometry(0.03, 0.008, 0.36, 6).translate(0, -0.18, 0).rotateX(-lean * 0.6)
    .translate(0, -0.36 * Math.cos(lean), -0.36 * Math.sin(lean));
  return mergeGeometries([up, low]);
}

const feeler = (len, x, up) => new THREE.CylinderGeometry(0.006, 0.022, len, 5).translate(0, len / 2, 0)
  .rotateX(up).rotateY(x * 0.5).translate(x * 0.08, 0.22, 0.9);

const AMPHI = {
  body: amphipodBody(),
  feelers: mergeGeometries([-1, 1].flatMap((s) => [feeler(0.75, s, 0.95), feeler(0.5, s, 1.5)])),
  eyes: mergeGeometries([-1, 1].map((s) => ball(0.045, 0.6, 1.4, 1, s * 0.115, 0.2, 0.86, 8, 6))),
  legF: legGeometry(-0.5),
  legB: legGeometry(0.6),
  mBody: mat(0xf2e6d0, 0x5a5040, { roughness: 0.3 }),
  mLeg: mat(0xe8c8a8, 0x5a4030),
  mEye: mat(0xb03a24, 0x4a1008),
};

export function createDaidarabotchi() {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(AMPHI.body, AMPHI.mBody), new THREE.Mesh(AMPHI.eyes, AMPHI.mEye));
  const feelers = new THREE.Mesh(AMPHI.feelers, AMPHI.mLeg);
  root.add(feelers);
  const legs = [];
  for (let i = 0; i < 6; i++) {
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(i < 3 ? AMPHI.legF : AMPHI.legB, AMPHI.mLeg);
      leg.position.set(side * 0.16, -0.2, 0.55 - i * 0.18);
      leg.rotation.z = side * 0.3;
      leg.userData.phase = -i * 1.05 + (side > 0 ? Math.PI : 0);
      legs.push(leg);
      root.add(leg);
    }
  }
  return {
    root,
    update(t, gait = 1) {
      const sw = 0.12 + 0.16 * Math.min(gait, 1.5);
      for (const leg of legs) leg.rotation.x = Math.sin(t * 5 * gait + leg.userData.phase) * sw;
      feelers.rotation.x = Math.sin(t * 1.7) * 0.05;
    },
  };
}
