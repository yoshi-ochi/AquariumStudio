import * as THREE from 'three';
import { rod, mix, loft, spine, body, patch, basis, mirrorAngles, stackV, stackH, surfV, surfH, blade, wound } from './creatureKit.js';

/**
 * ペンギン（c.kind = 'penguin'）。立った高さを1、y=0 が足の裏、+X が腹の向き。
 *
 * 体のつくり（3種に共通）：
 *   胴は紡錘形で、いちばん太いのは下から3分の1（腹）。大腿骨とひざは体の中に隠れ、外に出るのは短いふしょと足だけ。
 *   足は体の後ろ寄りにつくので、立つと背がほぼまっすぐに立ち、腹が前へせり出す。首は短く太く、頭は胴からなめらかに続く。
 *   翼（フリッパー）は肩（高さの約7割）から出る硬く平たい板で、ひじが曲がらない。立つときは体の脇にやや開いて下げる。
 *   尾は硬い羽の短いくさび形で、後ろの地面につけて支えにする。足は3本の前向きの指に水かきと爪。
 *
 * 種ごとの違いは SPECIES（輪切りの寸法・前傾・色分け・頭・くちばし・翼・足・尾）。寸法は参考画像の横と正面から測った
 */
const BLACK = 0x101216;
const WHITE = 0xf2f2f2; // 彩度の無い白（陰影で色が付かない）
const HALF = [0, 25, 50, 75, 95, 110, 130, 155, 180];
const ANG = mirrorAngles(HALF);
const N = ANG.length;
const DEG = Math.PI / 180;
const HANG = mirrorAngles([0, 30, 60, 90, 120, 150, 180]);
const HN = HANG.length;

/**
 * 頭のつくり（横から見た形）：
 *   首の骨はS字に折りたたまれて羽の下に隠れるので、外からは首が短く太く見え、うなじは後頭部から背へなめらかに続く。
 *   頭は首の上に立つ柱ではなく、くちばしの向きに長い卵形。後頭部はうなじの線にそろい、顔とくちばしが首より前へ突き出す。
 *   あごの下はのどへ向かって後ろへ引っ込み、その下で胸が前へふくらむ。くちばしの上の線は額からそのまま続く。
 * そこで、胴は首の上端までを立った輪切りで作り、頭は「後頭部 → くちばしの付け根」の横向きの輪切りにして首にかぶせる。
 *   head.rows：[頭の軸に沿った位置, 下, 上, 半幅]（頭の中心が原点）、head.pitch：くちばしの上げ下げ（度。負で下向き）
 *   head.color(x, k)：k は 0 頭頂 … 5 あごの下、bill.pts：頭の軸に沿った [位置, 高さ]、bill.r：[上下, 左右] の半径
 */
const SPECIES = {
  /**
   * アデリー：頭からのどまで黒く、のどの下でまっすぐ白に切り替わる。白い目の輪。くちばしは短く、半分まで羽毛が覆う。
   * 後頭部がやや角ばる。尾は長いブラシ状で地面に届く。足は桃色で足の裏と爪が黒い。歩くとき体を前へ傾ける
   */
  adelie: {
    rows: [[0.03, -0.1, 0.04, 0.1], [0.08, -0.13, 0.11, 0.15], [0.2, -0.15, 0.16, 0.195], [0.33, -0.155, 0.185, 0.205], [0.48, -0.15, 0.17, 0.19], [0.6, -0.14, 0.14, 0.165],
      [0.7, -0.12, 0.108, 0.135], [0.775, -0.094, 0.08, 0.1], [0.83, -0.08, 0.066, 0.082], [0.885, -0.055, 0.045, 0.055]],
    lean: 9,
    color: (t, k, c) => {
      if (t > 0.775) return BLACK;
      const edge = t < 0.12 ? 5 : t < 0.55 ? 4 : t < 0.72 ? 3 : 2; // 白い腹は下ほど後ろへ回り込む
      return k <= edge ? WHITE : c.back;
    },
    head: {
      at: [0.018, 0.9], pitch: -8,
      rows: [[-0.097, -0.02, 0.03, 0.025], [-0.078, -0.05, 0.062, 0.055], [-0.04, -0.066, 0.078, 0.073], [0, -0.07, 0.078, 0.078], [0.04, -0.064, 0.066, 0.07], [0.075, -0.05, 0.046, 0.052], [0.1, -0.036, 0.028, 0.034]],
      color: () => BLACK,
    },
    eye: { x: 0.035, a: 58, ring: 0.022, pupil: 0.011 },
    bill: { pts: [[0.09, -0.004], [0.125, -0.006], [0.155, -0.012], [0.178, -0.022]], r: [[0.03, 0.03], [0.021, 0.019], [0.013, 0.012], [0.004, 0.004]], hex: (j, n) => (j < n * 0.45 ? BLACK : j < n - 1 ? 0x5a2a22 : BLACK) },
    flipper: { t: 0.68, len: 0.36, wide: 0.046, under: WHITE },
    feet: { hex: 0xe8a898, claw: BLACK, size: 0.1, x: 0.04 },
    tail: 0.17,
  },
  /**
   * フンボルト：黒い顔を白い帯が囲む（くちばしの付け根 → 目の上 → 耳羽の後ろ → のどで左右がつながる）。
   * 胸の上に黒い帯が1本あり、馬蹄形に脇を下って腿まで続く。腹に黒い点。くちばしは太く、付け根と目のまわりは桃色の裸の皮膚。
   * 足は黒く桃色の斑。尾は短い
   */
  humboldt: {
    rows: [[0.03, -0.1, 0.05, 0.11], [0.08, -0.135, 0.115, 0.155], [0.2, -0.155, 0.165, 0.2], [0.33, -0.16, 0.185, 0.21], [0.48, -0.155, 0.17, 0.195], [0.58, -0.145, 0.145, 0.175],
      [0.66, -0.13, 0.12, 0.15], [0.72, -0.112, 0.1, 0.125], [0.775, -0.094, 0.082, 0.102], [0.825, -0.08, 0.068, 0.084], [0.875, -0.055, 0.045, 0.055]],
    lean: 4,
    color: (t, k, c) => {
      if (k >= 5) return c.back;
      if (t > 0.72) return WHITE; // のど〜胸の上
      if (t > 0.66) return k <= 3 ? BLACK : WHITE; // 胸の黒い帯
      if (t > 0.58) return k === 2 || k === 3 ? BLACK : WHITE; // 帯が脇へ曲がる
      if (t > 0.12) return k === 3 ? BLACK : WHITE; // 脇を腿まで下る帯。その後ろに白い筋
      return WHITE;
    },
    head: {
      at: [0.02, 0.895], pitch: 2,
      rows: [[-0.098, -0.02, 0.028, 0.025], [-0.078, -0.052, 0.058, 0.056], [-0.04, -0.07, 0.074, 0.074], [0, -0.074, 0.078, 0.079], [0.04, -0.068, 0.07, 0.072], [0.075, -0.054, 0.052, 0.055], [0.1, -0.04, 0.036, 0.036]],
      color: (x, k, c) => {
        if (k === 0) return x > 0.06 ? BLACK : c.back;
        if (k === 1) return x > -0.06 && x < 0.085 ? WHITE : c.back; // 目の上を後ろへ走る白い帯
        if (k <= 3) return x > -0.022 ? BLACK : x > -0.07 ? WHITE : c.back; // 顔と耳羽は黒、その後ろを白い帯が下りる
        return x > 0.03 ? BLACK : WHITE; // あごは黒、のどは白
      },
    },
    eye: { x: 0.04, a: 70, ring: 0.019, ringHex: 0xe8a0a8, pupil: 0.011 },
    bill: { pts: [[0.085, -0.002], [0.13, -0.002], [0.175, -0.008], [0.205, -0.03]], r: [[0.038, 0.03], [0.033, 0.024], [0.025, 0.016], [0.006, 0.006]], hex: (j, n) => (j === 0 ? 0xe8a0a8 : j === n - 3 ? 0x9a9a9a : 0x1c1c20) },
    pink: true,
    spots: [[0.5, 14], [0.44, -22], [0.36, 8], [0.3, -12], [0.24, 26], [0.55, -34], [0.4, 40], [0.2, -30]],
    flipper: { t: 0.67, len: 0.42, wide: 0.05, under: 0xc8c8c8 },
    feet: { hex: 0x2a2a2e, claw: BLACK, size: 0.105, x: 0.045 },
    tail: 0.08,
  },
  /**
   * コウテイ：大きく、頭は体に対して小さい。頭・あご・のどは黒。耳の斑は橙黄色で、首の脇を下って胸の上の淡い黄色へ溶ける（下は閉じない）。
   * 背は青灰色で、白い腹との境に黒い線。くちばしは細長く下へ曲がり、下のくちばしに橙〜桃色の帯。翼は体に対して小さめ。
   * ふしょは羽毛に覆われ、足は黒い。かかとと尾で体を支えて立つ
   */
  emperorpenguin: {
    rows: [[0.02, -0.09, 0.05, 0.11], [0.08, -0.15, 0.11, 0.16], [0.2, -0.18, 0.16, 0.185], [0.35, -0.19, 0.185, 0.195], [0.5, -0.185, 0.18, 0.19], [0.63, -0.165, 0.155, 0.168],
      [0.72, -0.135, 0.12, 0.135], [0.78, -0.102, 0.086, 0.1], [0.83, -0.078, 0.064, 0.076], [0.88, -0.062, 0.05, 0.06], [0.92, -0.04, 0.03, 0.04]],
    lean: 2,
    color: (t, k, c) => {
      const yellow = 0xf6d24a;
      if (t > 0.83) return k >= 2 && k <= 4 ? 0xf2a224 : BLACK; // 耳の斑が首の脇を下る
      if (t > 0.78) return k <= 1 ? BLACK : k <= 4 ? mix(0xf2a224, yellow, 0.6) : BLACK; // のどは黒
      if (k >= 5) return t > 0.74 ? mix(c.back, BLACK, 0.5) : c.back;
      if (k === 4) return BLACK; // 背と腹の境の黒い線
      if (t > 0.72) return mix(yellow, WHITE, k <= 1 ? 0.25 : 0.1); // 胸の上の淡い黄色
      if (t > 0.63) return mix(yellow, WHITE, 0.72);
      return WHITE;
    },
    head: {
      at: [0.022, 0.94], pitch: 6,
      rows: [[-0.068, -0.015, 0.02, 0.02], [-0.052, -0.042, 0.046, 0.044], [-0.022, -0.056, 0.058, 0.058], [0.008, -0.058, 0.06, 0.06], [0.038, -0.05, 0.05, 0.052], [0.062, -0.036, 0.034, 0.036], [0.08, -0.024, 0.02, 0.022]],
      color: (x, k) => (k >= 2 && k <= 4 && x < -0.012 ? 0xf2a224 : BLACK), // 目の後ろの耳の斑
    },
    eye: { x: 0.03, a: 64, ring: 0, pupil: 0.009, pupilHex: 0x3a2a1a },
    bill: { pts: [[0.068, 0], [0.11, 0.002], [0.155, -0.008], [0.195, -0.03]], r: [[0.022, 0.018], [0.016, 0.013], [0.011, 0.009], [0.003, 0.003]], hex: (j, n, i) => ((i === 2 || i === 3) && j < n * 0.7 ? 0xf08a4a : BLACK) },
    flipper: { t: 0.7, len: 0.4, wide: 0.045, under: WHITE },
    feet: { hex: 0x1a1a1e, claw: 0x2a2a2e, size: 0.1, x: 0.05 },
    tail: 0.09,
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
  parts.push(rod(solid, 0.03, 0.026, [x - 0.015, 0.07, z], [x - 0.012, 0.02, z], F.hex, 6)); // ふしょ
  for (const dz of [-0.04, 0, 0.04]) parts.push(solid(new THREE.ConeGeometry(0.008, 0.03, 4), F.claw, basis(P(L + 0.008, dz, 0.008), [1, -0.15, out + dz * 2])));
  return parts;
}

function penguin(c, { solid }) {
  const S = SPECIES[c.id] ?? SPECIES.adelie;
  const col = { back: c.colors.body };
  const rows = S.rows;
  const parts = [];
  // 胴〜頭：輪切りをつなぐ。面の色は、輪のあいだの高さと、腹から背への帯で決める
  parts.push(loft(stackV(rows, ANG, 0.92), (j, i) => S.color((rows[j][0] + rows[j + 1][0]) / 2, Math.min(i, N - 1 - i), col)));
  // 腹の黒い点
  for (const [t, a] of S.spots ?? []) {
    const { p, n } = surfV(rows, t, a * DEG, 0.002);
    parts.push(patch(solid, p, n, 0.009, 0.009, BLACK, 5));
  }
  // 頭：横向きの卵形（後頭部 → くちばしの付け根）を、首の上端にかぶせる
  const Hd = S.head;
  const HM = new THREE.Matrix4().makeRotationZ(Hd.pitch * DEG).setPosition(Hd.at[0], Hd.at[1], 0);
  const head = loft(stackH(Hd.rows, HANG, 0.95), (j, i) => Hd.color((Hd.rows[j][0] + Hd.rows[j + 1][0]) / 2, Math.min(i, HN - 1 - i), col));
  head.applyMatrix4(HM);
  parts.push(head);
  const onHead = (x, a, lift) => {
    const q = surfH(Hd.rows, x, a, lift);
    return { p: q.p.applyMatrix4(HM), n: q.n.transformDirection(HM) };
  };
  // 目（白い輪・瞳）
  for (const s of [-1, 1]) {
    const E = S.eye;
    const { p, n } = onHead(E.x, s * E.a * DEG, 0.002);
    if (E.ring) parts.push(patch(solid, p, n, E.ring, E.ring, E.ringHex ?? WHITE, 8));
    parts.push(patch(solid, p.clone().addScaledVector(n, 0.003), n, E.pupil, E.pupil, E.pupilHex ?? BLACK, 6));
    // くちばしの付け根から目へ続く桃色の裸の皮膚（フンボルト）
    if (S.pink) {
      const q = onHead(0.078, s * 62 * DEG, 0.003);
      parts.push(patch(solid, q.p, q.n, 0.024, 0.018, 0xe8a0a8, 6));
    }
  }
  // くちばし：額の線からそのまま前へ続く。付け根は頭の中に埋める
  const B = S.bill;
  const bsp = spine(B.pts.map(([x, y]) => [x, y, 0]), B.r, 8);
  const bill = body(bsp, (j, i) => B.hex(j, bsp.length - 1, i), 6);
  bill.applyMatrix4(HM);
  parts.push(bill);
  // 翼（フリッパー）：肩から体の脇にやや開いて下がる。前のふちは厚く、先は丸い。表は背の色、裏は白っぽく先が暗い
  const Fp = S.flipper;
  for (const s of [-1, 1]) {
    // 肩から下へ、体の脇の面に沿わせながら少しずつ離し、先はやや後ろへ流す
    const fr = [0, 0.14, 0.34, 0.58, 0.82, 1];
    const pts = fr.map((f) => {
      const p = surfV(rows, Fp.t - Fp.len * f * 0.97, s * 100 * DEG, f === 0 ? -0.01 : 0.012 + f * 0.05).p;
      return [p.x - Fp.len * 0.12 * f * f, p.y, p.z];
    });
    const widths = [0.6, 0.92, 1, 0.86, 0.6, 0.18].map((k) => k * Fp.wide);
    parts.push(blade(pts, widths, [0.012, 0.014, 0.012, 0.01, 0.008, 0.005], [1, 0.1, 0], (j, side) => ((side === 0) === (s > 0) ? col.back : j >= 4 ? mix(Fp.under, BLACK, 0.7) : Fp.under)));
  }
  // 尾：硬い羽のくさび形。後ろの地面へ向かって下がる
  const rump = surfV(rows, 0.085, Math.PI, -0.02).p;
  parts.push(blade([[rump.x, rump.y, 0], [rump.x - S.tail * 0.5, rump.y - 0.035, 0], [rump.x - S.tail, 0.012, 0]], [0.055, 0.04, 0.012], [0.016, 0.01, 0.004], [0, 0, 1], () => mix(col.back, BLACK, 0.4)));
  // 体を前へ傾ける（足は地面に平らなまま）
  const lean = new THREE.Matrix4().makeRotationZ(-S.lean * DEG);
  parts.forEach((g) => g.applyMatrix4(lean));
  for (const s of [-1, 1]) parts.push(...foot(solid, S.feet.x, s * 0.062, s, S.feet));
  return wound(parts);
}

export const penguinKind = (c, helpers) => (c.kind === 'penguin' ? penguin(c, helpers) : null);
