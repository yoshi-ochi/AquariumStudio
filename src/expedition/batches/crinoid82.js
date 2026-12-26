import { V, Faces, hash3, mix, TAU, D, pipe, feather, grid, bend, settle, done, clamp } from './kit82.js';

/**
 * 第82弾のウミユリ2種とウミシダ4種。参照なし型（写真をなぞらない）。底が y=0。ウミユリは高さ、ウミシダは差しわたしが1。
 *
 * | 種 | 項目 | 値 | 出典・確かさ（◎ 自分でページを開いた／△ 検索結果の要旨／推 推定） |
 * |---|---|---|---|
 * | トリノアシ | 茎 | 40cm まで。巻枝の輪が5段 | ◎ en.wikipedia「Metacrinus rotundus」 |
 * | | 腕 | 枝分かれの多い羽状の冠。長さは茎の約半分まで | ◎ 同 |
 * | | 腕の数（30）・冠の反り方・色 | — | 推 |
 * | ムーランルージュ | 茎 | 約55cm の個体がある。巻枝はほとんど無く、冠のすぐ下だけに残る | △ Ifremer の報告・echinoblog の要旨 |
 * | | 腕の数（20）・風車のような広げ方・茎の太さ | — | 推（通称の意味と種の解説） |
 * | ニッポンウミシダ | 腕 | 約40本 | 種の解説（出典は未確認） |
 * | | 巻枝 | 30本より多く、25mm より短い | △ Kogo 1998（分類の記載の要旨） |
 * | オオウミシダ | 腕・巻枝 | 腕 10本。巻枝は 35〜50mm と太く長い | △ 釜山の標本の記載（2022） |
 * | | 色 | 黒褐色に黄の羽枝 | 種のデータ（推） |
 * | ハナウミシダ | 腕 | 66〜109本、長さ 80〜125mm。35〜40本とする資料もある（モデルは 46） | △ Kogo ほか 2019・Obuchi 2020・en.wikipedia |
 * | | 巻枝・色 | 働く巻枝はほとんど無い。黄〜橙の腕が最も多く、中央の下側に黒や緑 | △ 同 |
 * | リュウキュウウミシダ | 腕 | 40〜80本（120本まで）、80〜150mm（モデルは 50） | △ Kogo ほか 2019・分類の記載 |
 * | | 巻枝 | 22〜40mm と長く、多い | △ 同 |
 * 腕は1本ずつの羽枝を細い三角形で並べた。実物の羽枝はもっと細かく多い。
 */

/**
 * 冠。arms の1本：{ a 向き, el 立ち上がり（度。付け根 → 先）, L 長さ, sway 横への曲がり, roll }。
 * M(p) は冠の向きと位置（傾けるとき）。skin は feather の色と寸法
 */
function crown(f, arms, { r0, y0, seg, M = (p) => p, turnN = (n) => n, ...skin }) {
  arms.forEach(({ a, el, L, sway = 0, ease = 1 }, id) => {
    const P = [];
    const nrm = [];
    let [q, y, w] = [r0 * Math.cos(el[0] * D), y0, a];
    const s = L / seg;
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      const e = (el[0] + (el[1] - el[0]) * t ** ease) * D;
      P.push(M(V(Math.cos(w) * q, Math.max(0.008, y), Math.sin(w) * q)));
      nrm.push(turnN(V(-Math.sin(e) * Math.cos(w), Math.cos(e), -Math.sin(e) * Math.sin(w))));
      q += Math.cos(e) * s;
      y += Math.sin(e) * s;
      w += (sway * s) / Math.max(0.05, Math.abs(q));
    }
    const wide = (fn) => (typeof fn === 'function' ? fn(id) : fn);
    feather(f, P, { nrm: (t) => nrm[Math.min(seg, Math.round(t * seg))], ...skin, core: skin.core(id), pin: skin.pin(id), tip: wide(skin.tip) ?? null });
  });
}
/** 羽枝の長さ：根元で短く、中ほどで長く、先で細まる */
const leaf = (w) => (t) => w * Math.min(1, 0.35 + t * 3) * (1 - t ** 3.2) + w * 0.14;

/** 巻枝：曲がった短い肢。n 本を2段に分けて、足もとで底をつかむ */
function cirri(f, n, { y, r0, reach, thick, hex, high = 0.35 }) {
  for (let i = 0; i < n; i++) {
    const a = i * TAU * 0.381966;
    const k = reach * (0.55 + 0.5 * hash3(i, 1, 3));
    const [x, z] = [Math.cos(a), Math.sin(a)];
    const P = bend([[x * r0, y, z * r0], [x * (r0 + k * 0.55), y * (1 + high * hash3(i, 2, 3)), z * (r0 + k * 0.55)], [x * (r0 + k), y * 0.38, z * (r0 + k)], [x * (r0 + k * 0.86), 0.004, z * (r0 + k * 0.86)]], 4);
    pipe(f, P, [thick, thick * 0.92, thick * 0.8, thick * 0.66, 0], (q) => hex(q), 3, { turn: i });
  }
}
/** 腕の根元：盃形の体と、枝分かれの始まりの短い節 */
function calyx(f, y, r, h, hex, M = (p) => p) {
  grid(f, [[-h, r * 0.62], [-h * 0.3, r * 0.95], [h * 0.35, r], [h * 0.8, r * 0.55]].map(([v, q], j) => Array.from({ length: 10 }, (_, i) => { const a = ((i + (j % 2) * 0.5) / 10) * TAU; return M(V(Math.cos(a) * q, y + v, Math.sin(a) * q)); })), (j, i) => hex(j, i), { capA: hex(0, 0), capB: hex(3, 0) });
}
/** ring：{ n 本数, el, L, sway } を輪ごとに並べる */
const fan = (rings) => rings.flatMap(({ n, el, L, sway = 0, ease, off = 0.5 }, k) => Array.from({ length: n }, (_, i) => {
  const h = (q) => hash3(i, k, q) - 0.5;
  return { a: ((i + off + 0.4 * h(1)) / n) * TAU, el: [el[0] + 10 * h(2), el[1] + 16 * h(3)], L: L * (1 + 0.16 * h(4)), sway: sway + 0.35 * h(5), ease };
}));

export function nipponumishida(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const brown = mix(body, 0x86502c, 0.4);
  const gold = mix(belly, 0xe0b46a, 0.4);
  const dark = mix(fin, 0x36200f, 0.4);
  calyx(f, 0.12, 0.045, 0.035, (j) => (j ? brown : dark));
  cirri(t, 24, { y: 0.095, r0: 0.03, reach: 0.12, thick: 0.0085, hex: (q) => (q % 2 ? gold : brown) });
  crown(f, fan([{ n: 10, el: [74, 104], L: 0.43 }, { n: 14, el: [50, 86], L: 0.47 }, { n: 16, el: [22, 74], L: 0.49 }]), {
    r0: 0.035, y0: 0.13, seg: 6, n: 1, m: 15, r: (u) => 0.0085 * (1 - 0.7 * u), w: leaf(0.05), fwd: 0.5, lift: 0.1, fat: 0.62,
    core: () => (u) => mix(dark, brown, u), pin: (id) => (u, q) => (q % 5 < 2 ? gold : mix(brown, id % 3 ? dark : gold, 0.22)),
  });
  return settle(done([f, t]), 'xz', 1);
}

export function ooumishida(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const black = mix(body, 0x1c1816, 0.4);
  const gold = mix(belly, 0xf0c848, 0.4);
  const soot = mix(fin, 0x3a3028, 0.4);
  calyx(f, 0.15, 0.05, 0.04, () => black);
  cirri(t, 22, { y: 0.13, r0: 0.035, reach: 0.17, thick: 0.0115, hex: (q) => (q % 2 ? soot : mix(gold, soot, 0.78)) });
  // 太く長い腕10本：立ち上がって外へ弓なりに反る
  const arms = Array.from({ length: 10 }, (_, i) => ({ a: ((i + 0.5 + 0.3 * (hash3(i, 1, 2) - 0.5)) / 10) * TAU, el: i % 2 ? [66, -34] : [48, -8], L: (i % 2 ? 0.66 : 0.58) * (0.95 + 0.1 * hash3(i, 2, 2)), sway: 0.45 * (hash3(i, 3, 2) - 0.5), ease: 1.15 }));
  crown(f, arms, {
    r0: 0.04, y0: 0.16, seg: 11, n: 3, m: 27, r: (u) => 0.0165 * (1 - 0.8 * u), w: leaf(0.09), fwd: 0.55, lift: 0.22, fat: 0.85,
    core: () => (u) => mix(black, soot, u), pin: () => (u, q) => (q % 2 ? black : soot), tip: () => (u, q) => (q % 6 === 0 ? soot : gold),
  });
  return settle(done([f, t]), 'xz', 1);
}

export function hanaumishida(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const yellow = mix(body, 0xf4b818, 0.4);
  const lemon = mix(belly, 0xfff0a0, 0.3);
  const green = mix(fin, 0x2e5a34, 0.4);
  calyx(f, 0.1, 0.055, 0.035, (j) => (j ? green : 0x1c2618));
  // 花のように内へ巻き込む多数の腕。外の輪の腕は下へ伸ばして、岩をつかむ
  crown(f, fan([{ n: 7, el: [84, 158], L: 0.36, ease: 1.6 }, { n: 12, el: [62, 142], L: 0.45, ease: 1.8 }, { n: 15, el: [36, 118], L: 0.52, ease: 2 }, { n: 12, el: [4, 92], L: 0.54, ease: 2.2 }]), {
    r0: 0.045, y0: 0.115, seg: 7, n: 1, m: 14, r: (u) => 0.009 * (1 - 0.65 * u), w: (u) => 0.03 + 0.03 * u ** 0.6, fwd: 0.35, lift: 0.3, fat: 0.8, // 羽枝は先ほど長い
    core: () => (u) => mix(green, yellow, clamp(u * 2.6, 0, 1)), pin: (id) => (u, q) => (u < 0.2 ? green : q % 4 === 3 ? mix(yellow, 0xe07a18, 0.5) : id % 2 ? yellow : mix(yellow, lemon, 0.6)),
  });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const [x, z] = [Math.cos(a), Math.sin(a)]; const L = 0.2 + 0.07 * hash3(i, 1, 1); const P = bend([[x * 0.04, 0.1, z * 0.04], [x * L * 0.6, 0.09, z * L * 0.6], [x * L, 0.02, z * L], [x * L * 1.25, 0.008, z * L * 1.25]], 4); feather(t, P, { nrm: () => V(0, 1, 0), n: 1, m: 8, r: () => 0.009, w: () => 0.03, core: () => green, pin: (u, q) => (q % 2 ? green : mix(yellow, green, 0.35)), fat: 0.8 }); }
  return settle(done([f, t]), 'xz', 1);
}

export function ryuukyuuumishida(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const olive = mix(body, 0x3e5c34, 0.4);
  const lime = mix(belly, 0xd8d060, 0.4);
  const dark = mix(fin, 0x1a261a, 0.45);
  calyx(f, 0.27, 0.055, 0.04, () => dark);
  // 長い巻枝で高く立つ
  cirri(t, 26, { y: 0.25, r0: 0.035, reach: 0.21, thick: 0.0095, hex: (q) => (q % 2 ? mix(lime, olive, 0.4) : olive), high: 0.12 });
  crown(f, fan([{ n: 9, el: [80, 88], L: 0.44 }, { n: 14, el: [56, 62], L: 0.47 }, { n: 15, el: [30, 36], L: 0.48 }, { n: 12, el: [4, 14], L: 0.47 }]), {
    r0: 0.045, y0: 0.285, seg: 5, n: 1, m: 13, r: (u) => 0.0085 * (1 - 0.6 * u), w: leaf(0.052), fwd: 0.75, lift: 0.05, fat: 0.7,
    core: () => (u) => mix(dark, olive, u), pin: (id) => (u, q) => (u > 0.72 ? lime : q % 3 === 0 ? mix(olive, lime, 0.4) : id % 4 ? olive : dark),
  });
  return settle(done([f, t]), 'xz', 1);
}

/** 茎のあるウミユリの、傾いた冠の置き方：頂 T に、軸を +X へ tilt 度倒して載せる */
const tilted = (T, tilt) => {
  const [c, s] = [Math.cos(tilt * D), Math.sin(tilt * D)];
  const turnN = (p) => V(p.x * c + p.y * s, -p.x * s + p.y * c, p.z);
  return { M: (p) => turnN(p).add(T), turnN };
};

export function torinoashi(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const tan = mix(body, 0xd0a868, 0.4);
  const cream = mix(belly, 0xf4e4be, 0.4);
  const brown = mix(fin, 0x8a6436, 0.4);
  const stem = bend([[-0.1, 0, 0], [-0.075, 0.14, 0.01], [-0.02, 0.33, 0.006], [0, 0.52, 0], [0.022, 0.62, 0]], 20);
  // 五角の茎。節ごとに明るい輪
  pipe(t, stem, stem.map((_, k) => (k % 4 === 0 ? 0.0145 : 0.0115)), (k) => (k % 4 === 0 ? cream : k % 2 ? tan : brown), 5);
  // 巻枝の輪：鳥のあしの指のように、5本ずつ外へ張って下へ曲がる
  [2, 6, 10, 14, 18].forEach((k, w) => { for (let i = 0; i < 5; i++) {
    const a = ((i + (w % 2) * 0.5) / 5) * TAU;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    const L = [0.12, 0.115, 0.105, 0.09, 0.07][w];
    const o = stem[k];
    const P = bend([o, V(o.x + x * L * 0.5, o.y + 0.018, o.z + z * L * 0.5), V(o.x + x * L * 0.95, o.y - 0.02, o.z + z * L * 0.95), V(o.x + x * L * 1.02, Math.max(0.004, o.y - 0.075), o.z + z * L * 1.02)], 4);
    pipe(t, P, [0.0075, 0.0068, 0.006, 0.0048, 0], (q) => (q % 2 ? cream : tan), 3);
  } });
  const put = tilted(V(0.022, 0.625, 0), 24);
  calyx(f, 0.012, 0.03, 0.022, (j) => (j % 2 ? tan : brown), put.M);
  // 冠：盃のように立ち上がり、先が外へ反り返る
  crown(f, fan([{ n: 10, el: [84, 40], L: 0.33, ease: 1.5 }, { n: 20, el: [66, -34], L: 0.36, ease: 1.7 }]), {
    ...put, r0: 0.022, y0: 0.02, seg: 7, n: 1, m: 15, r: (u) => 0.0075 * (1 - 0.6 * u), w: leaf(0.038), fwd: 0.6, lift: 0.25, fat: 0.62,
    core: () => (u) => mix(brown, tan, u), pin: (id) => (u, q) => (q % 3 ? mix(cream, tan, id % 2 ? 0.45 : 0.15) : tan),
  });
  return settle(done([f, t]), 'y', 1);
}

export function moulinrouge(c) {
  const { body, belly, fin } = c.colors;
  const [f, t] = [new Faces(), new Faces()];
  const red = mix(body, 0xe01828, 0.4);
  const coral = mix(belly, 0xff6a58, 0.4);
  const wine = mix(fin, 0x6e0c18, 0.4);
  const stem = bend([[-0.13, 0, 0.02], [-0.12, 0.12, 0.02], [-0.07, 0.32, 0], [-0.01, 0.5, 0], [0.04, 0.6, 0]], 16);
  // 太くなめらかな茎。冠の近くほど太く、節の輪がつまる
  pipe(t, stem, stem.map((_, k) => 0.021 + 0.016 * (k / 16) ** 2 + (k % 2 ? 0.0025 : 0)), (k) => (k % 2 ? mix(red, wine, 0.55) : mix(red, wine, 0.2)), 8);
  // 岩に付く根元の広がり
  grid(t, [[0.055, 0.024], [0.03, 0.04], [0.012, 0.07], [0, 0.085]].map(([y, r], j) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; const q = r * (j > 1 ? 0.8 + 0.4 * hash3(i, j, 1) : 1); return V(-0.129 + Math.cos(a) * q, y, 0.02 + Math.sin(a) * q); })), () => mix(wine, red, 0.25), { capA: wine, capB: wine });
  // 冠のすぐ下だけに残る、短い巻枝
  for (const [k, L] of [[13, 0.045], [15, 0.035]]) for (let i = 0; i < 5; i++) { const a = ((i + (k % 4) * 0.25) / 5) * TAU; const o = stem[k]; const e = V(o.x + Math.cos(a) * (0.03 + L), o.y - 0.012, o.z + Math.sin(a) * (0.03 + L)); pipe(t, [o, e.clone().lerp(o, 0.35).add(V(0, 0.012, 0)), e], [0.009, 0.0075, 0], () => coral, 3); }
  const put = tilted(V(0.045, 0.61, 0), 52);
  calyx(f, 0.012, 0.055, 0.035, (j) => (j % 2 ? red : wine), put.M);
  // 風車のように、同じ向きへそろって曲がる20本の腕
  const arms = Array.from({ length: 20 }, (_, i) => ({ a: ((i + 0.2 * (hash3(i, 1, 3) - 0.5)) / 20) * TAU, el: i % 2 ? [46, 4] : [30, -16], L: 0.42 * (0.96 + 0.08 * hash3(i, 2, 3)), sway: 0.62, ease: 0.8 }));
  crown(f, arms, {
    ...put, r0: 0.045, y0: 0.02, seg: 8, n: 3, m: 19, r: (u) => 0.0125 * (1 - 0.75 * u), w: leaf(0.056), fwd: 0.5, lift: 0.2, fat: 0.7,
    core: () => (u) => mix(wine, red, 0.4 + 0.6 * u), pin: (id) => (u, q) => (q % 2 ? red : mix(red, id % 2 ? coral : wine, 0.45)),
  });
  return settle(done([f, t]), 'y', 1);
}
