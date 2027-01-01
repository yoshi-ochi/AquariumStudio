import * as THREE from 'three';
import { at, tube, mix, smooth, lump } from './creatureKit.js';
import { aequorea } from './creatureSoftAequorea.js';
import { nettle } from './creatureSoftNettle.js';
import { sanderia } from './creatureSoftSanderia.js';
import { nemopilema } from './creatureSoftNemopilema.js';
import { aurelia } from './creatureSoftAurelia.js';
import { olindias } from './creatureSoftOlindias.js';
import { blueJelly } from './creatureSoftBlueJelly.js';

/**
 * 傘で泳がないクラゲの仲間（c.jelly.kind で選ぶ）。全長1に正規化、+Y が上。
 *   physalia  カツオノエボシ：海面に浮く気胞体（浮き袋）と帆、その下の個虫の房、長い触手
 *   porpita   ギンカクラゲ：金色の円盤の浮きと青い外套、放射状に並ぶ触手
 *   cassiopea サカサクラゲ：傘を下にして、枝分かれした口腕を上へ広げる
 *   aequorea  オワンクラゲ：透きとおったお椀形の傘、放射管、縁の細い触手と緑の発光（作りは creatureSoftAequorea.js）
 *   nettle    アカクラゲ・パシフィックシーネットル（creatureSoftNettle.js）／sanderia アマクサクラゲ／nemopilema エチゼンクラゲ／aurelia ミズクラゲ（creatureSoftAurelia.js）
 *   olindias  ハナガサクラゲ（creatureSoftOlindias.js）／blueJelly ブルージェリー（creatureSoftBlueJelly.js）
 */

/**
 * 参考画像の比率：浮き袋の長さに対して帆を含む高さ 0.37、個虫の房の深さ 0.55、いちばん長い触手は 1.7 倍。
 * 上から見ると T 字：後ろ（-X）の端は丸く太く、左右へ少し張り出す。前の端は細くなって下へ曲がる。
 * 個虫の房は浮き袋の下面の後ろ半分にじかに付く（あいだに柄は無い）
 */
function physalia(c, { grid, solid }) {
  const { body, belly, fin } = c.colors;
  const crestHex = c.mark ?? 0xd88ac8;
  const Y0 = 0.42; // 浮き袋の中心の高さ
  const NV = 16;
  const parts = [];
  const float = grid(11, 26, (u, v) => {
    const a = u * Math.PI * 2;
    const j = Math.round(v * NV);
    const vv = Math.min(1, Math.max(0, v));
    const env = Math.pow(Math.sin(Math.PI * vv), vv > 0.5 ? 0.25 : 0.55); // 後ろの端は丸く切れる
    const bar = 1 + 1.0 * Math.exp(-(((vv - 0.91) / 0.065) ** 2)); // 後ろの端の左右の張り出し（T 字の横棒）
    const rz = 0.095 * env * (0.55 + 0.45 * smooth(0, 0.45, v)) * bar;
    const ry = 0.095 * env * (0.6 + 0.4 * smooth(0, 0.4, v));
    const cy = Y0 - 0.075 * (1 - smooth(0, 0.22, v)); // 前の端は細くなって下へ曲がる
    const sail = Math.pow(Math.max(0, Math.cos(a)), 6);
    const crest = 0.09 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (v - 0.1) / 0.86))), 0.6) * (j % 2 ? 1 : 0.8); // 帆のふちは波打つ
    const hex = sail > 0.5 ? (j % 2 ? mix(crestHex, 0xffffff, 0.35) : crestHex) : Math.cos(a) > 0.3 ? mix(belly, 0xffffff, j % 2 ? 0.75 : 0.45) : Math.cos(a) < -0.3 ? mix(belly, body, 0.55) : mix(belly, 0xffffff, 0.2);
    return [0.3 - v * 0.6, cy + Math.cos(a) * ry + crest * sail, Math.sin(a) * rz * (1 - sail * 0.6), v < 0.06 ? mix(body, 0x4a9a8a, 0.4) : hex];
  });
  float.userData.clear = true;
  float.userData.opacity = 0.55;
  parts.push(float);
  // 個虫の房（栄養体・生殖体）：浮き袋の下面の後ろ半分から、ちぢれた短い触手が下がる。先が黄色いものが混じる
  const NX = -0.1;
  const UNDER = Y0 - 0.075; // 浮き袋の下面
  parts.push(solid(new THREE.SphereGeometry(1, 8, 5).scale(0.17, 0.035, 0.06), mix(fin, body, 0.5), at(NX, UNDER + 0.01, 0)));
  for (let i = 0; i < 44; i++) {
    const dx = (((i * 0.618) % 1) - 0.5) * 0.3;
    const z0 = (((i * 0.377) % 1) - 0.5) * 0.09;
    const len = 0.1 + ((i * 0.71) % 1) * 0.22;
    const tip = i % 3 === 0 ? 0xe8d060 : mix(body, 0xffffff, 0.3);
    const hue = [fin, body, 0x4aa8d8, mix(fin, body, 0.5)][i % 4];
    parts.push(tube(grid, (v) => [NX + dx * (1 + v * 0.6) + Math.sin(v * 11 + i) * 0.04 * v, UNDER - v * len, z0 * (1 + v * 1.2) + Math.cos(v * 10 + i * 2) * 0.04 * v], (v) => 0.017 * (1 - v * 0.6), (v) => (v > 0.8 ? tip : hue), 3, 8));
  }
  // 長い触手：太い1本（数珠のようにちぢれる）と細い3本
  const long = (x0, z0, len, r, twist) => tube(grid, (v) => [x0 + Math.sin(v * twist) * 0.035 * (0.3 + v), UNDER - 0.02 - v * len, z0 + Math.cos(v * twist) * 0.035 * (0.3 + v)], (v) => r * (1 - v * 0.6), (v) => (Math.round(v * 22) % 2 ? mix(body, 0xffffff, 0.3 + v * 0.5) : mix(body, fin, 1 - v)), 4, 36);
  parts.push(long(NX, 0, 1.1, 0.024, 16));
  parts.push(long(NX - 0.06, 0.03, 0.55, 0.009, 11), long(NX + 0.06, -0.03, 0.7, 0.009, 13), long(NX - 0.02, -0.02, 0.4, 0.008, 9));
  return { parts, mode: 3 };
}

/**
 * 参考画像の比率：全体の直径に対して円盤 0.34、青い外套のふちまで 0.43。
 * 円盤は平ら。触手は円盤の下から数層に分かれて出て、外の層ほど水平に近く、内の層ほど深く垂れる。
 * どの層も、下がってから外へ流れる逆アーチ（下にふくらむ弧）を描く
 */
function porpita(c, { grid, solid }) {
  const { body, belly, fin } = c.colors;
  const R = 0.17;
  const TOP = 0.012;
  const parts = [];
  // 円盤（キチン質の浮き）：同心円と放射の筋。中心と外周は白っぽい
  parts.push(grid(39, 10, (u, v) => {
    const a = u * Math.PI * 2;
    const ring = Math.round(v * 6) % 2;
    const ray = Math.round(u * 24) % 2;
    const pale = Math.max(1 - v * 3, smooth(0.8, 1, v) * 0.7);
    const hex = mix(mix(body, 0x6a4a2a, ring ? 0.25 : 0), 0xf4ead8, Math.min(1, pale + (ray ? 0.22 : 0)));
    return [Math.cos(a) * R * v, TOP, Math.sin(a) * R * v, hex];
  }));
  // 青い外套（円盤のふちを囲む）と、下面
  parts.push(grid(39, 3, (u, v) => {
    const a = u * Math.PI * 2;
    const r = R * (0.98 + v * 0.3);
    return [Math.cos(a) * r, TOP - v * 0.012, Math.sin(a) * r, mix(belly, 0x0e3a9a, v * 0.7)];
  }));
  parts.push(grid(19, 3, (u, v) => {
    const a = u * Math.PI * 2;
    const r = R * 1.28 * (1 - v);
    return [Math.cos(a) * r, -0.004 - v * 0.03, Math.sin(a) * r, mix(belly, 0x0e3a9a, 0.7 - v * 0.5)];
  }));
  parts.push(solid(new THREE.ConeGeometry(0.03, 0.07, 6), mix(belly, 0xffffff, 0.4), at(0, -0.06, 0, Math.PI)));
  // 触手の層：[本数, 付け根の半径, 届く半径, 垂れる深さ, 先の反り]
  const TIERS = [[20, R * 1.22, 0.5, 0.035, 0.03], [18, R * 1.0, 0.46, 0.13, 0.02], [14, R * 0.72, 0.36, 0.24, 0.01], [10, R * 0.42, 0.22, 0.33, 0]];
  TIERS.forEach(([n, r0, reach, depth, lift], k) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + (k % 2) * 0.5) / n) * Math.PI * 2;
      const far = reach * (0.9 + ((i * 0.618 + k * 0.3) % 1) * 0.14);
      const t = tube(grid, (v) => {
        const r = r0 + (far - r0) * v;
        const bend = Math.sin(v * 3 + i + k) * 0.01 * v;
        // 逆アーチ：はじめに下がり、先へ向かって水平に（外の層は先がわずかに反る）
        const y = -0.006 - depth * (1 - (1 - v) ** 2.2) + lift * v * v;
        return [Math.cos(a) * r - Math.sin(a) * bend, y, Math.sin(a) * r + Math.cos(a) * bend];
      }, (v) => 0.0075 * (1 - v * 0.45), (v) => (v > 0.3 && Math.round(v * 6) % 2 ? 0xf2f6fa : mix(fin, belly, 0.55 - v * 0.55)), 3, 10);
      t.userData.clear = true;
      t.userData.opacity = 0.78;
      parts.push(t);
    }
  });
  return { parts, mode: 3 };
}

/** 参考画像の比率：傘の直径に対して傘の厚み 0.13、口腕の高さ 0.55。口腕は8本で、先が内へ巻く */
function cassiopea(c, { grid, solid }) {
  const { body, belly, fin } = c.colors;
  const W = 0xf4f4f2; // 口腕の白（彩度が無いので陰影で色が付かない）
  const parts = [];
  // 傘（下が外傘）：ふちが上へ反り返ったお盆の形。底の中心 → 反ったふち → お盆の内側の中心
  const prof = [[0, -0.17], [0.32, -0.17], [0.45, -0.145], [0.5, -0.07], [0.5, -0.035], [0.465, -0.04], [0.42, -0.1], [0.2, -0.095], [0, -0.09]];
  const NP = prof.length - 1;
  parts.push(grid(39, Math.ceil(NP / 0.62), (u, v) => {
    const k = Math.min(NP - 1e-6, v * NP);
    const i = Math.floor(k);
    const f = k - i;
    const r = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * f;
    const y = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * f;
    const a = u * Math.PI * 2;
    const ray = Math.round(u * 24) % 2;
    const rim = r > 0.455;
    const hex = rim ? mix(body, W, ray ? 0.6 : 0.2) : v > 0.7 ? mix(body, W, ray ? 0.35 : 0.22) : ray ? mix(body, W, 0.12) : body;
    return [Math.cos(a) * r, y, Math.sin(a) * r, hex];
  }));
  parts.push(solid(new THREE.SphereGeometry(0.11, 8, 6).scale(1, 0.55, 1), W, at(0, -0.06, 0)));
  // 口腕：外へ広がりながら立ち上がり、先は内へ巻く。脇の枝と、褐虫藻で茶色い房がつく
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const h = 0.46 + (i % 2) * 0.08;
    const lean = Math.sin(i * 2.3) * 0.12;
    const P = (t) => {
      const r = 0.05 + 0.31 * Math.sin(t * 2.1) + (i % 2) * 0.03 * t;
      const aa = a + lean * t;
      return [Math.cos(aa) * r, -0.07 + h * Math.pow(t, 0.9), Math.sin(aa) * r];
    };
    parts.push(tube(grid, P, (t) => 0.06 * (1 - t * 0.72), () => W, 6, 11));
    parts.push(lump(solid, 0.034, W, at(...P(1), i, 0, 0, 1, 1.5, 1))); // 腕の先の白いへら状の付属器
    for (let k = 0; k < 7; k++) {
      const t = 0.3 + k * 0.105;
      const [x, y, z] = P(t);
      const side = k % 2 ? 1 : -1;
      // 房は腕の内側（口のある側）と脇の枝先に
      const inx = -Math.cos(a) * 0.045 - Math.sin(a) * side * 0.03;
      const inz = -Math.sin(a) * 0.045 + Math.cos(a) * side * 0.03;
      const hex = k % 3 === 1 ? W : mix(fin, belly, 0.2 + ((i + k) % 3) * 0.2);
      parts.push(lump(solid, 0.024 + ((k * 0.37 + i * 0.21) % 1) * 0.012, hex, at(x + inx, y + 0.012, z + inz, k, i, 0)));
      if (k % 2 === 0) parts.push(lump(solid, 0.018, mix(fin, belly, 0.5), at(x + inx * 1.8, y + 0.03, z + inz * 1.8, i, k, 0)));
    }
  }
  return { parts, mode: 2, opacity: 0.93 };
}

/**
 * 傘の表面に貼る模様（jellyParts から呼ぶ）。bellAt(u, v) → 傘の面の点
 *   streaks: 頂から縁へ向かう細い筋（縁へ向かって太くなり、途中でとぎれる）
 *   rim: 縁弁ごとの斑
 */
export function bellMarks(J, bellAt, grid) {
  const parts = [];
  const lift = (u, v, k = 1.012) => { const [x, y, z] = bellAt(u, v); return [x * k, y + 0.004, z * k]; };
  if (J.streaks) {
    const { n, hex } = J.streaks;
    for (let i = 0; i < n; i++) {
      const u0 = i / n;
      const gap = 0.45 + ((i * 0.618) % 1) * 0.2; // 筋のとぎれる所
      for (const [v0, v1] of [[0.16 + (i % 2) * 0.07, gap - 0.03], [gap + 0.03, 0.9]]) {
        parts.push(grid(2, 5, (s, t) => {
          const v = v0 + (v1 - v0) * t;
          const w = (0.004 + 0.011 * v) * Math.sin(Math.PI * Math.min(1, Math.max(0.12, t)));
          return [...lift(u0 + (s - 0.5) * w * 2, v), hex];
        }));
      }
    }
  }
  if (J.rim) {
    const { n, hex } = J.rim;
    for (let i = 0; i < n; i++) parts.push(grid(2, 2, (s, t) => [...lift((i + 0.25 + s * 0.5) / n, 0.93 + t * 0.07, 1.015), hex]));
  }
  return parts;
}

const KINDS = { physalia, porpita, cassiopea, aequorea, nettle, sanderia, nemopilema, aurelia, olindias, blueJelly };

/** c.jelly.kind がここの体形なら { parts, mode, opacity } を返す */
export function jellyKindParts(c, helpers) {
  const build = KINDS[c.jelly?.kind];
  return build ? build(c, helpers) : null;
}
