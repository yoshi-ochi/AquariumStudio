import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from './random.js';
import { fbm, noise3, cells } from './rockNoise.js';

/**
 * 岩の形と頂点カラー。変形した球（インデックス付き）で、外形（大きさ・山の位置）は以前の岩と同じ式で決め、
 * その上に小さな凹凸を足す（置いてあるサンゴ・積んだ岩が浮いたり埋まったりしないよう、足すのは数％まで）。
 *   ・うねり（fbm）・割れ目（尾根形のノイズで細い溝）・穴（細胞ノイズ。溶岩石・ベースロック）
 *   ・角ばった石（青龍石・「角ばった岩」）は数枚の平面で切り落として、平らな面と鋭い稜線を作る。青龍石は層の段も付ける
 *   ・色は、地の色のむら・石灰藻などの被覆（境目はぼかす）・くぼみの陰（周りより低い頂点ほど暗く）・下面の陰
 * 細かなざらつき・小さな穴の陰は材質（rockMaterial.js）で描く。
 */

/**
 * 配色と質感。base = 地の色、patch = 斑・被覆の色、cover = 被覆の多さ（上面ほど多い）、
 * rough = 穴の深さ、facet = 平面で切った角ばった石、vein = 白い筋、look = 材質の細かな質感（rockMaterial.js）
 */
const PALETTES = {
  // 赤〜ピンクの石灰藻で一部が覆われた岩
  coralline: { base: [0.66, 0.58, 0.5], patch: [[0.86, 0.36, 0.46], [0.93, 0.55, 0.62], [0.62, 0.3, 0.52]], cover: 0.28, pits: 0.5, look: { scale: 7, bump: 0.0045, pit: 0.45, mottle: 0.4, speck: 0.12 } },
  dark: { base: [0.2, 0.19, 0.19], patch: [[0.12, 0.12, 0.13], [0.3, 0.27, 0.25]], cover: 0.35, pits: 0.4, look: { scale: 7, bump: 0.004, pit: 0.4, mottle: 0.45, speck: 0.25 } },
  brown: { base: [0.46, 0.33, 0.22], patch: [[0.36, 0.25, 0.16], [0.58, 0.45, 0.32]], cover: 0.35, pits: 0.4, look: { scale: 7, bump: 0.004, pit: 0.4, mottle: 0.4, speck: 0.15 } },
  gray: { base: [0.56, 0.56, 0.55], patch: [[0.44, 0.44, 0.45], [0.68, 0.68, 0.66]], cover: 0.35, pits: 0.35, look: { scale: 7, bump: 0.004, pit: 0.35, mottle: 0.35, speck: 0.18 } },
  // 溶岩石：多孔質で赤黒い。大小の穴でごつごつする（日本の水族館・水草水槽の石組み）
  lava: { base: [0.26, 0.17, 0.15], patch: [[0.14, 0.1, 0.1], [0.42, 0.22, 0.17]], cover: 0.45, rough: 0.13, pits: 1.4, look: { scale: 9, bump: 0.006, pit: 0.85, mottle: 0.5, speck: -0.35, roughness: 1 } },
  // 青龍石：角ばった灰色の石灰岩に白い筋（水草レイアウト・河川展示の石組み）
  seiryu: { base: [0.34, 0.355, 0.37], patch: [[0.25, 0.26, 0.28], [0.4, 0.41, 0.42]], cover: 0.35, facet: true, vein: [0.7, 0.71, 0.7], strata: true, pits: 0.15, look: { scale: 5, bump: 0.004, pit: 0.15, mottle: 0.35, speck: 0.15, roughness: 0.85, vein: [0.9, 0.9, 0.88] } },
  // ベースロック：生物の付いていない乾燥した白い岩（近年のサンゴ水槽の土台）。穴が多い
  base: { base: [0.86, 0.83, 0.76], patch: [[0.76, 0.72, 0.64], [0.93, 0.91, 0.86]], cover: 0.3, rough: 0.07, pits: 1, look: { scale: 8, bump: 0.005, pit: 0.7, mottle: 0.25, speck: 0.1 } },
};

export const rockPalette = (id) => PALETTES[id] ?? PALETTES.coralline;

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * 分割の細かさ。丸い岩は以前と同じ三角形の数（10cm 980・30cm〜 4500）。
 * 角ばった石は以前の粗い多面体（180〜320）をやめ、平面で切った面と稜線・筋を通せる細かさ（720・2000）にする（丸い岩より少ない）
 */
function detailOf(w, facet) {
  if (facet) return w <= 0.1 ? 5 : 9;
  return w <= 0.1 ? 6 : 14;
}
/** 粗い形（遠くの岩。rockLod.js）の分割：三角形は 10cm 180・30cm〜 500（角ばった石 320） */
function coarseDetailOf(w, facet) {
  if (w <= 0.1) return 2;
  return facet ? 3 : 4;
}

/**
 * 変形する前の球（頂点をまとめたインデックス付き）。分割ごとに1回だけ作り、岩ごとに写して使う。
 * 球を作って頂点をまとめる処理は岩1個の形づくりの半分を占めるうえ、どの岩でも同じ結果になる（読み込みを速くする）。
 */
const SPHERES = new Map();
function unitSphere(detail) {
  let base = SPHERES.get(detail);
  if (!base) {
    base = new THREE.IcosahedronGeometry(0.5, detail);
    base.deleteAttribute('normal');
    base.deleteAttribute('uv');
    base = mergeVertices(base);
    SPHERES.set(detail, base);
  }
  return base.clone();
}

/**
 * 岩の形（頂点カラー付き）。shape は ROCK_SHAPES の番号。
 * coarse：分割を粗くした同じ形（遠くの岩。rockLod.js）。lift：底を合わせる持ち上げ量（細かい形の geo.userData.lift を渡すと、粗い形も同じ高さに置ける）
 */
export function rockGeometry(def, { seed = 1, shape = 0, coarse = false, lift } = {}) {
  const rand = mulberry32(seed);
  const pal = rockPalette(def.palette);
  const { w, h, d } = def.size;
  const facet = !!pal.facet || shape === 5;
  let geo = unitSphere((coarse ? coarseDetailOf : detailOf)(w, facet));

  // 以前の岩と同じ順で乱数を引く（外形が変わらない）
  const ph = Array.from({ length: 10 }, () => rand() * Math.PI * 2);
  const lumps = Array.from({ length: 5 }, () => new THREE.Vector3(rand() - 0.5, rand() - 0.3, rand() - 0.5).normalize());
  // 追加の形のための乱数（以前の分を引いた後で引く）
  const ns = Math.floor(rand() * 1e6);
  const cuts = facet ? Array.from({ length: 11 }, () => ({ n: new THREE.Vector3(rand() - 0.5, (rand() - 0.5) * 1.4, rand() - 0.5).normalize(), d: 0.74 + rand() * 0.24 })) : [];
  const strataAxis = new THREE.Vector3((rand() - 0.5) * 0.5, 1, (rand() - 0.5) * 0.5).normalize();
  const detailAmp = Math.min(1, 0.55 + w); // 小さな岩ほど細かな凹凸を控えめに（10cm の岩の分割でも崩れない）
  // 割れ目・穴の細かさ：実際の大きさがそろうよう、大きな岩ほど細かく（1m の岩で穴がクレーターにならない）
  const fq = Math.max(1, w / 0.3) ** 0.6;

  const pos = geo.attributes.position;
  const count = pos.count;
  const nrm = new Float32Array(count * 3); // 球の上の向き（色を決めるのに使う）
  const dent = new Float32Array(count); // 足したくぼみの深さ（陰に使う）
  const n = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    n.fromBufferAttribute(pos, i).normalize();
    nrm[i * 3] = n.x;
    nrm[i * 3 + 1] = n.y;
    nrm[i * 3 + 2] = n.z;
    // --- 外形（以前と同じ） ---
    let f =
      1 +
      0.16 * Math.sin(n.x * 3.1 + ph[0]) * Math.cos(n.z * 2.7 + ph[1]) +
      0.09 * Math.sin(n.y * 7 + ph[2] + n.x * 5) +
      0.05 * Math.sin(n.z * 13 + ph[3] + n.y * 11);
    for (const l of lumps) f += ((shape === 5 ? 0.36 : 0.22) * Math.max(0, n.dot(l) - 0.7)) / 0.3;
    if (shape === 3) {
      for (const sx of [-1, 1]) f += (0.75 * Math.max(0, n.x * sx * 0.7 + n.y * 0.7 - 0.45)) / 0.55;
      f -= (0.35 * Math.max(0, n.y - 0.72)) / 0.28;
    }
    if (pal.rough) f -= pal.rough * Math.max(0, Math.sin(n.x * 23 + ph[9]) * Math.sin(n.y * 19 + ph[0]) * Math.sin(n.z * 29 + ph[1]) - 0.2);

    // --- 細部（新しく足す。数％） ---
    let dn = 0;
    // うねり：中くらいの凹凸
    f += detailAmp * 0.045 * fbm(n.x * 4 + 7, n.y * 4, n.z * 4, ns, 3);
    // 割れ目：尾根形のノイズの谷を細い溝にする
    const cf = 5.5 * fq;
    const crack = 1 - Math.abs(noise3(n.x * cf, n.y * cf + 3, n.z * cf, ns + 5) + 0.35 * noise3(n.x * cf * 2, n.y * cf * 2, n.z * cf * 2, ns + 6));
    const cr = detailAmp * 0.05 * smooth(0.86, 0.98, crack);
    f -= cr;
    dn += cr;
    // 穴：細胞ノイズの点の近くをくぼませる（多孔質の石ほど大きく深い）
    if (pal.pits) {
      const pf = 7 * fq;
      const c = cells(n.x * pf + 11, n.y * pf, n.z * pf, ns + 9);
      const pit = (detailAmp * 0.03 * pal.pits * (1 - smooth(0.05, 0.42, c))) / fq;
      f -= pit;
      dn += pit;
    }
    // 層の段（青龍石）：傾いた層ごとにわずかに段差を付ける
    if (pal.strata) {
      const s = n.dot(strataAxis) * 9 + 0.6 * noise3(n.x * 3, n.y * 3, n.z * 3, ns + 13);
      const step = s - Math.floor(s);
      const st = 0.022 * smooth(0.7, 0.95, step);
      // 風化の溝：層に直交して流れる細い溝（雨水・水流で削れた筋）
      const gr = 0.06 * smooth(0.8, 0.97, 1 - Math.abs(noise3(n.x * 7, n.y * 1.6, n.z * 7, ns + 14)));
      f -= st + gr;
      dn += st * 0.6 + gr;
    }
    // 平面で切る：角ばった石の平らな面と稜線
    for (const c of cuts) {
      const k = n.dot(c.n);
      if (k > 0.05) {
        const lim = (c.d * (1 + 0.012 * noise3(n.x * 9, n.y * 9, n.z * 9, ns + 17))) / k;
        if (f > lim) f = lim;
      }
    }

    // --- 外形の伸び縮み（以前と同じ） ---
    const flatten = n.y < 0 ? 0.55 : 1;
    let ny = n.y;
    let kx = 1;
    let ky = 1;
    if (shape === 1) {
      if (ny > 0.25) ny = 0.25 + (ny - 0.25) * 0.2;
      kx = 1.15;
      ky = 0.75;
    } else if (shape === 2) {
      kx = 0.68;
      ky = 1.55;
    } else if (shape === 3) {
      kx = 1.2;
    } else if (shape === 4) {
      kx = 0.5 + 0.85 * ((n.y + 1) / 2) ** 2.2;
      ky = 1.15;
    }
    pos.setXYZ(i, n.x * 0.5 * f * w * kx, ny * 0.5 * f * h * flatten * ky, n.z * 0.5 * f * d * kx);
    dent[i] = dn;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(rockColors(geo, pal, nrm, dent, ns), 3));
  geo.computeBoundingBox();
  const up = lift ?? -geo.boundingBox.min.y;
  geo.translate(0, up, 0);
  geo.userData.lift = up;
  // 角ばった石は、切った面どうしの境（35°以上の折れ目）だけ鋭く、面の中はなめらかに陰影を付ける
  if (facet) geo = toCreasedNormals(geo, (35 * Math.PI) / 180);
  else geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** くぼみの度合い：周りの頂点の平均より中心側にあるほど大きい（0..1） */
function cavities(geo) {
  const pos = geo.attributes.position;
  const idx = geo.index.array;
  const count = pos.count;
  const sum = new Float32Array(count * 3);
  const num = new Uint16Array(count);
  for (let t = 0; t < idx.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = idx[t + k];
      for (const b of [idx[t + ((k + 1) % 3)], idx[t + ((k + 2) % 3)]]) {
        sum[a * 3] += pos.getX(b);
        sum[a * 3 + 1] += pos.getY(b);
        sum[a * 3 + 2] += pos.getZ(b);
        num[a]++;
      }
    }
  }
  const out = new Float32Array(count);
  let max = 1e-6;
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, y, z) || 1;
    // 周りの平均への向きと、外向き（中心から）の向きの内積：正ならくぼみの底
    const dx = sum[i * 3] / num[i] - x, dy = sum[i * 3 + 1] / num[i] - y, dz = sum[i * 3 + 2] / num[i] - z;
    const c = (dx * x + dy * y + dz * z) / r;
    out[i] = c;
    if (Math.abs(c) > max) max = Math.abs(c);
  }
  for (let i = 0; i < count; i++) out[i] = Math.max(0, out[i] / max);
  return out;
}

function rockColors(geo, pal, nrm, dent, ns) {
  const count = geo.attributes.position.count;
  const cav = cavities(geo);
  const out = new Float32Array(count * 3);
  const c = [0, 0, 0];
  const mix = (a, b, t) => {
    for (let k = 0; k < 3; k++) c[k] = a[k] + (b[k] - a[k]) * t;
  };
  for (let i = 0; i < count; i++) {
    const x = nrm[i * 3], y = nrm[i * 3 + 1], z = nrm[i * 3 + 2];
    // 地の色のむら（明るさと色み）
    const m = fbm(x * 2.5 + 3, y * 2.5, z * 2.5, ns + 21, 3);
    const tint = fbm(x * 1.7, y * 1.7 + 5, z * 1.7, ns + 22, 2);
    for (let k = 0; k < 3; k++) c[k] = pal.base[k] * (1 + 0.22 * m) * (1 + 0.08 * tint * (k === 0 ? 1 : k === 2 ? -1 : 0));
    // 被覆（石灰藻・しみ）：上面と出っ張りに多い。境目はぼかす
    const cov = 0.5 + 0.5 * fbm(x * 3.2 + 9, y * 3.2, z * 3.2, ns + 23, 3) * 1.6 + y * 0.25 - cav[i] * 0.3;
    const t = smooth(1 - pal.cover - 0.06, 1 - pal.cover + 0.06, cov);
    if (t > 0) {
      const which = fbm(x * 6, y * 6, z * 6, ns + 24, 2);
      const p = pal.patch[which > 0.3 && pal.patch[2] ? 2 : which > -0.1 ? 1 : 0] ?? pal.patch[0];
      const b = [c[0], c[1], c[2]];
      mix(b, p, t * (0.75 + 0.25 * (0.5 + 0.5 * which)));
    }
    // 白い筋（青龍石）：細い帯が石の中を斜めに走る
    if (pal.vein) {
      const v = Math.abs(Math.sin((x * 0.8 + y * 0.5 + z * 0.3) * 9 + 2.2 * noise3(x * 2, y * 2, z * 2, ns + 25) + ns));
      const vt = smooth(0.8, 0.93, v) * smooth(-0.2, 0.3, noise3(x * 3, y * 3, z * 3, ns + 26));
      if (vt > 0) mix([c[0], c[1], c[2]], pal.vein, vt * 0.5);
    }
    // 陰：くぼみの底・足した溝と穴・下面
    const shade = (1 - 0.45 * Math.min(1, cav[i] * 1.4)) * (1 - Math.min(0.5, dent[i] * 9)) * (y < -0.2 ? 0.78 + 0.22 * (1 + y) : 1);
    for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.max(0, Math.min(1, c[k] * shade));
  }
  return out;
}
