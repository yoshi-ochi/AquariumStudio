import { V, forkFrom, heading, limb } from './woodSkeleton.js';
import { EXTRA_SPECIES } from './woodSpeciesExtra.js';
import { t as tr } from '../../i18n/i18n.js';

/**
 * 水草レイアウトでよく使う流木5種（調べた特徴は tools/driftwood-lab/RESEARCH.md）。
 * 大型流木の5形（def.wood：枝分かれ・アーチ・ねじれ・根張り・倒木）に1種ずつ当てる。skeleton は骨組み、surface は肉付け・色・木目の設定。
 * surface の [a, b] は枝ごとにその範囲から選ぶ。
 */

const pick = (r, a, b) => a + r() * (b - a);

export const WOOD_SPECIES = {
  // ブランチウッド：株から細かい枝がうねりながら何本も出る。株の下は切り口。こげ茶
  branchwood: {
    name: tr('ブランチウッド'), form: 'branch',
    skeleton(r, out) {
      const trunk = limb(out, { p: V(-0.22, 0.02, 0), dir: V(0.6, 0.8, 0.15), len: 0.18, r0: 0.04, rEnd: 0.8, wig: 0.5, tip: 'broken', capStart: true, seed: 11 });
      for (let i = 0; i < 2; i++) { // 株の下の切られた根
        const f = forkFrom(trunk, r, { from: 0, to: 0.15, angle: 0 });
        limb(out, { p: f.p, dir: heading(Math.PI * (0.6 + i * 0.7), -0.2), len: pick(r, 0.07, 0.11), r0: 0.022, rEnd: 0.8, wig: 0.6, up: -1, tip: 'broken', seed: 15 + i });
      }
      for (let i = 0; i < 5; i++) {
        const f = forkFrom(trunk, r, { from: 0.5, to: 1, angle: 0.2 });
        const fa = 0.3 + i * 0.55 + pick(r, -0.15, 0.15); // 横から見て扇形に開く（奥行きは浅く）
        const main = limb(out, { p: f.p, dir: V(Math.cos(fa), Math.sin(fa) * 0.8, pick(r, -0.35, 0.35)), len: pick(r, 0.4, 0.56), r0: pick(r, 0.024, 0.03), rEnd: 0.25, wig: 1.3, wf: 5, up: 0.15, tip: 'taper', seed: 20 + i });
        for (let k = 0; k < 3; k++) {
          const g = forkFrom(main, r, { from: 0.25, to: 0.85, angle: 0.7, upBias: 0.25 });
          const twig = limb(out, { p: g.p, dir: g.dir, len: pick(r, 0.14, 0.28), r0: g.r * 0.7, rEnd: 0.3, wig: 1.4, wf: 8, kink: 1, tip: r() < 0.5 ? 'sharp' : 'taper', seed: 40 + i * 5 + k });
          if (r() < 0.6) {
            const h = forkFrom(twig, r, { from: 0.4, to: 0.8, angle: 0.6 });
            limb(out, { p: h.p, dir: h.dir, len: pick(r, 0.06, 0.12), r0: h.r * 0.75, rEnd: 0.3, wig: 1.2, wf: 10, tip: 'sharp', seed: 70 + i * 5 + k });
          }
        }
      }
    },
    surface: { ell: [0.05, 0.15], nf: [3, 5], depth: [0.06, 0.12], twist: 6, knots: 1, knotH: 0.25, bump: 0.05, tile: 0.07, groove: 0.4, rough: 0.88,
      tex: { fiber: 1, crack: 0.6, pit: 0.3, fine: 1 }, pal: { dark: 0x24180f, mid: 0x4a3222, light: 0x7d5c40, end: 0xa58262 } },
  },

  // ホーンウッド：枝が少なく、まっすぐな所と曲がる所がある角のような形。茶〜赤み。1本の木で弧を描くアーチ
  hornwood: {
    name: tr('ホーンウッド'), form: 'arch',
    skeleton(r, out) {
      // 1本の木：左の根元から立ち上がり、弧を描いて右の先が床に着く（真ん中は少しまっすぐ）
      const at = (t) => (t < 0.12 ? 0.25 : t < 0.42 ? 1.45 : t < 0.58 ? 0.55 : t < 0.88 ? 1.45 : 0.35);
      const big = limb(out, { p: V(-0.46, 0.02, 0), dir: V(0.35, 1, 0.04), len: 1.25, r0: 0.056, rEnd: 0.3, wig: 0.3, wf: 3,
        turn: 2.15, turnAxis: V(0, 0, -1), bendAt: at, tip: 'taper', capStart: true, sink: true, seed: 3 });
      // 枝は少なめ：頂上近くの短い折れ枝と、肩から出る短い角
      const st = forkFrom(big, r, { from: 0.42, to: 0.5, angle: 0.8 });
      limb(out, { p: st.p, dir: V(st.dir.x * 0.3, 1, st.dir.z), len: 0.07, r0: st.r * 0.5, rEnd: 0.8, wig: 0.3, tip: 'broken', seed: 4 });
      const sh = forkFrom(big, r, { from: 0.22, to: 0.3, angle: 0 });
      limb(out, { p: sh.p, dir: V(-0.5, 0.8, 0.3), len: 0.2, r0: sh.r * 0.5, rEnd: 0.2, wig: 0.4, wf: 3, turn: 1.5, turnAxis: V(0, 0, 1), tip: 'sharp', seed: 5 });
    },
    surface: { ell: [0.1, 0.25], nf: [3, 5], depth: [0.1, 0.18], twist: 4, knots: 1, knotH: 0.3, bump: 0.06, tile: 0.1, groove: 0.5, rough: 0.85,
      tex: { fiber: 1.1, crack: 1, pit: 0.4, fine: 1 }, pal: { dark: 0x33190f, mid: 0x6b3a24, light: 0xa8694a, end: 0xc08a64 } },
  },

  // スパイダーウッド：ねじれた細い根が根元の塊から四方に伸び、先がとがる。なめらか。明るい茶〜赤茶
  spiderwood: {
    name: tr('スパイダーウッド'), form: 'twist',
    skeleton(r, out) {
      // 根元の塊は斜めに立ち上げて短く（寝かせると両端が切り口の丸太に、立てると木の幹に見える）
      const core = limb(out, { p: V(-0.08, 0.02, 0), dir: V(1, 0.75, 0.2), len: 0.13, r0: 0.036, rEnd: 0.8, wig: 2, wf: 5, tip: 'broken', capStart: true, seed: 7 });
      const core2 = limb(out, { p: core[3].p, dir: V(-0.3, 1, -0.4), len: 0.12, r0: 0.03, rEnd: 0.7, wig: 2, wf: 5, tip: 'broken', seed: 8 });
      for (let i = 0; i < 9; i++) {
        const f = forkFrom(i % 3 === 0 ? core2 : core, r, { from: 0.1, to: 1, angle: 0 });
        const a = (i / 9) * Math.PI * 2 + pick(r, -0.3, 0.3);
        const hd = heading(a, pick(r, -0.15, 1.1)); // 一部は横〜下へ這って砂に刺さる
        hd.z *= 0.5; // 奥行きは高さ・幅の半分
        const root = limb(out, { p: f.p, dir: hd, len: pick(r, 0.35, 0.6), r0: pick(r, 0.02, 0.028), rEnd: 0.18,
          wig: 3, wf: 4, coil: (r() < 0.5 ? -1 : 1) * pick(r, 0.6, 1.1), up: 0.1, kink: 2.5, sink: true, tip: 'sharp', seed: 100 + i });
        for (let k = 0; k < 1 + (r() < 0.5); k++) {
          const g = forkFrom(root, r, { from: 0.25, to: 0.75, angle: 0.75 });
          limb(out, { p: g.p, dir: g.dir, len: pick(r, 0.1, 0.22), r0: g.r * 0.75, rEnd: 0.2, wig: 2.6, wf: 6, coil: 0.8, kink: 1, tip: 'sharp', seed: 130 + i * 3 + k });
        }
      }
    },
    surface: { ell: [0.05, 0.2], nf: [2, 4], depth: [0.08, 0.16], twist: 10, knots: 1, knotH: 0.25, bump: 0.04, tile: 0.06, groove: 0.45, rough: 0.72,
      tex: { fiber: 0.6, crack: 0.3, pit: 0.1, fine: 0.5, bump: 2 }, pal: { dark: 0x5e3826, mid: 0x9a6a48, light: 0xcfa883, end: 0xe0c09a } },
  },

  // モパニ：太い根が絡んで横に広がる塊。こぶ・渦・くぐれる穴。出っ張りは明るい黄土、くぼみは濃いマホガニーの2色
  mopani: {
    name: tr('モパニ'), form: 'root',
    skeleton(r, out) {
      const hub = limb(out, { p: V(0, 0.02, 0), dir: V(0.15, 1, 0.1), len: 0.17, r0: 0.1, rEnd: 0.75, wig: 1.2, wf: 3, tip: 'broken', capStart: true, seed: 9 });
      for (let i = 0; i < 5; i++) {
        const f = forkFrom(hub, r, { from: 0.15, to: 0.95, angle: 0 });
        const a = (i / 5) * Math.PI * 2 + pick(r, -0.4, 0.4);
        const loop = i === 1; // 1本は大きく巻いて、床との間にくぐれる穴を作る
        limb(out, { p: f.p, dir: heading(a, loop ? 1 : pick(r, 0.4, 0.8)), len: loop ? 0.52 : pick(r, 0.32, 0.45), r0: pick(r, 0.06, 0.075), rEnd: 0.6,
          wig: 1.4, wf: 3, bend: loop ? heading(a, -1.2).multiplyScalar(3.2) : null, up: loop ? 0 : -3.2, kink: loop ? 0 : 1, land: true, tip: r() < 0.7 ? 'taper' : 'broken', seed: 200 + i }); // 盛り上がってから床へ下りる
      }
      for (let i = 0; i < 2; i++) {
        const f = forkFrom(hub, r, { from: 0.6, to: 1, angle: 0.9 });
        limb(out, { p: f.p, dir: f.dir, len: pick(r, 0.08, 0.14), r0: f.r * 0.5, rEnd: 0.7, wig: 1, tip: 'broken', seed: 240 + i });
      }
    },
    surface: { ell: [0.15, 0.35], nf: [3, 6], depth: [0.2, 0.34], twist: 5, knots: 3, knotH: 0.4, bump: 0.08, tile: 0.12, groove: 1, twoTone: true, rough: 0.68,
      tex: { fiber: 0.5, crack: 0.3, pit: 0.2, fine: 0.4, bump: 1.8 }, pal: { dark: 0x220e07, mid: 0x5e3420, light: 0xc39a6a, end: 0xd8b48a } },
  },

  // マレーシア流木：ずんぐりした株を横に寝かせた形。根元が張り、太い折れ枝が少し。黒に近いこげ茶。なめらかで虫食いの穴
  malaysian: {
    name: tr('マレーシア流木'), form: 'log',
    skeleton(r, out) {
      const body = limb(out, { p: V(-0.45, 0.11, 0), dir: V(1, 0.06, 0.08), len: 0.78, r0: 0.12, rEnd: 0.55, wig: 1, wf: 2.5, tip: 'broken', capStart: true, seed: 13 });
      for (let i = 0; i < 4; i++) {
        const f = forkFrom(body, r, { from: 0.02, to: 0.16, angle: 0 });
        const a = Math.PI + (i - 1.5) * 0.75 + pick(r, -0.2, 0.2);
        limb(out, { p: f.p, dir: heading(a, -0.25), len: pick(r, 0.14, 0.24), r0: pick(r, 0.045, 0.06), rEnd: 0.35, wig: 0.8, wf: 4, up: -1.2, tip: r() < 0.5 ? 'broken' : 'taper', seed: 300 + i });
      }
      for (let i = 0; i < 2; i++) {
        const f = forkFrom(body, r, { from: 0.35, to: 0.8, angle: 0 });
        limb(out, { p: f.p, dir: V(pick(r, -0.3, 0.5), 1, pick(r, -0.6, 0.6)), len: pick(r, 0.08, 0.13), r0: f.r * 0.42, rEnd: 0.8, wig: 0.5, tip: 'broken', seed: 320 + i });
      }
    },
    surface: { ell: [0.18, 0.32], nf: [5, 8], depth: [0.06, 0.12], twist: 2, knots: 3, knotH: 0.45, bump: 0.09, tile: 0.12, groove: 0.5, rough: 0.82,
      tex: { fiber: 0.9, crack: 0.7, pit: 1.3, fine: 0.6, bump: 2.6 }, pal: { dark: 0x120c08, mid: 0x2e2118, light: 0x56412f, end: 0x7a5a40 } },
  },
};

Object.assign(WOOD_SPECIES, EXTRA_SPECIES); // 参考写真から足した種類（本体の形には当てていない）

/** 大型流木の形（def.wood）から種類の id。よく使う5種は form、写真から足した5種は id そのもの */
export const speciesForForm = (form) => Object.entries(WOOD_SPECIES).find(([, s]) => s.form === form)?.[0] ?? (WOOD_SPECIES[form] ? form : undefined);
