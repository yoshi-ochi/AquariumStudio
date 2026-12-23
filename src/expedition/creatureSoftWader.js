import * as THREE from 'three';
import { rod, mix, lump, loft, plate, basis, blade, wound } from './creatureKit.js';
import { skin, skinLoft, fromImage, tubeSections } from './creatureSkin.js';
import { LIMB, setPose, tagLimb, turnXY, bendHead, reframe, diffPose, rise } from './creaturePose.js';
import { SEABIRDS } from './creatureSoftSeabird.js';
import { birdParts } from './creatureBirds.js';

/**
 * 長い脚で立つ鳥（c.kind = 'wader'）。立った高さをほぼ1、y=0 が足の裏、+X が顔の向き。
 *
 * 尾の先からくちばしの先まで、一枚の皮で作る（creatureSkin）。胴・首・頭・くちばしを別々の立体にしないので、
 * うなじ・のど・あごの線が途切れない。くちばしの合わせ目は、その皮を左右から削り込んで作る。
 *
 * 鳥の脚のつくり（2種に共通）：ひざは腹の羽の中に隠れ、外に見える「逆向きのひざ」はかかと（足首）。
 * 脛（すね）はかかとへ向かってやや後ろへ、その下のふしょは指へ向かってやや前へ下り、かかとがいちばん後ろに出る。
 */
const BLACK = 0x101216;
const D = Math.PI / 180;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

/** 指：付け根から先へ伸びる細い円柱と爪 */
function toe(solid, from, dir, len, r, hex, claw) {
  const d = V(...dir).normalize();
  const tip = V(...from).addScaledVector(d, len);
  tip.y = 0.005;
  return [rod(solid, r, r * 0.6, from, tip.toArray(), hex, 4), solid(new THREE.ConeGeometry(r * 0.7, r * 3.2, 4), claw, basis(tip.clone().addScaledVector(d, r * 1.2).toArray(), [d.x, -0.25, d.z]))];
}

/**
 * ハシビロコウ。断面はメイン画像（横向きの図）の背の線と腹の線から読んだ px。
 *   体は前上がりに傾き、たたんだ翼で背が厚い。首はサギのように骨をS字にたたむので、外からは太く短い柱に見え、
 *   肩の上にほぼまっすぐ立つ。後ろの線は背 → うなじ → 後頭部 → 平たい頭頂へ続く。
 *   頭の断面は、のど（くちばしの付け根の下）を要にして扇のように前へ回り、くちばしの付け根の線にそろう。
 *   くちばしは高さの約2割の長さで、付け根から太く幅広い木靴の形。上のくちばしは深く、中央に稜があり、
 *   先は下向きの鉤（つめ）になって下のくちばしの先を越える。下のくちばしは浅く薄く、上のふちの内側に納まる。
 *   合わせ目は付け根から鉤の付け根まで、くちばしの下のふち近くを走る。
 *   脚は長く暗い灰色。指はとても長く、水かきは無く、後ろの指も長い
 */
const SHOE = [
  // 尾〜背（断面は体の軸とほぼ直角）
  [53, 583, 57, 588, 0.012], [52, 540, 100, 570, 0.035], [65, 495, 150, 535, 0.055], [82, 450, 200, 510, 0.075], [103, 400, 250, 502, 0.095], [125, 355, 295, 490, 0.11],
  [152, 310, 335, 465, 0.125], [182, 270, 368, 425, 0.135], [215, 237, 398, 388, 0.142], [250, 216, 425, 352, 0.145], [290, 205, 446, 312, 0.138], [325, 200, 455, 270, 0.118],
  // 首（肩の上にまっすぐ立つ）
  [343, 195, 445, 235, 0.085], [335, 170, 410, 205, 0.068], [323, 140, 402, 182, 0.062], [315, 110, 401, 170, 0.066],
  // 頭（のどを要にして扇のように前へ回る）
  [313, 82, 401, 165, 0.076, 0.5, 0.9], [322, 58, 401, 161, 0.084, 0.5, 0.88], [350, 38, 400, 158, 0.088, 0.5, 0.86], [385, 33, 400, 155, 0.09, 0.5, 0.86], [420, 42, 399, 153, 0.088, 0.55, 0.86], [445, 60, 399, 151, 0.082, 0.7, 0.84],
  // くちばし（付け根 → 先。いちばん広い所＝合わせ目は下のふち近く）
  [462, 88, 398, 150, 0.07, 0.84, 0.74], [478, 125, 425, 172, 0.074, 0.86, 0.72], [494, 160, 452, 193, 0.068, 0.86, 0.72], [508, 190, 478, 212, 0.054, 0.86, 0.74], [519, 212, 498, 227, 0.034, 0.84, 0.8], [523, 228, 509, 236, 0.018, 0.7, 0.9], [515, 242, 513, 242, 0.004],
];
const SHOE_HALF = [0, 30, 60, 80, 90, 100, 125, 155, 180]; // 80〜100度が合わせ目のまわり

function shoebill(c, { solid }) {
  const { body: plume, belly, fin: slate } = c.colors;
  const fringe = mix(plume, 0xf2f2f2, 0.4);
  const flight = mix(slate, BLACK, 0.35);
  const legHex = 0x6e6a66;
  const bill = 0xdcb898;
  const img = { x0: 283, y0: 726, scale: 692 };
  // 合わせ目の削り込み：くちばしでは、合わせ目の線を内へ彫り、下のくちばしを上のふちより狭くする（上がかぶさる）
  const carve = (u, k) => {
    const t = Math.min(1, Math.max(0, (u - 21.6) / 0.8));
    return k === 4 ? 1 - 0.2 * t : k >= 5 ? 1 - 0.15 * t : 1;
  };
  const sk = skin(fromImage(SHOE, img), { sub: 2, half: SHOE_HALF, zScale: carve });
  const parts = [skinLoft(sk, (u, k, j, i) => {
    if (u >= 22) {
      // くちばし
      if (u > 26.6) return 0x8a6a50; // 鉤
      if (k === 4) return 0x5a463c; // 合わせ目の影
      if (k === 3) return mix(bill, 0xb89070, 0.5); // 上のくちばしのふち
      if (k >= 5) return mix(bill, 0xf0dcc0, 0.4); // 下のくちばし
      return (j * 5 + i * 3) % 7 === 0 ? mix(bill, 0x7a7a80, 0.5) : k === 0 ? mix(bill, 0xc8a080, 0.3) : bill; // 上のくちばしと灰色のしみ
    }
    if (u >= 11.5) return k >= 6 ? mix(plume, belly, 0.3) : plume; // 首と頭
    if (u < 2.6) return k <= 4 ? flight : mix(plume, slate, 0.5); // 風切羽と尾
    if (k >= 6) return u > 9 ? mix(plume, belly, 0.5) : belly; // 腹は淡い
    if (u > 10) return (j + i) % 2 ? plume : mix(plume, belly, 0.3); // 胸
    return k === 0 ? mix(plume, slate, 0.4) : k <= 4 ? fringe : mix(plume, belly, 0.4); // 翼の地（羽のふちの淡い色。上に羽を重ねる）
  })];
  // 翼の羽：ふちの淡い羽を、前から後ろへうろこ状に重ねる
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let q = 0; q < 7; q++) {
    const u = 9.8 - q * 1.05 - (r % 2) * 0.5;
    const { p, n } = sk.at(u, s * (32 + r * 26) * D, 0.004 + q * 0.0006);
    const back = sk.at(u - 0.6, s * (32 + r * 26) * D, 0).p.sub(sk.at(u, s * (32 + r * 26) * D, 0).p);
    parts.push(plate(solid, 0.05, 0.033, 0.005, (q + r) % 2 ? slate : mix(slate, plume, 0.45), basis(p.toArray(), n.toArray(), back.toArray()), 6));
  }
  // 後頭部の短い冠羽
  for (let q = 0; q < 4; q++) {
    const b0 = sk.at(16.6, (q - 1.5) * 0.3, -0.006).p;
    const dir = V(-1, 0.42 - q * 0.1, (q - 1.5) * 0.14).normalize();
    parts.push(solid(new THREE.ConeGeometry(0.009, 0.055, 4), mix(plume, 0xf2f2f2, 0.2), basis(b0.addScaledVector(dir, 0.02).toArray(), dir.toArray())));
  }
  // 目：淡い黄色で、前を向く。上に眉が張り出す
  for (const s of [-1, 1]) {
    const e = sk.at(20, s * 74 * D, -0.005);
    parts.push(lump(solid, 0.017, 0xe8dc96, new THREE.Matrix4().setPosition(e.p)));
    parts.push(lump(solid, 0.008, BLACK, new THREE.Matrix4().setPosition(e.p.clone().addScaledVector(e.n, 0.011).add(V(0.004, 0, 0)))));
    const brow = sk.at(20.1, s * 52 * D, 0.002);
    parts.push(plate(solid, 0.034, 0.014, 0.008, mix(plume, slate, 0.6), basis(brow.p.toArray(), brow.n.toArray(), [0.85, -0.4, -s * 0.25]), 5));
  }
  // 狙うとき：首の付け根から頭を下げ、くちばしを足元の水面へ向ける
  const stare = bendHead(0.12, 0.8, -42 * D, rise(0.74, 0.9));
  const core = parts.length;
  // 脚：腹の羽から出る裸のすね → かかと → ふしょ → 長い指
  const px = (x, y, z) => [(x - img.x0) / img.scale, (img.y0 - y) / img.scale, z];
  let left = core; // 右脚（s = -1）が先、ここから左脚
  for (const s of [-1, 1]) {
    if (s > 0) left = parts.length;
    const z = s * 0.055;
    const dx = s * 12; // 手前の脚と奥の脚を、画像のように前後へ少しずらす
    parts.push(rod(solid, 0.05, 0.02, px(272 + dx, 455, z), px(270 + dx, 505, z), mix(plume, belly, 0.4), 6)); // 羽に覆われたすねの上
    const heel = px(264 + dx, 560, z);
    const foot = px(286 + dx, 706, z);
    parts.push(rod(solid, 0.014, 0.012, px(270 + dx, 500, z), heel, legHex, 6), rod(solid, 0.012, 0.012, heel, foot, legHex, 6));
    parts.push(lump(solid, 0.019, mix(legHex, BLACK, 0.2), new THREE.Matrix4().setPosition(...heel)), lump(solid, 0.016, legHex, new THREE.Matrix4().setPosition(...foot)));
    parts.push(...toe(solid, foot, [1, 0, s * 0.06], 0.15, 0.009, legHex, BLACK), ...toe(solid, foot, [0.8, 0, s * 0.62], 0.125, 0.008, legHex, BLACK), ...toe(solid, foot, [0.8, 0, -s * 0.5], 0.12, 0.008, legHex, BLACK), ...toe(solid, foot, [-1, 0, -s * 0.15], 0.085, 0.008, legHex, BLACK));
  }
  return { parts, pose: () => parts.forEach((g, i) => (i < core ? setPose(g, 'aPoseA', stare) : tagLimb(g, i < left ? LIMB.LEG_R : LIMB.LEG, (p) => Math.min(1, Math.max(0, (0.36 - p.y) / 0.34))))) };
}

/**
 * ベニイロフラミンゴ。寸法はメイン画像（片脚立ち）から。
 *   脚は高さの約6割で、ふしょがすねより長い。かかとは高さの約3分の1の所。足は前の3本の指に水かき。
 *   首は頸椎が19個あって長い。胸から前へ出て上へ曲がり、いったん後ろへ流れてから頭上で前へ折れ、頭を下げる。
 *   首の背中側は、この曲がりの外側をずっと通る（頭を下げたとき、頭頂が前を向く）。
 *   くちばしは中ほどで腹側へ折れ、下のくちばしが深い。付け根は白っぽく、中は橙桃色、折れ目から先が黒い。目は黄色。
 *   体は横長の卵形。肩羽が長く、尾を越えて垂れる。黒い風切羽はたたむと後ろの下側に少し見える。
 *   片脚立ち：立つ脚は体の重心の真下。もう片方はかかとを後ろへ引いて腹の下にたたみ、閉じた足先を垂らす
 */
const FL_BODY = [[-0.3, 0.648, -0.3, 0.628, 0.012], [-0.252, 0.673, -0.262, 0.612, 0.04], [-0.209, 0.709, -0.215, 0.61, 0.062], [-0.152, 0.745, -0.152, 0.605, 0.082], [-0.08, 0.777, -0.08, 0.594, 0.094],
  [-0.023, 0.791, -0.01, 0.598, 0.096], [0.027, 0.795, 0.055, 0.607, 0.09], [0.063, 0.786, 0.1, 0.622, 0.078], [0.085, 0.745, 0.142, 0.628, 0.062]];
const FL_NECK = [[0.178, 0.702], [0.171, 0.759], [0.12, 0.795], [0.074, 0.838], [0.081, 0.888], [0.128, 0.913], [0.185, 0.906], [0.214, 0.87], [0.213, 0.842], [0.21, 0.818], [0.212, 0.795], [0.218, 0.772], [0.211, 0.752], [0.203, 0.738]];
const FL_R = [0.042, 0.037, 0.032, 0.029, 0.027, 0.026, 0.026, 0.028, 0.034, 0.03, 0.026, 0.027, 0.018, 0.005];
const FL_W = [0.042, 0.036, 0.03, 0.027, 0.025, 0.024, 0.024, 0.026, 0.03, 0.027, 0.021, 0.021, 0.015, 0.005];

/**
 * 採食のときの首：付け根から前へ出て足元へ下り、くちばしの折れ目で後ろへ返る（頭頂が下を向き、上のくちばしが下になる）。
 * 点の数は FL_NECK と同じ。S字を伸ばすので、長さは約1.5倍になる
 */
const FL_TILT = -26 * D; // 体の前への傾き
const FEED_DIR = [38, -22, -58, -78, -88, -94, -100, -118, -150, -172, 178, 170, 160, 150];
const FL_FEED = (() => {
  const deg = FEED_DIR; // 体を傾けたあとの向き（度。0 が前、-90 が真下）
  const out = [FL_NECK[0]];
  for (let i = 1; i < FL_NECK.length; i++) {
    const l = Math.hypot(FL_NECK[i][0] - FL_NECK[i - 1][0], FL_NECK[i][1] - FL_NECK[i - 1][1]) * (i <= 7 ? 1.5 : 1);
    const a = deg[i - 1] * D - FL_TILT;
    const [x, y] = out[i - 1];
    out.push([x + Math.cos(a) * l, y + Math.sin(a) * l]);
  }
  return out;
})();

function flamingo(c, { solid }) {
  const { body: pink, belly: pale, fin: black } = c.colors;
  const vivid = mix(pink, 0xf0501e, 0.4);
  const leg = 0xe88088;
  const joint = 0xd05a68;
  // 胴・首・頭と羽（脚より上）。採食の姿勢は、首の曲線だけを替えて同じ作り方で作り、差を姿勢として持たせる
  const upper = (neck) => {
    const sk = skin([...FL_BODY, ...tubeSections(neck, FL_R, FL_W)], { sub: 2 });
    const NB = FL_BODY.length; // 首の最初の断面の番号
    const parts = [skinLoft(sk, (u, k, j, i) => {
      if (u >= NB + 11) return BLACK; // くちばしの折れ目から先
      if (u >= NB + 9.6) return 0xf0906a; // くちばしの中ほど
      if (u >= NB + 8.9) return 0xf6e6d6; // くちばしの付け根
      if (u > 6.4) return vivid; // 胸・首・頭
      if (u < 1) return mix(pink, 0xd83a2a, 0.35); // 尾
      if (k >= 6) return mix(pale, pink, 0.35);
      return k <= 2 ? mix(pale, 0xf8f0ec, 0.25) : (j + i) % 2 ? mix(pink, pale, 0.3) : pink; // 背は淡く、脇に朱色の雨覆
    })];
    for (const s of [-1, 1]) {
      // 肩羽：背から後ろへ流れ、尾を越えて垂れる長い飾り羽
      for (let q = 0; q < 4; q++) {
        const a = (22 + q * 16) * D;
        const p0 = sk.at(5.6 - q * 0.7, s * a, 0.004).p;
        const end = V(p0.x - 0.36 + q * 0.03, 0.66 - q * 0.02, s * (0.035 + q * 0.012));
        const mid = p0.clone().lerp(end, 0.55).add(V(0, 0.035, s * 0.02));
        parts.push(blade([p0.toArray(), mid.toArray(), end.toArray()], [0.018, 0.03, 0.006], [0.006, 0.005, 0.003], [0, -Math.sin(a) * 0.5, s], () => (q % 2 ? mix(pale, pink, 0.25) : mix(pale, 0xf8f0ec, 0.2))));
      }
      // 黒い風切羽：たたんだ翼の後ろの下側
      parts.push(blade([[-0.2, 0.652, s * 0.088], [-0.3, 0.64, s * 0.066], [-0.385, 0.63, s * 0.03]], [0.022, 0.02, 0.007], [0.005, 0.004, 0.003], [0, 1, 0], () => black));
      // 尾の先の朱色の羽
      parts.push(blade([[-0.28, 0.66, s * 0.02], [-0.38, 0.635, s * 0.03], [-0.45, 0.595, s * 0.035]], [0.02, 0.018, 0.005], [0.004, 0.004, 0.002], [0, 0.3, s], () => mix(pink, 0xd83a2a, 0.3)));
      // 目：黄色。頭の脇の、頭頂寄り
      const e = sk.at(NB + 8.1, s * 62 * D, 0);
      parts.push(lump(solid, 0.0085, 0xf0d040, new THREE.Matrix4().setPosition(e.p)), lump(solid, 0.004, BLACK, new THREE.Matrix4().setPosition(e.p.clone().addScaledVector(e.n, 0.006))));
    }
    return parts;
  };
  const parts = upper(FL_NECK);
  diffPose(parts, upper(FL_FEED), 'aPoseA', (p) => turnXY(p, -0.04, 0.61, FL_TILT));
  const legs = parts.length; // ここから先の部品は脚
  // 立つ脚：すね → かかと（やや後ろ）→ ふしょ → 水かきのある足
  const heel = [-0.062, 0.335, 0.012];
  const foot = [-0.04, 0.014, 0.012];
  parts.push(rod(solid, 0.012, 0.0095, [-0.04, 0.61, 0.02], heel, leg, 6), rod(solid, 0.0095, 0.0085, heel, foot, leg, 6));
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
  // 姿勢（creaturePose.js）。A：体を前へ傾け、首を足元へ下ろして頭を逆さにする（採食）。B：たたんだ脚を下ろして両脚で立つ
  const z1 = -0.022;
  const H = [-0.062, 0.335, z1];
  const F = [-0.04, 0.014, z1];
  const sub = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = (a, b) => Math.hypot(...sub(a, b));
  const down = [
    reframe([-0.06, 0.62, -0.035], sub([-0.06, 0.62, -0.035], h2), [0, 0, 1], [-0.04, 0.61, -0.02], sub([-0.04, 0.61, -0.02], H), [0, 0, 1], len([-0.04, 0.61, -0.02], H) / len([-0.06, 0.62, -0.035], h2)),
    reframe(h2, sub(h2, a2), [0, 0, 1], H, sub(H, F), [0, 0, 1], len(H, F) / len(h2, a2)),
    reframe(h2, [1, 0, 0], [0, 0, 1], H, [1, 0, 0], [0, 0, 1]),
    reframe(a2, [0, -1, 0], [1, 0, 0], [F[0] - 0.005, 0.006, z1], [1, 0, 0], [0, 0, 1], 1),
  ];
  const weight = (p) => Math.min(1, Math.max(0, (0.61 - p.y) / 0.6));
  return { parts, pose: () => parts.forEach((g, i) => {
    const fold = i - (parts.length - 4); // 最後の4つがたたんだ脚（すね・ふしょ・かかと・足先）
    if (i < legs) return g;
    if (fold < 0) return tagLimb(g, LIMB.LEG, weight);
    setPose(g, 'aPoseB', down[fold]);
    return tagLimb(g, LIMB.LEG_R, (p) => (down[fold](p), weight(p)));
  }) };
}

const KINDS = { shoebill, flamingo };

/** 色は写真から決めたので、陰影で色相を動かさない（userData.photo） */
export function waderKind(c, helpers) {
  if (c.kind !== 'wader') return null;
  if (SEABIRDS[c.id]) return SEABIRDS[c.id](c, helpers); // ウミウ・ウミネコ・ペリカン・アホウドリ
  if (!KINDS[c.id]) return birdParts(c, helpers) ?? null; // 第56弾の鳥
  const { parts, pose } = KINDS[c.id](c, helpers);
  pose();
  wound(parts);
  parts.forEach((g) => { g.userData.photo = true; });
  return parts;
}
