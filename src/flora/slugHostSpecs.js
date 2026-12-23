import * as THREE from 'three';
import { SLUG_HOSTS } from '../expedition/slugHostData.js';
import { buildHostUnit } from './slugHosts.js';
import { HOST_DEFS } from './slugHostItems.js';
import { t } from '../i18n/i18n.js';

/**
 * 着底生物を、生き物オブジェ（floraBuilder.js の grow：固着点から1つ）として水槽に置くための設定。
 * slugHosts.js の形はウミウシの足の裏が原点なので、付け根が原点になるようにずらす。形は種ごとに1つだけ作り、大きさは写して変える。
 */
const SMOOTH = new Set(['sponge', 'web', 'hydroid', 'stalk']); // 面ごとの陰影にしない（flat でない）
const FLOOR = new Set(['sand', 'grass', 'kelp', 'fan']); // 底・上向きの面では、いつも真上へ向ける
const WIDTH = { sponge: 4.2, fan: 3.6, kelp: 3.2 }; // 直径（ウミウシの体長の倍数）。ほかは 3
/** 足の裏を面から持ち上げる高さ（体長の倍数）。台の岩の肩が少し見え、すそは埋まる高さ */
const LIFT = { sand: 0.12, grass: 0.13, kelp: 0.42, codium: 0.4, grape: 0.32, disks: 0.28, plume: 0.26, laurel: 0.26, tree: 0.36, cup: 0.32, gorgon: 0.44, tunicate: 0.32, soft: 0.5, web: 0.46, sponge: 0.27, finger: 0.27, crust: 0.27 };
const LIFT0 = 0.2;
/** 確認用シートの形は細かいので、面の多いものは水槽では軽くする（1つ約12,000面まで） */
const LITE = {
  tree: (o) => ({ depth: 3, h: (o.h ?? 1) * 1.25, arms: 4 }),
  hydroid: () => ({ n: 24 }),
  grape: () => ({ ball: 0 }),
  disks: () => ({ ball: 0 }),
};

const BASE = new Map();
/** 1種ぶんの形（体長＝1）と、足の裏の位置・傾き */
function base(slug) {
  let b = BASE.get(slug);
  if (b) return b;
  const o = SLUG_HOSTS[slug];
  const { unit, seat } = buildHostUnit({ ...o, ...LITE[o.kind]?.(o) });
  const geo = unit.build();
  const tilt = seat.tilt ?? 0;
  if (tilt) geo.rotateZ(tilt); // うちわ形：葉を斜めに立てる
  const at = { x: 0, y: LIFT[o.kind] ?? LIFT0 };
  if (o.kind === 'fan') {
    // 柄の付け根（いちばん低い所）を原点へ
    const p = geo.attributes.position;
    let low = 0;
    for (let i = 1; i < p.count; i++) if (p.getY(i) < p.getY(low)) low = i;
    at.x = -p.getX(low);
    at.y = 0.12 - p.getY(low) - 0.2;
  }
  geo.translate(at.x, at.y, 0);
  b = { geo, seat: { x: at.x - Math.sin(tilt) * seat.y, y: at.y + Math.cos(tilt) * seat.y, tilt } };
  BASE.set(slug, b);
  return b;
}

/** 大きさを u 倍（m）にした写し。揺れの幅も合わせる */
function scaled(slug, u) {
  const { geo } = base(slug);
  const g = geo.clone().scale(u, u, u);
  const s = g.attributes.aSway;
  if (s) for (let i = 0; i < s.count; i++) s.setX(i, s.getX(i) * u);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  g.userData = { shared: true, sway: geo.userData.sway, unit: u, slug }; // unit・slug は hostSeat が読む
  return g;
}

function spec(def) {
  const { kind } = SLUG_HOSTS[def.slugs[0]];
  const w = WIDTH[kind] ?? 3;
  const d = def.hostUnit * w;
  const size = [d * 0.5, Math.min(1.4, d * 2.5)];
  return {
    kind: 'grow', dim: t('直径'), size, s0: Math.max(0, (d - size[0]) / (size[1] - size[0])),
    up: FLOOR.has(kind) ? 1 : 0, hang: !FLOOR.has(kind), tilt: 0, sv: 0, flat: !SMOOTH.has(kind), pals: def.slugs.length,
    unit: (D, s, r, pal) => ({ build: () => scaled(def.slugs[pal], D / w) }),
  };
}

export const HOST_SPECS = Object.fromEntries(HOST_DEFS.map((d) => [d.id, spec(d)]));

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const Z = new THREE.Vector3(0, 0, 1);
/**
 * 置いた着底生物の、ウミウシが乗る所（水槽ローカル。inv は水槽の逆行列）。
 * o 足の裏の位置、q 向き（+X が頭、+Y が上）、u 台の単位（m）
 */
export function hostSeat(item, inv) {
  let mesh = null;
  item.traverse((c) => c.geometry?.userData.slug && (mesh ??= c));
  if (!mesh) return null;
  mesh.getMatrixAt(0, _m);
  _m.premultiply(mesh.matrixWorld).premultiply(inv);
  const o = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  _m.decompose(o, q, s);
  const { slug, unit } = mesh.geometry.userData;
  const { seat } = base(slug);
  const u = unit * s.x;
  o.add(new THREE.Vector3(seat.x, seat.y, 0).multiplyScalar(u).applyQuaternion(q));
  q.multiply(_q.setFromAxisAngle(Z, seat.tilt));
  return { o, q, u };
}
