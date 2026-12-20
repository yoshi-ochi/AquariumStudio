import * as THREE from 'three';
import { mix } from './creatureKit.js';

const TAU = Math.PI * 2;
const C = new THREE.Color();

/**
 * オワンクラゲ（Aequorea coerulescens）。参考画像なし（参照なし型）。写真をなぞらず、下の表の数値と記載から作る。全長1＝傘の直径、+Y が上。
 *
 * | 項目 | 値 | 出典・確かさ |
 * |---|---|---|
 * | 傘の直径 | ふつう6〜8cm、最大14.5cm（日本では20cmまで） | Naturalis「Zooplankton of the South Atlantic Ocean」A. coerulescens の項／加茂水族館のクラゲ図鑑 |
 * | 傘の形 | 低く、寒天質が厚い。お椀形 | 同上。高さ÷直径の実測値は見つからず、0.36 と置いた（推定） |
 * | 胃（口柄） | 傘の幅の約半分。口柄は短い | Naturalis |
 * | 放射管 | 約100本。生殖巣が放射管のほぼ全長に沿う | Naturalis。モデルは96本 |
 * | 触手 | 放射管の3〜6倍の本数（300〜600本）。細い | Naturalis。モデルは48本に減らした（三角形の数をおさえるため） |
 * | 触手の長さ | 記載が見つからず、傘の直径の0.45〜0.75倍とした（推定） | — |
 * | 色 | 無色で透きとおる。放射管と生殖巣が白く見える | 加茂水族館。白の濃さは推定 |
 * | 発光 | 刺激を受けると傘の縁が緑色に光る | 加茂水族館 |
 */
/** 細い帯：左右の点の組 [[左, 右], …] を順につなぐ（grid は面を間引くので、細い線はこちらで作る） */
function ribbon(pairs, hexFn) {
  const pos = [];
  const col = [];
  for (let k = 0; k < pairs.length - 1; k++) {
    const [a, b] = pairs[k];
    const [c, d] = pairs[k + 1];
    pos.push(...a, ...c, ...b, ...b, ...c, ...d);
    C.set(hexFn(k));
    for (let i = 0; i < 6; i++) col.push(C.r, C.g, C.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** 傘を一周する輪の帯。at(a, s) → 角度 a、内（0）・外（1）の点 */
const hoop = (n, at, hex) => ribbon(Array.from({ length: n + 1 }, (_, i) => [at((i / n) * TAU, 0), at((i / n) * TAU, 1)]), () => hex);

export function aequorea(c, { grid }) {
  const { body, belly, fin } = c.colors;
  const H = 0.36; // 傘の高さ（直径1に対して）
  const R = 0.5;
  const W = 0xf4f8fa;
  const parts = [];
  const polar = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  // 外傘：頂が平たく、縁へ丸く落ちる
  const bell = grid(40, 8, (u, v) => polar(u * TAU, R * Math.sin(v * Math.PI * 0.5) ** 0.85, H * Math.cos(v * Math.PI * 0.5) ** 0.9).concat(mix(body, W, 0.25 + 0.3 * v)));
  // 内傘：寒天質が厚いので、くぼみは浅い（頂で外傘の高さの約半分）
  const sub = (r) => 0.52 * H * Math.max(0, 1 - (r / (R * 0.985)) ** 2) ** 0.6;
  const inner = grid(40, 5, (u, v) => polar(u * TAU, R * 0.985 * v, sub(R * 0.985 * v)).concat(mix(belly, W, 0.3)));
  for (const g of [bell, inner]) {
    g.userData.clear = true;
    g.userData.opacity = 0.2;
    parts.push(g);
  }
  // 胃：内傘の中央の広い円（傘の幅の半分）。ふちの輪と、短く垂れるひだのある口唇
  const SR = 0.25;
  parts.push(hoop(32, (a, s) => polar(a, SR - 0.012 + s * 0.024, sub(SR) - 0.003), mix(fin, W, 0.55)));
  const LIPS = 48;
  parts.push(ribbon(Array.from({ length: LIPS + 1 }, (_, i) => {
    const a = (i / LIPS) * TAU;
    const out = i % 2 ? 1.05 : 0.97; // 細かいひだ
    return [polar(a, SR * 0.86, sub(SR * 0.86) - 0.003), polar(a, SR * 0.74 * out, sub(SR * 0.86) - 0.06 - (i % 4 === 1 ? 0.012 : 0))];
  }), (k) => mix(belly, W, k % 2 ? 0.6 : 0.5)));
  // 放射管：胃のふちから傘の縁へ。生殖巣が沿うので白く見える（中ほどがやや太い）
  const NC = 96;
  for (let i = 0; i < NC; i++) {
    const a = (i / NC) * TAU;
    parts.push(ribbon([0, 0.5, 1].map((t) => {
      const r = SR + (R * 0.975 - SR) * t;
      const w = (t === 0.5 ? 0.0065 : 0.003) / r; // 半幅（角度）
      return [polar(a - w, r, sub(r) - 0.004), polar(a + w, r, sub(r) - 0.004)];
    }), () => mix(fin, W, 0.75)));
  }
  // 環状管（傘の縁をめぐる管）
  parts.push(hoop(48, (a, s) => polar(a, R * (0.965 + s * 0.03), 0.004 - s * 0.004), mix(fin, W, 0.6)));
  // 触手：傘の縁から細く垂れる（本数は減らしてある）
  const NT = 48;
  for (let i = 0; i < NT; i++) {
    const a = ((i + 0.5) / NT) * TAU;
    const len = 0.45 + ((i * 0.618) % 1) * 0.3;
    parts.push(ribbon([0, 0.25, 0.5, 0.75, 1].map((t) => {
      const r = R * 0.98 - t * 0.05 + Math.sin(t * 5 + i) * 0.025 * t;
      const w = (0.006 * (1 - t * 0.7)) / r;
      const sway = (Math.sin(t * 6 + i * 1.7) * 0.03 * t) / r;
      return [polar(a + sway - w, r, -t * len), polar(a + sway + w, r, -t * len)];
    }), (k) => mix(fin, W, 0.5 + 0.1 * k)));
  }
  // 発光：傘の縁の輪（触手の付け根が並ぶ所）。暗い水槽ほど強く光る（加算合成。creatureBuilder.js）
  const ring = hoop(48, (a, s) => polar(a, R * (0.965 + s * 0.035), 0.008 - s * 0.012), 0x25c468);
  const halo = hoop(48, (a, s) => polar(a, R * (0.93 + s * 0.09), 0.022 - s * 0.034), 0x083a20);
  for (const g of [ring, halo]) {
    g.userData.glow = true;
    parts.push(g);
  }
  return { parts, mode: 2, opacity: 0.8 };
}
