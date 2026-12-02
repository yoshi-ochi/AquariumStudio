import * as THREE from 'three';
import { rod, mix, loft, patch, basis, blade, wound } from './creatureKit.js';
import { skin, skinLoft, fromImage } from './creatureSkin.js';

/**
 * ペンギン（c.kind = 'penguin'）。立った高さをほぼ1、y=0 が足の裏、+X が顔の向き。
 *
 * 尾の先からくちばしの先まで、一枚の皮で作る（creatureSkin）。横から見た背の線と腹の線を参考画像から読み取り、
 * 対応する点を結ぶ断面を並べる。胴では断面が体の軸と直角に並び、首から頭へは扇のように向きを変えて、
 * 頭頂 → あご、額 → 下のくちばしへと移る。だから、うなじ・のど・あごの線は画像の輪郭そのままになる。
 *
 * 体のつくり：
 *   首の骨はS字にたたまれて羽の下に隠れ、外からは首が短く太く見える。うなじは後頭部から背へなめらかに続く。
 *   頭はくちばしの向きに長く、顔とくちばしが首より前へ出る。あごの下はのどへ引っ込み、その下で胸が前へふくらむ。
 *   ひざは体の中に隠れ、外に出るのは短いふしょと足だけ。足は体の後ろ寄りにつく。
 *   翼（フリッパー）は肩から出る硬く平たい板。尾は硬い羽のくさび形。
 */
const BLACK = 0x101216;
const WHITE = 0xf2f2f2; // 彩度の無い白（陰影で色が付かない）
const DEG = Math.PI / 180;

/**
 * 種ごとの断面と色。sections：[背x, 背y, 腹x, 腹y, 半幅]（img があれば画像の px。半幅は模型の単位）
 * color(u, k, c)：u は断面の番号、k は帯（0 背の中央 … 7 腹の中央）
 */
const SPECIES = {
  /**
   * アデリー（メイン画像：前へ傾いて歩く横向き）。頭からのどまで黒く、のどの下でまっすぐ白に切り替わる。白い目の輪。
   * くちばしは短く、半分まで羽毛が覆う。尾は長いブラシ状で地面に届く。足は桃色
   */
  adelie: {
    img: { x0: 285, y0: 690, scale: 557, flip: true },
    sections: [[525, 672, 523, 677, 0.005], [478, 642, 472, 658, 0.02], [435, 612, 420, 650, 0.045], [414, 590, 345, 662, 0.1], [404, 565, 290, 655, 0.15], [399, 535, 262, 615, 0.18],
      [396, 505, 243, 572, 0.198], [391, 475, 225, 522, 0.205], [384, 440, 208, 475, 0.2], [372, 400, 196, 437, 0.19], [350, 350, 181, 386, 0.172], [322, 300, 166, 333, 0.15],
      [305, 268, 158, 299, 0.135], [285, 240, 152, 268, 0.118], [262, 215, 148, 242, 0.1], [240, 188, 146, 223, 0.088], [215, 162, 138, 210, 0.08], [195, 148, 126, 199, 0.077],
      [175, 140, 116, 194, 0.077], [150, 138, 102, 187, 0.074], [125, 142, 89, 182, 0.06], [100, 148, 78, 179, 0.036], [76, 158, 66, 174, 0.02], [56, 167, 55, 170, 0.004]],
    color: (u, k, c) => {
      if (u >= 21.5) return u > 22.6 ? BLACK : 0x5a2a22; // くちばしの出ている部分
      if (u > 15) return BLACK; // 頭とのど
      if (u < 2.4) return mix(c.back, BLACK, 0.4); // 尾
      const edge = u < 8 ? 3 : u < 12.5 ? 4 : 5; // 白い腹は下ほど後ろへ回り込む
      return k >= edge ? WHITE : c.back;
    },
    eye: { u: 19.9, a: 55, ring: 0.02, pupil: 0.01 },
    flipper: { u: 11.6, span: 4.6, wide: 0.046, under: WHITE },
    feet: { hex: 0xe8a898, claw: BLACK, size: 0.1, x: 0.0 },
  },
  /**
   * フンボルト（まっすぐ立つ）。黒い顔を白い帯が囲む（くちばしの付け根 → 目の上 → 耳羽の後ろ → のどで左右がつながる）。
   * 胸の上に黒い帯が1本あり、馬蹄形に脇を下って腿まで続く。腹に黒い点。くちばしは太く、付け根は桃色の裸の皮膚
   */
  humboldt: {
    sections: [[-0.2, 0.02, -0.2, 0.012, 0.008], [-0.14, 0.075, -0.13, 0.02, 0.05], [-0.15, 0.14, -0.02, 0.035, 0.11], [-0.162, 0.22, 0.09, 0.09, 0.165], [-0.166, 0.31, 0.16, 0.2, 0.2],
      [-0.165, 0.4, 0.188, 0.33, 0.21], [-0.158, 0.5, 0.185, 0.46, 0.195], [-0.145, 0.59, 0.16, 0.57, 0.175], [-0.128, 0.67, 0.13, 0.655, 0.15], [-0.108, 0.74, 0.103, 0.73, 0.12],
      [-0.092, 0.8, 0.086, 0.79, 0.098], [-0.083, 0.85, 0.084, 0.825, 0.088], [-0.075, 0.895, 0.09, 0.848, 0.082], [-0.05, 0.94, 0.098, 0.862, 0.08], [-0.01, 0.975, 0.105, 0.87, 0.08],
      [0.035, 0.985, 0.112, 0.874, 0.075], [0.072, 0.965, 0.12, 0.874, 0.06], [0.1, 0.94, 0.13, 0.873, 0.04], [0.145, 0.925, 0.155, 0.87, 0.028], [0.185, 0.9, 0.185, 0.866, 0.02], [0.212, 0.872, 0.21, 0.862, 0.006]],
    color: (u, k, c) => {
      if (u >= 17) return u < 17.5 ? 0xe8a0a8 : u > 18.5 && u < 19 ? 0x9a9a9a : 0x1c1c20; // くちばし（付け根は桃色、先の近くに灰色の帯）
      if (u >= 12.4) {
        // 頭：頭頂は黒、目の上を白い帯が後ろへ走り、耳羽の後ろを下りてのどへ
        if (k <= 1) return c.back;
        if (k === 2) return u > 12.9 && u < 16.7 ? WHITE : c.back;
        if (k <= 5) return u > 13 ? BLACK : WHITE;
        return u > 14.6 ? BLACK : WHITE; // あごは黒、のどは白
      }
      if (u >= 9.6) return k >= 3 ? WHITE : c.back; // 首〜胸の上
      if (u >= 8.4) return k >= 2 ? BLACK : c.back; // 胸の黒い帯
      if (u >= 7.2) return k >= 6 ? WHITE : k >= 3 ? BLACK : c.back; // 帯が脇へ曲がる
      if (u >= 2.5) return k >= 4 ? WHITE : k === 3 ? BLACK : k === 2 ? WHITE : c.back; // 脇を腿まで下る帯。その後ろに白い筋
      return k >= 5 ? WHITE : c.back;
    },
    eye: { u: 15, a: 84, ring: 0.018, ringHex: 0xe8a0a8, pupil: 0.01 },
    pink: { u: 16.4, a: 88 },
    spots: [[6.2, 165], [5.6, 150], [4.8, 172], [4.2, 158], [3.6, 140], [6.8, 148], [5.2, 136], [3.2, 166]],
    flipper: { u: 8.6, span: 4.4, wide: 0.05, under: 0xc8c8c8 },
    feet: { hex: 0x2a2a2e, claw: BLACK, size: 0.105, x: 0.045 },
  },
  /**
   * コウテイ（メイン画像：ほぼまっすぐ立つ横向きの図）。大きく、頭は体に対して小さい。頭・あご・のどは黒。
   * 耳の斑は橙黄色で、首の脇を下って胸の上の淡い黄色へ溶ける。背は青灰色で、白い腹との境に黒い線。
   * くちばしは細長く下へ曲がり、下のくちばしに橙の帯
   */
  emperorpenguin: {
    img: { x0: 150, y0: 582, scale: 558, flip: true },
    sections: [[290, 572, 288, 577, 0.005], [262, 553, 240, 570, 0.03], [246, 530, 180, 568, 0.07], [240, 500, 110, 548, 0.125], [248, 455, 70, 470, 0.165], [254, 400, 55, 400, 0.185],
      [258, 350, 45, 350, 0.195], [256, 300, 38, 300, 0.195], [250, 245, 36, 250, 0.19], [240, 192, 40, 200, 0.175], [225, 150, 50, 152, 0.15], [206, 120, 66, 121, 0.12],
      [192, 100, 84, 98, 0.095], [184, 80, 97, 84, 0.075], [176, 60, 100, 70, 0.066], [165, 42, 100, 62, 0.062], [145, 27, 99, 57, 0.062], [122, 23, 96, 54, 0.058],
      [106, 31, 90, 52, 0.045], [95, 40, 84, 51, 0.028], [75, 40, 72, 49, 0.016], [50, 37, 50, 45, 0.011], [29, 38, 28, 40, 0.003]],
    color: (u, k, c) => {
      const yellow = 0xf6d24a;
      const orange = 0xf2a224;
      if (u >= 19) return k >= 5 && u < 21.3 ? 0xf08a4a : BLACK; // くちばし（下のくちばしに橙の帯）
      if (u >= 14.2) return k >= 2 && k <= 4 && u < 16.3 ? orange : BLACK; // 頭。目の後ろに耳の斑
      if (u >= 12.5) return k >= 6 ? BLACK : k >= 2 ? mix(orange, yellow, 0.5) : BLACK; // のどは黒、斑は首の脇を下る
      if (u < 2.4) return mix(c.back, BLACK, 0.5); // 尾
      if (k <= 2) return u > 11 ? mix(c.back, BLACK, 0.5) : c.back; // 背は青灰色
      if (k === 3) return BLACK; // 背と腹の境の黒い線
      if (u >= 10.5) return mix(yellow, WHITE, k >= 6 ? 0.3 : 0.1); // 胸の上の淡い黄色
      if (u >= 9.3) return mix(yellow, WHITE, 0.72);
      return WHITE;
    },
    eye: { u: 15.1, a: 98, ring: 0, pupil: 0.009, pupilHex: 0x3a2a1a },
    flipper: { u: 10.4, span: 5, wide: 0.046, under: WHITE },
    feet: { hex: 0x1a1a1e, claw: 0x2a2a2e, size: 0.1, x: 0.05 },
  },
};

/** 水かきのある足：短いふしょと、前へ広がるくさび形の足、3本の爪 */
function foot(solid, x, z, s, F) {
  const L = F.size;
  const out = s * 0.3; // 指先はやや外を向く
  const P = (dx, dz, y) => [x + dx, y, z + dz + dx * out];
  const rings = [
    [P(-0.02, -0.014, 0.03), P(-0.02, 0.014, 0.03), P(-0.02, 0.014, 0.004), P(-0.02, -0.014, 0.004)],
    [P(L * 0.55, -0.034, 0.022), P(L * 0.55, 0.034, 0.022), P(L * 0.55, 0.036, 0.002), P(L * 0.55, -0.036, 0.002)],
    [P(L, -0.05, 0.01), P(L, 0.05, 0.01), P(L, 0.05, 0.001), P(L, -0.05, 0.001)],
  ];
  const parts = [loft(rings, () => F.hex)];
  parts.push(rod(solid, 0.03, 0.026, [x - 0.015, 0.08, z], [x - 0.012, 0.02, z], F.hex, 6)); // ふしょ
  for (const dz of [-0.04, 0, 0.04]) parts.push(solid(new THREE.ConeGeometry(0.008, 0.03, 4), F.claw, basis(P(L + 0.008, dz, 0.008), [1, -0.15, out + dz * 2])));
  return parts;
}

function penguin(c, { solid }) {
  const S = SPECIES[c.id] ?? SPECIES.adelie;
  const col = { back: c.colors.body };
  const sk = skin(S.img ? fromImage(S.sections, S.img) : S.sections, { sub: 2 });
  const parts = [skinLoft(sk, (u, k) => S.color(u, k, col))];
  // 腹の黒い点（フンボルト）
  for (const [u, a] of S.spots ?? []) for (const s of [-1, 1]) {
    if (s < 0 && a > 160) continue;
    const { p, n } = sk.at(u, s * a * DEG, 0.002);
    parts.push(patch(solid, p, n, 0.009, 0.009, BLACK, 5));
  }
  // 目（白い輪・瞳）と、くちばしの付け根の桃色の皮膚
  for (const s of [-1, 1]) {
    const E = S.eye;
    const { p, n } = sk.at(E.u, s * E.a * DEG, 0.002);
    if (E.ring) parts.push(patch(solid, p, n, E.ring, E.ring, E.ringHex ?? WHITE, 8));
    parts.push(patch(solid, p.clone().addScaledVector(n, 0.003), n, E.pupil, E.pupil, E.pupilHex ?? BLACK, 6));
    if (S.pink) {
      const q = sk.at(S.pink.u, s * S.pink.a * DEG, 0.002);
      parts.push(patch(solid, q.p, q.n, 0.022, 0.016, 0xe8a0a8, 6));
    }
  }
  // 翼（フリッパー）：肩から下へ、体の脇の面に沿わせながら少しずつ離す。表は背の色、裏は白っぽく先が暗い
  const Fp = S.flipper;
  for (const s of [-1, 1]) {
    const fr = [0, 0.14, 0.34, 0.58, 0.82, 1];
    const pts = fr.map((f) => sk.at(Fp.u - Fp.span * f, s * (90 - f * 14) * DEG, f === 0 ? -0.012 : 0.012 + f * 0.05).p.toArray());
    const widths = [0.6, 0.92, 1, 0.86, 0.6, 0.18].map((k) => k * Fp.wide);
    const axis = new THREE.Vector3(...pts[5]).sub(new THREE.Vector3(...pts[0])).normalize();
    const wdir = new THREE.Vector3(0, 0, s).cross(axis).normalize(); // 幅の向き：体の前後（こうすると羽根の表が外を向く）
    parts.push(blade(pts, widths, [0.012, 0.014, 0.012, 0.01, 0.008, 0.005], wdir.toArray(), (j, side) => (side === 0 ? col.back : j >= 4 ? mix(Fp.under, BLACK, 0.7) : Fp.under)));
  }
  for (const s of [-1, 1]) parts.push(...foot(solid, S.feet.x, s * 0.062, s, S.feet));
  return wound(parts);
}

export const penguinKind = (c, helpers) => (c.kind === 'penguin' ? penguin(c, helpers) : null);
