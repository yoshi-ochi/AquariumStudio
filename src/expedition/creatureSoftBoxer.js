import * as THREE from 'three';
import { mix, loft, basis } from './creatureKit.js';
import { V, hash, dir, go, limb, spike, shellPlate, stalkEye, finish } from './creatureArthro.js';
import { sideLegs, foldedTail, clipPoly } from './creatureCrabKit.js';
import { orient } from './creaturePaint.js';

/**
 * キンチャクガニ Lybia tessellata（第54弾。参照なし型）。歩脚を広げた幅を約 1 とし、+X が頭、海底が y = 0。
 *
 * | 項目 | 値 | 出典（推＝推定、△＝Gemini の調査だけ） |
 * | 大きさ | 甲幅 約2.5cm まで。標本は甲長 4.6〜8.3mm × 甲幅 5.8〜12mm（比 0.69〜0.79）△ | en.wikipedia・Poupin ら 2018△ |
 * | 甲の形 | 台形。短い眼柄のすぐ後ろに、歯が左右1つずつ | en.wikipedia（Lybia tessellata） |
 * | 甲の模様 | 色の違う多角形の区画を、暗い線の網目が分ける（ステンドグラスのよう） | en.wikipedia |
 * | 歩脚 | 4対。第1対だけ小さい。はさみ脚よりずっと大きい。暗い横帯・白い点・まばらな短い毛。爪は細長い | en.wikipedia |
 * | はさみ脚 | 細い。指も細く、8〜9本のとげ。歩くとき左右へ水平に出す | en.wikipedia |
 * | イソギンチャク | 主にカサネイソギンチャク Triactis producta。足盤 約1cm・高さ 約1.5cm まで、触手 約50本、柱の中ほどに枝分かれした偽触手の輪、淡い褐色 | en.wikipedia（Triactis） |
 * 推定：区画の数（21）と色の配り方、帯の数（1節に1〜2本）、イソギンチャクの大きさ（甲幅の約3割）と触手の数（1つ12本）、脚の節の長さ、眼の色
 */
const LINE = 0x4a2430;
const CELLS = [0xf4e6d2, 0xeeb79c, 0xf2d9a4, 0xe39a86, 0xf7efe4];
const LEG = 0xecc9ae;
const BAND = 0x6a2c34;
const WHITE = 0xf8f2ea;
const UNDER = 0xecdccb;
const ANEMONE = 0xd2b08c;
const Y = 0.15;
const HALF = [[0.142, 0], [0.146, 0.035], [0.134, 0.075], [0.112, 0.112], [0.108, 0.15], [0.078, 0.19], [0.068, 0.212], [0.04, 0.2], [-0.03, 0.172], [-0.095, 0.14], [-0.138, 0.098], [-0.15, 0.05], [-0.15, 0]];
// 網目の区画の中心：[x, z（0 は正中）, 色]
const SEEDS = [[0.098, 0, 4], [0.024, 0, 1], [-0.052, 0, 0], [-0.122, 0, 3], [0.104, 0.066, 2], [0.058, 0.044, 3], [0.074, 0.122, 0], [0.026, 0.092, 4], [0.052, 0.175, 1], [-0.002, 0.15, 2], [-0.02, 0.054, 2], [-0.05, 0.108, 1], [-0.092, 0.05, 4], [-0.108, 0.1, 2]];

/** 甲の上の面：多角形の区画（中は1色）と、区画を分ける暗い線を、面の辺で描く */
function mosaic(shell) {
  const seeds = SEEDS.flatMap(([x, z, k]) => (z ? [[x, z, k], [x, -z, k]] : [[x, 0, k]]));
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const tri = (pts, hex) => { C.set(hex); for (const [x, z] of pts) { pos.push(...shell.on(x, z)); col.push(C.r, C.g, C.b); } };
  for (const [sx, sz, k] of seeds) {
    let poly = shell.outline.map((p) => [...p]);
    for (const [ox, oz] of seeds) if (ox !== sx || oz !== sz) poly = clipPoly(poly, [(sx + ox) / 2, (sz + oz) / 2], [ox - sx, oz - sz]);
    poly = poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.004; });
    const c = poly.reduce((m, p) => [m[0] + p[0] / poly.length, m[1] + p[1] / poly.length], [0, 0]);
    const inner = poly.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]); const t = Math.max(0.5, 1 - 0.0085 / l); return [c[0] + (x - c[0]) * t, c[1] + (z - c[1]) * t]; });
    poly.forEach((p, i) => {
      const j = (i + 1) % poly.length;
      tri([p, poly[j], inner[i]], LINE);
      tri([poly[j], inner[j], inner[i]], LINE);
      tri([c, inner[i], inner[j]], mix(CELLS[k], WHITE, 0.16 * hash(i, sx * 40)));
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** イソギンチャク：根元 at から up の向きへ、柱・偽触手の輪・触手の冠 */
function anemone(solid, at, up, k = 1) {
  const d = V(up).normalize();
  const M = basis(at, up, Math.abs(d.x) > 0.8 ? [0, 0, 1] : [1, 0, 0]);
  const P = (a, r, h) => new THREE.Vector3(Math.cos(a) * r * k, h * k, Math.sin(a) * r * k).applyMatrix4(M).toArray();
  const ring = (r, h) => Array.from({ length: 6 }, (_, i) => P((i / 6) * Math.PI * 2, r, h));
  const parts = [loft([ring(0.022, -0.012), ring(0.027, 0.004), ring(0.021, 0.03), ring(0.024, 0.052), ring(0.034, 0.066), ring(0.014, 0.062)], (j, i) => (j > 3 ? mix(ANEMONE, WHITE, 0.45) : mix(ANEMONE, 0x9a7050, 0.25 * hash(i, j))))];
  for (let q = 0; q < 8; q++) { // 偽触手：こぶのついた短い枝
    const a = ((q + 0.5) / 8) * Math.PI * 2;
    parts.push(limb([P(a, 0.018, 0.028), P(a, 0.044, 0.026 + 0.006 * (q % 2))], [0.0075, 0.0095], () => mix(ANEMONE, 0x8a6a58, 0.5), { n: 3, steps: 2 }));
  }
  for (let q = 0; q < 12; q++) {
    const a = (q / 12) * Math.PI * 2 + 0.12 * hash(q);
    const out = q % 2 ? 0.088 : 0.058;
    const h = q % 2 ? 0.098 : 0.13;
    parts.push(limb([P(a, q % 2 ? 0.03 : 0.018, 0.062), P(a + 0.06, out * 0.68, h * 0.86), P(a + 0.16, out, h + 0.012 * hash(q, 3))], [0.0085, 0.0072, 0.0038], (j) => mix(ANEMONE, WHITE, 0.4 + 0.3 * j), { n: 3, steps: 3 }));
  }
  return parts;
}

export function boxer(solid) {
  const parts = [];
  const topY = (x, z, r) => Y + 0.052 * Math.max(0, 1 - r ** 2.8) ** 0.6;
  const lowY = (r) => Y - 0.012 - 0.066 * Math.sqrt(Math.max(0, 1 - r * r));
  // 甲の下の面とふち（上の面は網目で張る）
  const shell = shellPlate(HALF, -0.005, topY, lowY, (x, z, r, low, i, j) => (low && r > 0.94 ? mix(UNDER, LINE, 0.3) : mix(UNDER, WHITE, 0.3 * hash(i, j))), { top: [0.999, 1], low: [0.94, 0.5] });
  parts.push(shell.g, mosaic(shell));
  parts.push(foldedTail(-0.146, 0.03, Y - 0.004, 0.076, 0.036, UNDER));
  for (const s of [-1, 1]) {
    parts.push(spike(solid, [0.066, Y + 0.002, s * 0.2], [0.5, 0.05, s * 1], 0.013, 0.034, CELLS[1], 4)); // 眼の後ろの歯
    parts.push(...stalkEye(solid, [0.108, Y + 0.004, s * 0.112], [0.142, Y + 0.03, s * 0.136], 0.0175, 0x1a1416, CELLS[1]));
    parts.push(limb([[0.136, Y - 0.004, s * 0.05], [0.172, Y + 0.006, s * 0.066], [0.215, Y + 0.026, s * 0.09]], [0.005, 0.0035, 0.001], (j) => (j % 2 ? BAND : LEG), { n: 3, steps: 5 }));
    parts.push(limb([[0.085, Y - 0.07, s * 0.03], [0.128, Y - 0.052, s * 0.032], [0.134, Y - 0.016, s * 0.026]], [[0.022, 0.011], [0.026, 0.012], [0.016, 0.008]], () => UNDER, { n: 5, steps: 3 }));
  }

  // ---- 歩脚4対：細長く、暗い横帯と白い点。第1対だけ小さい ----
  const walk = sideLegs({
    legs: [[0.055, 0.165, 54, 24, 0.86], [0.0, 0.17, 80, 28, 1.04], [-0.058, 0.15, 106, 27, 1.05], [-0.108, 0.118, 136, 23, 0.98]],
    y: Y - 0.04, seg: [0.036, 0.142, 0.066, 0.108, 0.082], rings: [2, 6, 4, 5, 3], n: 4, reach: 0.33,
    thick: [[[0.015, 0.016], [0.0155, 0.018]], [[0.014, 0.018], [0.0155, 0.021], [0.013, 0.017]], [[0.0125, 0.0155], [0.0135, 0.0165]], [[0.012, 0.0145], [0.0108, 0.0125], [0.0085, 0.01]], [[0.008, 0.009], [0.0055, 0.006], [0.001, 0.001]]],
    hexFn: (m, t, low, i, key, j) => {
      if ((m === 1 && (j === 1 || j === 3)) || (m === 2 && j === 1) || (m === 3 && (j === 0 || j === 3)) || (m === 4 && j === 1)) return low ? mix(BAND, LEG, 0.25) : BAND;
      return m > 0 && hash(key * 3 + j, i) > 0.72 ? WHITE : low ? mix(LEG, WHITE, 0.45) : LEG;
    },
  });
  parts.push(...walk.parts);
  walk.feet.forEach(([fx, , fz, s, q]) => { // まばらな短い毛：前節の上
    for (const [t, l] of [[0.52, 0.026], [0.72, 0.022]]) {
      const hip = [[0.055, 0.165], [0, 0.17], [-0.058, 0.15], [-0.108, 0.118]][q];
      const [x, z] = [hip[0] + (fx - hip[0]) * t, s * hip[1] + (fz - s * hip[1]) * t];
      const g = walk.parts.reduce((best, part) => { // 脚の面のいちばん近い上の点に植える
        const p = part.attributes.position;
        for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - x, p.getZ(i) - z) - p.getY(i) * 0.3; if (d < best.d) best = { d, at: [p.getX(i), p.getY(i), p.getZ(i)], part }; }
        return best;
      }, { d: 9 });
      const hair = spike(solid, go(g.at, [0, 1, 0], -0.003), [0.1, 1, s * 0.5], 0.0028, l, WHITE);
      parts.push(hair);
      walk.tags.push(() => { // 毛は植えた所と同じだけ動く
        const w = Math.min(1, Math.max(0, Math.hypot(g.at[0] - hip[0], g.at[2] - s * hip[1]) - 0.02) / 0.33);
        const n = hair.attributes.position.count;
        hair.setAttribute('aFin', new THREE.Float32BufferAttribute(new Float32Array(n).fill((q + (s > 0 ? 0 : 1)) % 2 ? 7 : 8), 1));
        hair.setAttribute('aFinT', new THREE.Float32BufferAttribute(new Float32Array(n).fill(w), 1));
      });
    }
  });

  // ---- はさみ脚：細く、前の左右へ水平に出し、イソギンチャクをつまむ ----
  for (const s of [-1, 1]) {
    const A = [[0.105, Y - 0.036, s * 0.075]];
    for (const [yaw, pitch, l] of [[30, 0, 0.03], [34, 12, 0.088], [40, 20, 0.042], [46, 16, 0.062]]) A.push(go(A.at(-1), dir(yaw, pitch, s), l));
    [[0.011, 0.012], [0.0105, 0.012], [0.011, 0.012], [0.0105, 0.013]].forEach((r, m) => parts.push(limb([A[m], A[m + 1]], [r, r.map((v) => v * 0.94)], (j) => (m && j === 1 ? BAND : LEG), { n: 4, steps: m ? 4 : 2 })));
    const hand = dir(46, 16, s);
    const up = [0.22, 1, s * 0.3];
    const C = go(A[4], hand, 0.052); // つまむ柱の中心
    const side = new THREE.Vector3().crossVectors(V(hand), V(up)).normalize();
    for (const k of [-1, 1]) { // 指：柱を左右からはさむ
      const e = (r, l) => V(A[4]).addScaledVector(V(hand), l).addScaledVector(side, k * r).toArray();
      parts.push(limb([e(0.004, -0.004), e(0.026, 0.03), e(0.024, 0.062), e(0.008, 0.086)], [0.0062, 0.0055, 0.0045, 0.0015], (j) => (j > 1 ? WHITE : LEG), { n: 4, steps: 5 }));
    }
    parts.push(...anemone(solid, go(C, up, -0.012), up, 1));
  }
  return finish(parts, [() => orient(parts), ...walk.tags]);
}
