import { V, heading, limb, pointAt, span } from './woodSkeleton.js';
import { t as tr } from '../../i18n/i18n.js';

/**
 * 参考写真（沈木・切り株の流木）を基に足した5種。形の特徴は tools/driftwood-lab/RESEARCH.md の「写真から足した5種」。
 * 本体では大型流木の新しい5形（def.wood が id）。大きさ（size）は tankData.js の定義と同じ。shape は流木ラボでの呼び名。
 */

const pick = (r, a, b) => a + r() * (b - a);

export const EXTRA_SPECIES = {
  // 尖り株：板のように薄く裂けた尖塔が寄り集まって立ち、手前に太い根が這う。濃い赤茶。深い縦の裂け目と穴
  spire: {
    name: tr('尖り株'), shape: tr('尖塔'), size: { w: 0.62, h: 0.66, d: 0.36 },
    skeleton(r, out) {
      const S = [[-0.02, 0, -0.12, 0.62, 0.085, 'broken'], [0.08, 0.035, 0.03, 0.55, 0.08, 'sharp'], [0.17, -0.025, -0.05, 0.4, 0.07, 'broken'],
        [0.27, 0.02, 0.13, 0.5, 0.085, 'taper'], [0.36, -0.03, 0.22, 0.33, 0.065, 'broken']]; // x, z, 傾き, 高さ, 太さ, 先
      S.forEach(([x, z, lean, h, rr, tip], i) => {
        limb(out, { p: V(x + pick(r, -0.02, 0.02), 0.02, z), dir: V(lean + pick(r, -0.05, 0.05), 1, pick(r, -0.08, 0.08)), len: h * pick(r, 0.9, 1.1), r0: rr, rEnd: 0.38,
          wig: 0.9, wf: 4, kink: 0.5, ell: 0.5, wide: V(1, 0, pick(r, -0.4, 0.4)), tip, capStart: true, seed: 400 + i });
      });
      for (let i = 0; i < 3; i++) { // 左手前へ這う根
        limb(out, { p: V(0, 0.06, 0.02), dir: heading(Math.PI - 0.3 + i * 0.45 + pick(r, -0.1, 0.1), 0.3), len: pick(r, 0.26, 0.36), r0: pick(r, 0.05, 0.06), rEnd: 0.6,
          wig: 1.3, wf: 4, up: -1.5, land: true, tip: i === 1 ? 'broken' : 'taper', seed: 410 + i });
      }
    },
    surface: { ell: [0.1, 0.25], nf: [4, 7], depth: [0.2, 0.32], twist: 2, knots: 2, knotH: 0.3, bump: 0.08, tile: 0.1, groove: 0.8, rough: 0.85,
      tex: { fiber: 1.2, crack: 1.2, pit: 0.9, fine: 0.9, bump: 2.4 }, pal: { dark: 0x1e110b, mid: 0x4a2c20, light: 0x7a5040, end: 0x8a6048 } },
  },

  // 板流木：割れた板が何枚も重なって立つ。上の縁はぎざぎざの折れ口。つやのない茶色。まっすぐな木目
  slab: {
    name: tr('板流木'), shape: tr('板状'), size: { w: 0.5, h: 0.6, d: 0.28 },
    skeleton(r, out) {
      const P = [[0, -0.05, -0.1, 0.56, 0.09], [-0.12, 0, -0.24, 0.36, 0.075], [0.1, 0.03, 0.16, 0.42, 0.09], [-0.02, 0.07, 0, 0.25, 0.1], [0.2, -0.02, 0.32, 0.26, 0.065]]; // x, z, 傾き, 高さ, 幅
      P.forEach(([x, z, lean, h, rr], i) => {
        limb(out, { p: V(x + pick(r, -0.02, 0.02), 0.02, z), dir: V(lean + pick(r, -0.06, 0.06), 1, pick(r, -0.06, 0.06)), len: h * pick(r, 0.88, 1.1), r0: rr, rEnd: 0.8,
          wig: 0.4, wf: 3, ell: 0.66, wide: V(1, 0, pick(r, -0.25, 0.25)), tip: 'broken', capStart: true, seed: 450 + i });
      });
    },
    surface: { ell: [0.1, 0.2], nf: [5, 9], depth: [0.14, 0.24], twist: 1, knots: 0, knotH: 0.2, bump: 0.07, tile: 0.12, groove: 0.6, rough: 0.92,
      tex: { fiber: 1.4, crack: 1.3, pit: 0.5, fine: 1.1, bump: 2.2 }, pal: { dark: 0x3a2416, mid: 0x6e4a30, light: 0x9a7450, end: 0xa88560 } },
  },

  // 穴あき流木：左の端を床に着け、右へせり上がる長い幹。上に細長い窓、右の端はかぎ形に巻く。途中から足が床へ下りる。明るい橙茶。虫食いの穴が多い
  bridge: {
    name: tr('穴あき流木'), shape: tr('橋'), size: { w: 1.1, h: 0.42, d: 0.32 },
    skeleton(r, out) {
      // 幹は真ん中から左右へ2本でつなぐ（両端とも折れ口にするため）。真ん中は少し重ねて継ぎ目を隠す
      const zz = pick(r, -0.04, 0.04), o = { r0: 0.105, wig: 0.5, ell: 0.25, wide: V(0, 1, 0), tip: 'broken', swell: false };
      const left = span(out, V(0.02, 0.215, 0), V(-0.52, 0.06, 0.02), { ...o, lift: V(0, 0.05, zz), rEnd: 0.75, seed: 500 });
      const right = span(out, V(-0.1, 0.19, 0), V(0.44, 0.31, 0.04), { ...o, lift: V(0, 0.03, -zz), rEnd: 0.5, seed: 505 });
      span(out, pointAt(left, 0.3).p, pointAt(right, 0.5).p, { lift: V(0, 0.17, 0.02), r0: 0.045, rEnd: 0.9, wig: 0.6, seed: 501 }); // 幹から離れて戻る筋（細長い窓）
      limb(out, { p: pointAt(right, 0.55).p, dir: V(0.15, -1, 0.2), len: 0.42, r0: 0.07, rEnd: 0.8, wig: 0.8, sink: true, tip: 'taper', seed: 502 }); // 足
      span(out, pointAt(right, 0.8).p, V(0.52, 0.11, 0.08), { lift: V(0.1, 0.03, 0), r0: 0.06, rEnd: 0.6, wig: 0.6, tip: 'taper', seed: 503 }); // 右の端のかぎ
    },
    surface: { ell: [0.1, 0.25], nf: [4, 7], depth: [0.2, 0.34], twist: 3, knots: 2, knotH: 0.35, bump: 0.1, tile: 0.12, groove: 0.8, rough: 0.86,
      tex: { fiber: 1.1, crack: 0.9, pit: 1.6, fine: 0.8, bump: 2.6 }, pal: { dark: 0x5a3018, mid: 0xa0622e, light: 0xd09a5c, end: 0xdcae74 } },
  },

  // 立ち枝流木：床に寝た根から、太さの違う枝が何本も上へ立ち上がる（付け根で曲がって垂直に）。赤茶で、くぼみは暗い
  prong: {
    name: tr('立ち枝流木'), shape: tr('立ち枝'), size: { w: 0.95, h: 0.62, d: 0.3 },
    skeleton(r, out) {
      const base = limb(out, { p: V(-0.42, 0.05, 0), dir: V(1, 0.03, 0.06), len: 0.85, r0: 0.07, rEnd: 0.6, wig: 1.1, wf: 3, tip: 'taper', capStart: true, seed: 600 });
      limb(out, { p: V(-0.4, 0.04, 0.06), dir: V(1, 0, -0.04), len: 0.5, r0: 0.05, rEnd: 0.6, wig: 1.3, wf: 4, tip: 'broken', capStart: true, seed: 601 }); // 並んで這う2本目の根
      for (let i = 0; i < 2; i++) { // 左の端のこぶ（短い根の切れ端）
        limb(out, { p: pointAt(base, 0.03).p, dir: heading(Math.PI + (i ? 0.7 : -0.6), 0.15), len: pick(r, 0.1, 0.15), r0: 0.045, rEnd: 0.8, wig: 1.2, tip: 'broken', seed: 605 + i });
      }
      const P = [[0.05, -0.2, 0.36, 0.06, 'broken', 2.2], [0.3, 0.45, 0.5, 0.032, 'taper', 2.2], [0.5, 0.5, 0.6, 0.05, 'broken', 2.2], [0.97, 0.9, 0.6, 0.048, 'broken', 3.2]]; // 付け根の位置, 最初の向き, 高さ, 太さ, 先, 立ち上がる強さ
      P.forEach(([t, dx, h, rr, tip, up], i) => {
        limb(out, { p: pointAt(base, t).p, dir: V(dx, i === 3 ? 0.25 : 0.7, pick(r, -0.08, 0.08)), len: h * pick(r, 0.9, 1.1), r0: rr, rEnd: 0.6,
          wig: 0.9, wf: 4, up, kink: i === 0 ? 1.2 : 0.6, ell: 0.3, wide: V(1, 0, 0), tip, seed: 610 + i });
      });
    },
    surface: { ell: [0.1, 0.25], nf: [3, 6], depth: [0.12, 0.22], twist: 4, knots: 2, knotH: 0.3, bump: 0.07, tile: 0.09, groove: 0.7, rough: 0.84,
      tex: { fiber: 1.1, crack: 1, pit: 0.7, fine: 0.9, bump: 2.2 }, pal: { dark: 0x2a160e, mid: 0x6a3e2a, light: 0xa5745a, end: 0xb88868 } },
  },

  // 二股流木：根元でつながった太い2本がV字に開く。右が高く、上の方で短い枝が横へ出る。股にとがった小片。風化した灰色、まっすぐな深いひび
  vfork: {
    name: tr('二股流木'), shape: tr('V字'), size: { w: 0.62, h: 0.78, d: 0.3 },
    skeleton(r, out) {
      // 2本とも床から立てて根元を重ねる（細い足の上に載せると、付け根が球根のようにふくらむ）
      const top = V(0, 0.1, 0);
      limb(out, { p: V(-0.03, 0.02, 0), dir: V(-0.45, 1, 0.05), len: pick(r, 0.52, 0.6), r0: 0.085, rEnd: 0.8, wig: 0.5, wf: 3, ell: 0.3, wide: V(1, 0, 0), tip: 'broken', capStart: true, seed: 701 });
      const right = limb(out, { p: V(0.03, 0.02, 0), dir: V(0.4, 1, -0.03), len: pick(r, 0.84, 0.94), r0: 0.09, rEnd: 0.45, wig: 0.6, wf: 3, up: 0.3, ell: 0.3, wide: V(1, 0, 0), tip: 'broken', capStart: true, seed: 702 });
      [[0.62, 0.35, 0.2, 0.035, 2], [0.84, 0.1, 0.16, 0.03, 2.6]].forEach(([t, dy, len, rr, up], i) => { // 右の幹から横へ出て上へ曲がる短い枝
        limb(out, { p: pointAt(right, t).p, dir: V(1, dy, pick(r, -0.15, 0.15)), len, r0: rr, rEnd: 0.7, wig: 0.6, up, tip: 'broken', seed: 705 + i });
      });
      for (let i = 0; i < 3; i++) { // 股に残ったとがった小片
        limb(out, { p: V(top.x + pick(r, -0.04, 0.03), top.y, top.z), dir: V(pick(r, -0.25, 0.15), 1, pick(r, -0.15, 0.15)), len: pick(r, 0.3, 0.46), r0: 0.05, rEnd: 0.4, wig: 0.8, ell: 0.35, wide: V(1, 0, pick(r, -0.5, 0.5)), tip: i === 1 ? 'broken' : 'sharp', seed: 710 + i });
      }
    },
    surface: { ell: [0.1, 0.2], nf: [5, 8], depth: [0.1, 0.18], twist: 1.5, knots: 1, knotH: 0.25, bump: 0.05, tile: 0.1, groove: 0.55, rough: 0.9,
      tex: { fiber: 1.5, crack: 1.5, pit: 0.3, fine: 1, bump: 2 }, pal: { dark: 0x3a342e, mid: 0x7a7166, light: 0xb0a696, end: 0xc2b49c } },
  },
};
