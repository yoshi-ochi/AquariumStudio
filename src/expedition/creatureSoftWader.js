import * as THREE from 'three';
import { rod, mix, lump, loft, spine, body, plate, basis, mirrorAngles, stackH, surfH, blade, wound } from './creatureKit.js';

/**
 * 長い脚で立つ鳥（c.kind = 'wader'）。立った高さを1、y=0 が足の裏、+X が顔の向き。
 *
 * 鳥の脚のつくり（2種に共通）：ひざは腹の羽の中に隠れ、外に見える「逆向きのひざ」はかかと（足首）。
 * 脛（すね）はかかとへ向かってやや後ろへ、その下のふしょは指へ向かってやや前へ下り、かかとがいちばん後ろに出る。
 */
const BLACK = 0x101216;
const ANG = mirrorAngles([0, 30, 60, 90, 120, 150, 180]);
const N = ANG.length;
const zone = (i) => Math.min(i, N - 1 - i); // 0 背 … 5 腹
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

/** 指：付け根から先へ伸びる細い円柱と爪 */
function toe(solid, from, dir, len, r, hex, claw) {
  const d = V(...dir).normalize();
  const tip = V(...from).addScaledVector(d, len);
  tip.y = 0.005;
  return [rod(solid, r, r * 0.6, from, tip.toArray(), hex, 4), solid(new THREE.ConeGeometry(r * 0.7, r * 3.2, 4), claw, basis(tip.clone().addScaledVector(d, r * 1.2).toArray(), [d.x, -0.25, d.z]))];
}

/**
 * ハシビロコウ。寸法はメイン画像（横向き）から：
 *   体は前上がりに約41度傾き、たたんだ翼で背が厚い。翼の先と尾は後ろ下へ伸びる。首は太く短く、頭が大きい。
 *   くちばしは高さの約2割の長さで、付け根から太く幅広い木靴の形。上のくちばしの中央に稜があり、先は下向きの鉤（つめ）になる。
 *   淡い桃色がかった黄土色に灰色のしみ。目は淡い黄色で、上に張り出した眉の下から前を見る。後頭部に短い冠羽。
 *   羽は青灰色で、翼の羽はふちが淡くうろこ状に重なる。風切羽と尾は暗い。腹は淡い。
 *   脚は長く暗い灰色で、すねの上半分は羽に覆われる。指はとても長く（中指は高さの約14%）、水かきは無く、後ろの指も長い。
 *   立つときは首をたたんで頭を肩の上に引き、くちばしを胸の方へ下げる
 */
function shoebill(c, { solid }) {
  const { body: plume, belly, fin: slate } = c.colors;
  const fringe = mix(plume, 0xf2f2f2, 0.4);
  const flight = mix(slate, BLACK, 0.35);
  const legHex = 0x6e6a66;
  const parts = [];
  // 胴：体の軸に沿った輪切り（局所座標。x' は尾 → 胸、上が背）を、前上がりに傾けて置く
  const rows = [[-0.337, -0.01, 0.012, 0.02], [-0.3, -0.03, 0.05, 0.048], [-0.2, -0.052, 0.115, 0.085], [-0.08, -0.072, 0.16, 0.118], [0.04, -0.1, 0.185, 0.14],
    [0.16, -0.12, 0.19, 0.145], [0.26, -0.115, 0.17, 0.125], [0.32, -0.08, 0.13, 0.09], [0.352, -0.03, 0.08, 0.04]];
  const TILT = 41.3 * (Math.PI / 180);
  const M = new THREE.Matrix4().makeRotationZ(TILT).setPosition(-0.08, 0.44, 0);
  const torso = loft(stackH(rows, ANG, 0.9), (j, i) => {
    const k = zone(i);
    const x = (rows[j][0] + rows[j + 1][0]) / 2;
    if (x < -0.17) return k <= 3 ? flight : mix(plume, slate, 0.5); // 風切羽と尾
    if (k >= 4) return x > 0.2 ? mix(plume, belly, 0.5) : belly; // 腹は淡い
    if (x > 0.24) return (j + i) % 2 ? plume : mix(plume, belly, 0.3); // 胸
    return k === 0 ? mix(plume, slate, 0.4) : fringe; // 翼の地（羽のふちの淡い色。上に羽を重ねる）
  });
  torso.applyMatrix4(M);
  parts.push(torso);
  // 翼の羽：ふちの淡い羽を、前から後ろへうろこ状に重ねる
  const axis = V(-Math.cos(TILT), -Math.sin(TILT), 0); // 羽の先の向き（後ろ下）
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) {
    const x = 0.2 - q * 0.075 - (r % 2) * 0.037;
    const { p, n } = surfH(rows, x, s * (30 + r * 28) * (Math.PI / 180), 0.004 + q * 0.0006);
    p.applyMatrix4(M);
    n.transformDirection(M);
    parts.push(plate(solid, 0.05, 0.033, 0.005, (q + r) % 2 ? slate : mix(slate, plume, 0.45), basis(p.toArray(), n.toArray(), axis.toArray()), 6));
  }
  // 首：太く短く、肩の上にほぼまっすぐ立つ（サギのように首の骨をS字にたたむので、外からは短い柱に見える）。
  // 後ろの線は背からうなじ・後頭部へなめらかに続き、前は胸のふくらみの上に立つ
  const neck = spine([[0.085, 0.67, 0], [0.096, 0.75, 0], [0.1, 0.82, 0], [0.104, 0.875, 0]], [[0.095, 0.092], [0.072, 0.07], [0.064, 0.063], [0.06, 0.06]], 8);
  parts.push(body(neck, (j, i) => (i >= 3 && i <= 5 ? mix(plume, belly, 0.3) : plume), 8));
  // 頭：くちばしの向きに長い卵形（後頭部 → 額）。後頭部は首の後ろの線にそろい、顔が首より前へ出る。頭頂は平たい
  const HR = [[-0.1, -0.03, 0.03, 0.03], [-0.082, -0.066, 0.06, 0.064], [-0.04, -0.084, 0.078, 0.084], [0, -0.088, 0.082, 0.088], [0.04, -0.084, 0.078, 0.084], [0.075, -0.072, 0.064, 0.072], [0.098, -0.05, 0.04, 0.05]];
  const HM = new THREE.Matrix4().makeRotationZ(-18 * (Math.PI / 180)).setPosition(0.13, 0.915, 0);
  const head = loft(stackH(HR, ANG, 0.86), (j, i) => (zone(i) >= 4 ? mix(plume, belly, 0.25) : plume));
  head.applyMatrix4(HM);
  parts.push(head);
  const onHead = (x, a, lift) => {
    const q = surfH(HR, x, a, lift);
    return { p: q.p.applyMatrix4(HM), n: q.n.transformDirection(HM) };
  };
  // 後頭部の短い冠羽
  for (let q = 0; q < 4; q++) {
    const b0 = onHead(-0.088, (q - 1.5) * 0.3, -0.006).p;
    const dir = V(-1, 0.42 - q * 0.1, (q - 1.5) * 0.14).normalize();
    parts.push(solid(new THREE.ConeGeometry(0.009, 0.055, 4), mix(plume, 0xf2f2f2, 0.2), basis(b0.addScaledVector(dir, 0.02).toArray(), dir.toArray())));
  }
  // 目：淡い黄色で、前を向く。上に眉が張り出す
  for (const s of [-1, 1]) {
    const e = onHead(0.052, s * 58 * (Math.PI / 180), -0.004);
    parts.push(lump(solid, 0.017, 0xe8dc96, new THREE.Matrix4().setPosition(e.p)));
    parts.push(lump(solid, 0.008, BLACK, new THREE.Matrix4().setPosition(e.p.clone().addScaledVector(e.n, 0.011).add(V(0.004, 0, 0)))));
    const brow = onHead(0.05, s * 36 * (Math.PI / 180), 0.002);
    parts.push(plate(solid, 0.034, 0.014, 0.008, mix(plume, slate, 0.6), basis(brow.p.toArray(), brow.n.toArray(), [0.85, -0.4, -s * 0.25]), 5));
  }
  /**
   * くちばし：上下2つに分けて作り、かみ合わせる。
   *   上のくちばしは深く幅広く、中央に稜。ふちが下のくちばしの外側へかぶさり、先は下向きの鉤になって下のくちばしの先を越える。
   *   下のくちばしは浅く（付け根で全体の深さの約3割）、上より少し狭く、上のふちの内側に納まる。
   *   合わせ目は付け根（目の下）から鉤の付け根まで、ゆるく波打つ1本の線になる。
   *   寸法（メイン画像）：長さは高さの約22%、付け根の深さ15%、中ほど9%。向きは水平から49度下
   */
  const B0 = V(0.186, 0.888, 0);
  const b = V(0.651, -0.759, 0);
  const up = V(0.759, 0.651, 0);
  const L = 0.216;
  const bill = 0xdcb898;
  // [位置 0〜1, 半分の深さ, 半幅, 合わせ目の高さ（軸から。負で下）]
  const BR = [[-0.08, 0.07, 0.056, -0.03], [0.08, 0.075, 0.066, -0.032], [0.28, 0.068, 0.073, -0.026], [0.5, 0.05, 0.066, -0.019], [0.72, 0.035, 0.05, -0.013], [0.9, 0.022, 0.03, -0.009], [1, 0.011, 0.012, -0.006]];
  const at = (s, y, z) => B0.clone().addScaledVector(b, s * L).addScaledVector(up, y).add(V(0, 0, z)).toArray();
  // 上のくちばし：ふち（左）→ 脇 → 稜 → 脇 → ふち（右）→ 口の中の面
  const LIP = 0.007; // ふちが合わせ目より下へかぶさる量
  parts.push(loft(BR.map(([s, D, w, g]) => [at(s, g - LIP, -w), at(s, D * 0.5, -w * 0.86), at(s, D * 1.06, 0), at(s, D * 0.5, w * 0.86), at(s, g - LIP, w), at(s, g + 0.004, w * 0.5), at(s, g + 0.004, -w * 0.5)]), (j, i) => {
    if (i >= 4) return 0x5a463c; // 口の中（影になる面）
    const blotch = (j * 5 + i * 3) % 7 === 0; // 灰色のしみ
    return blotch ? mix(bill, 0x7a7a80, 0.5) : i === 1 || i === 2 ? mix(bill, 0xc8a080, 0.25) : bill;
  }));
  // 合わせ目の線：上のくちばしのふちに沿う細い暗い筋（付け根から鉤の付け根まで）
  for (const s of [-1, 1]) for (let k = 0; k < BR.length - 1; k++) {
    const [s0, , w0, g0] = BR[k];
    const [s1, , w1, g1] = BR[k + 1];
    parts.push(rod(solid, 0.0032, 0.0032, at(s0, g0 - LIP, s * w0 * 1.01), at(s1, g1 - LIP, s * w1 * 1.01), 0x5a463c, 4));
  }
  // 先の鉤：上のくちばしの先から下へ曲がり、下のくちばしの先を越える
  const tip = V(...at(1, 0, 0));
  parts.push(solid(new THREE.ConeGeometry(0.016, 0.05, 5), 0x8a6a50, basis(tip.clone().addScaledVector(up, -0.02).addScaledVector(b, 0.002).toArray(), [0.2, -1, 0])));
  // 下のくちばし：浅く、上のふちの内側に納まる。先は鉤の手前で終わる
  const LR = BR.filter(([s]) => s <= 0.9);
  parts.push(loft(LR.map(([s, D, w, g]) => [at(s, g - 0.002, -w * 0.9), at(s, g - 0.002, w * 0.9), at(s, (g - D) * 0.55 + g * 0.45, w * 0.8), at(s, -D, 0), at(s, (g - D) * 0.55 + g * 0.45, -w * 0.8)]), (j, i) => (i === 0 ? 0x5a463c : mix(bill, 0xf0dcc0, 0.4))));
  // 脚：羽に覆われたすねの上半分 → 裸のすね → かかと → ふしょ → 長い指
  for (const s of [-1, 1]) {
    const z = s * 0.055;
    const thigh = spine([[-0.045, 0.44, z], [-0.036, 0.385, z], [-0.03, 0.33, z]], [0.058, 0.042, 0.02], 5);
    parts.push(body(thigh, () => mix(plume, belly, 0.4), 6));
    const heel = [-0.047, 0.215, z];
    const foot = [-0.005, 0.016, z];
    parts.push(rod(solid, 0.014, 0.012, [-0.03, 0.34, z], heel, legHex, 6), rod(solid, 0.012, 0.012, heel, foot, legHex, 6));
    parts.push(lump(solid, 0.019, mix(legHex, BLACK, 0.2), new THREE.Matrix4().setPosition(...heel)), lump(solid, 0.016, legHex, new THREE.Matrix4().setPosition(...foot)));
    parts.push(...toe(solid, foot, [1, 0, s * 0.06], 0.15, 0.009, legHex, BLACK), ...toe(solid, foot, [0.8, 0, s * 0.62], 0.125, 0.008, legHex, BLACK), ...toe(solid, foot, [0.8, 0, -s * 0.5], 0.12, 0.008, legHex, BLACK), ...toe(solid, foot, [-1, 0, -s * 0.15], 0.085, 0.008, legHex, BLACK));
  }
  return parts;
}

/**
 * ベニイロフラミンゴ。寸法はメイン画像（片脚立ち）と全身の補助画像から：
 *   脚は高さの約6割で、ふしょがすねより長い。かかとは高さの約3分の1の所。足は前の3本の指に水かき、後ろの指は小さい。
 *   首は頸椎が19個あって長く、胸から上へ伸びて頭上で前へ折れ、頭を下げる（逆さのJ字）。頭は小さい。
 *   くちばしは中ほどで下へ折れ、下のくちばしが深い。付け根は白っぽく、中は橙桃色、折れ目から先が黒い。目は黄色。
 *   体は横長の卵形。肩の飾り羽（肩羽）が長く、尾を越えて垂れる。黒い風切羽はたたむと後ろの下側に少し見える。
 *   首と頭は濃い朱色、体の羽は淡い桃色に朱色の雨覆。
 *   片脚立ち：立つ脚は体の重心の真下。もう片方はかかとを後ろへ引いて腹の下にたたみ、閉じた足先を垂らす
 */
function flamingo(c, { solid }) {
  const { body: pink, belly: pale, fin: black } = c.colors;
  const vivid = mix(pink, 0xf0501e, 0.4);
  const leg = 0xe88088;
  const joint = 0xd05a68;
  const parts = [];
  const rows = [[-0.42, 0.655, 0.675, 0.012], [-0.34, 0.645, 0.705, 0.036], [-0.27, 0.625, 0.745, 0.06], [-0.19, 0.6, 0.78, 0.082], [-0.1, 0.585, 0.805, 0.094], [0, 0.58, 0.815, 0.096],
    [0.08, 0.598, 0.8, 0.084], [0.14, 0.635, 0.77, 0.06], [0.175, 0.675, 0.735, 0.03]];
  parts.push(loft(stackH(rows, ANG, 0.95), (j, i) => {
    const k = zone(i);
    const x = (rows[j][0] + rows[j + 1][0]) / 2;
    if (x > 0.06) return vivid; // 胸は首と同じ濃い朱色
    if (x < -0.3) return mix(pink, 0xd83a2a, 0.35); // 尾
    if (k >= 4) return mix(pale, pink, 0.35);
    return k <= 1 ? mix(pale, 0xf8f0ec, 0.25) : (j + i) % 2 ? mix(pink, pale, 0.3) : pink; // 背は淡く、脇に朱色の雨覆
  }));
  for (const s of [-1, 1]) {
    // 肩羽：背から後ろへ流れ、尾を越えて垂れる長い飾り羽
    for (let q = 0; q < 4; q++) {
      const x0 = 0.02 - q * 0.07;
      const a = (22 + q * 16) * (Math.PI / 180);
      const p0 = surfH(rows, x0, s * a, 0.004).p;
      const end = V(x0 - 0.36 + q * 0.03, 0.66 - q * 0.02, s * (0.035 + q * 0.012));
      const mid = p0.clone().lerp(end, 0.55).add(V(0, 0.035, s * 0.02));
      parts.push(blade([p0.toArray(), mid.toArray(), end.toArray()], [0.018, 0.03, 0.006], [0.006, 0.005, 0.003], [0, -Math.sin(a) * 0.5, s], () => (q % 2 ? mix(pale, pink, 0.25) : mix(pale, 0xf8f0ec, 0.2))));
    }
    // 黒い風切羽：たたんだ翼の後ろの下側
    parts.push(blade([[-0.2, 0.652, s * 0.088], [-0.3, 0.64, s * 0.066], [-0.385, 0.63, s * 0.03]], [0.022, 0.02, 0.007], [0.005, 0.004, 0.003], [0, 1, 0], () => black));
    // 尾の先の朱色の羽
    parts.push(blade([[-0.34, 0.67, s * 0.02], [-0.42, 0.64, s * 0.03], [-0.48, 0.6, s * 0.035]], [0.02, 0.018, 0.005], [0.004, 0.004, 0.002], [0, 0.3, s], () => mix(pink, 0xd83a2a, 0.3)));
  }
  // 首：胸 → 前へふくらむ → 上へ → 頭上で前へ折れる → 頭を下げる
  const NECK = [[0.13, 0.7], [0.197, 0.759], [0.164, 0.843], [0.105, 0.927], [0.122, 0.99], [0.189, 0.998], [0.235, 0.948]];
  const neck = spine(NECK.map(([x, y]) => [x, y, 0]), [0.052, 0.04, 0.032, 0.028, 0.026, 0.026, 0.028], 20);
  parts.push(body(neck, () => vivid, 8));
  // 頭とくちばし
  const h = V(0.55, -0.83, 0).normalize(); // 頭の向き（前下）
  const dorsal = V(0.83, 0.55, 0).normalize(); // 頭のてっぺんの側
  const Hc = V(0.247, 0.925, 0);
  parts.push(solid(new THREE.SphereGeometry(1, 8, 6).scale(0.05, 0.036, 0.032), vivid, basis(Hc.toArray(), dorsal.toArray(), h.toArray())));
  const Bs = Hc.clone().addScaledVector(h, 0.032);
  const Bm = Bs.clone().addScaledVector(h, 0.055);
  const hook = h.clone().multiplyScalar(0.45).addScaledVector(dorsal, -0.9).normalize(); // 折れ目から先は腹側へ曲がる
  const Bt = Bm.clone().addScaledVector(hook, 0.075);
  const bsp = spine([Bs.toArray(), Bs.clone().addScaledVector(h, 0.024).toArray(), Bm.toArray(), Bm.clone().addScaledVector(hook, 0.038).toArray(), Bt.toArray()], [[0.025, 0.021], [0.027, 0.022], [0.031, 0.023], [0.024, 0.018], [0.009, 0.008]], 10);
  parts.push(body(bsp, (j) => (j < 2 ? 0xf6e6d6 : j < 5 ? 0xf0906a : BLACK), 6));
  for (const s of [-1, 1]) {
    const e = Hc.clone().addScaledVector(dorsal, 0.008).addScaledVector(h, 0.012);
    parts.push(lump(solid, 0.0085, 0xf0d040, new THREE.Matrix4().setPosition(e.x, e.y, s * 0.026)), lump(solid, 0.004, BLACK, new THREE.Matrix4().setPosition(e.x, e.y, s * 0.032)));
  }
  // 立つ脚：すね → かかと（やや後ろ）→ ふしょ → 水かきのある足
  const heel = [-0.062, 0.335, 0.012];
  const foot = [-0.04, 0.014, 0.012];
  parts.push(rod(solid, 0.012, 0.0095, [-0.04, 0.6, 0.02], heel, leg, 6), rod(solid, 0.0095, 0.0085, heel, foot, leg, 6));
  parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.016, 0.02, 0.014), joint, new THREE.Matrix4().setPosition(...heel)));
  const web = [[foot[0] - 0.012, 0.012, foot[2] - 0.008], [foot[0] - 0.012, 0.012, foot[2] + 0.008], [foot[0] - 0.012, 0.002, foot[2] + 0.008], [foot[0] - 0.012, 0.002, foot[2] - 0.008]];
  const wide = (dx, w, y) => [[foot[0] + dx, y, foot[2] - w], [foot[0] + dx, y, foot[2] + w], [foot[0] + dx, 0.001, foot[2] + w], [foot[0] + dx, 0.001, foot[2] - w]];
  parts.push(loft([web, wide(0.04, 0.026, 0.008), wide(0.078, 0.042, 0.004)], () => leg));
  parts.push(rod(solid, 0.005, 0.003, foot, [foot[0] - 0.03, 0.004, foot[2]], leg, 4));
  // たたんだ脚：かかとを後ろへ引いて腹の下に寄せ、ふしょを前下へ、閉じた足先を垂らす
  const h2 = [-0.175, 0.6, -0.035];
  const a2 = [-0.075, 0.548, -0.035];
  parts.push(rod(solid, 0.012, 0.01, [-0.06, 0.62, -0.035], h2, leg, 6), rod(solid, 0.0095, 0.0085, h2, a2, leg, 6));
  parts.push(solid(new THREE.SphereGeometry(1, 6, 4).scale(0.018, 0.015, 0.014), joint, new THREE.Matrix4().setPosition(...h2)));
  parts.push(blade([a2, [-0.07, 0.51, -0.035], [-0.068, 0.47, -0.035]], [0.012, 0.016, 0.006], [0.008, 0.007, 0.004], [1, 0, 0], () => joint));
  return parts;
}

const KINDS = { shoebill, flamingo };

/** 色は写真から決めたので、陰影で色相を動かさない（userData.photo） */
export function waderKind(c, helpers) {
  if (c.kind !== 'wader' || !KINDS[c.id]) return null;
  const parts = wound(KINDS[c.id](c, helpers));
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}
