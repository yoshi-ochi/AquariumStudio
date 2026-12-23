/**
 * オオカワウソ Pteronura brasiliensis の骨格と筋肉（左半身）。単位は全長 1（尾の先まで約 160 cm）、足の裏が y=0、+X が頭。参照なし型。
 * 数値と出典の表は docs/model/batches/73.md。書き出し：node src/expedition/batches/mammal73.mjs ookawauso 3000
 */
import { ball, group, loft, muscle, smax, smin } from '../../../tools/mammal/field.mjs';
import { R, headFrame, legSize, paw, sizeNear, whisker } from '../../../tools/mammal/kit.mjs';

const J = {
  shoulder: [0.185, 0.128, 0.046], elbow: [0.152, 0.074, 0.062], wrist: [0.186, 0.026, 0.064],
  iliac: [-0.075, 0.14, 0.036], hip: [-0.115, 0.122, 0.048], knee: [-0.062, 0.078, 0.071], heel: [-0.13, 0.03, 0.068],
};
const up = (p, dx, dy, dz = 0) => [p[0] + dx, p[1] + dy, p[2] + dz];

/** 胴：細長い樽。腰が丸く高い。行 = [x, 背の線, 腹の線, 半幅, いちばん広い高さ, 角ばり] */
const trunk = loft([
  [-0.225, 0.13, 0.07, 0.034, 0.1, 2], [-0.18, 0.163, 0.056, 0.055, 0.108, 2], [-0.11, 0.186, 0.048, 0.064, 0.112, 2.1], [-0.02, 0.188, 0.046, 0.064, 0.112, 2.1],
  [0.08, 0.178, 0.047, 0.062, 0.11, 2.1], [0.17, 0.181, 0.053, 0.061, 0.115, 2.1], [0.235, 0.192, 0.075, 0.053, 0.132, 2], [0.28, 0.2, 0.115, 0.03, 0.155, 2],
]);
/** 尾：付け根は太い筒、後ろの6割は上下に平たい櫂。先はとがる */
const tail = loft([
  [-0.518, 0.021, 0.013, 0.004, 0.017, 2], [-0.498, 0.026, 0.009, 0.02, 0.017, 2.1], [-0.458, 0.032, 0.007, 0.037, 0.018, 2.2], [-0.4, 0.04, 0.009, 0.045, 0.023, 2.2], [-0.35, 0.056, 0.016, 0.044, 0.034, 2.2],
  [-0.295, 0.084, 0.032, 0.038, 0.056, 2.1], [-0.24, 0.12, 0.052, 0.042, 0.085, 2], [-0.19, 0.152, 0.062, 0.05, 0.105, 2],
]);
/** 首：頭とほぼ同じ太さで長い。斜め上へ起こす */
const neck = muscle([0.225, 0.135, 0], [0.372, 0.229, 0], 0.056, 0.036, { flat: 1 });
const nape = muscle([0.16, 0.15, 0], [0.32, 0.212, 0], 0.036, 0.034);
const fore = group([
  [muscle(up(J.shoulder, -0.01, 0.018), J.shoulder, 0.034, 0.038)],
  [muscle(J.shoulder, J.elbow, 0.036, 0.026), 0.02],
  [muscle(J.elbow, J.wrist, 0.026, 0.0185, { belly: 0.003 }), 0.02],
]);
const hind = group([
  [muscle(J.iliac, J.hip, 0.034, 0.044, { flat: 0.85 })],
  [muscle(J.hip, J.knee, 0.043, 0.028, { belly: 0.004 }), 0.03],
  [muscle(J.knee, J.heel, 0.027, 0.0185), 0.022],
]);
// 大きな足。指の先まで水かき
const foreFoot = paw({ at: [0.192, 0.067], yaw: -12, ankle: up(J.wrist, 0, -0.006), palm: [0.034, 0.014, 0.021], toes: [[0.046, -0.03, 0.0056], [0.064, -0.015, 0.006], [0.069, 0.003, 0.0062], [0.063, 0.021, 0.006], [0.046, 0.036, 0.0055]], claw: { len: 0.0075, r: 0.0032 }, digits: R.WEB, web: { reach: 0.96, dip: 0.1 } });
const hindFoot = paw({ at: [-0.128, 0.071], yaw: -14, ankle: up(J.heel, 0, -0.014), palm: [0.055, 0.0145, 0.024], toes: [[0.082, -0.038, 0.006], [0.107, -0.02, 0.0064], [0.116, 0.003, 0.0066], [0.108, 0.027, 0.0064], [0.086, 0.046, 0.0058]], claw: { len: 0.0075, r: 0.0032 }, digits: R.WEB, web: { reach: 0.96, dip: 0.1 } });

/** 頭（cm）。丸く平たい頭頂、幅広く短く四角い鼻づら */
const CM = 1 / 160;
const H = headFrame([0.372, 0.238], -7, CM);
const skull = loft([
  [-1, 4.4, -4.4, 5.2, 0.3, 2], [3, 6.0, -5, 6.3, 0.6, 2.1], [7, 6.3, -4.8, 6.5, 0.7, 2.2], [10.5, 5.5, -3.8, 5.5, 0.8, 2.3],
  [13, 4.6, -3, 4.9, 0.7, 2.5], [15.8, 4.2, -2.6, 4.8, 0.7, 2.7], [18, 3.6, -1.9, 4.1, 0.7, 2.7], [19.4, 2.3, -0.7, 2.6, 0.7, 2.3],
]);
const jaw = loft([[3, -0.5, -5.8, 4.8, -2.8, 2], [8, -0.8, -5.4, 4.6, -2.6, 2], [13, -0.8, -4.8, 4.1, -2.2, 2.1], [16.8, -1, -3.8, 2.6, -2, 2]]);
const whiskerPad = ball([16, 0.6, 3.2], [2.6, 2, 2]);
const brow = ball([10.6, 4.7, 3.7], [1.7, 0.9, 1.4]);
const socket = ball([12.1, 3.7, 5.0], [1.0, 0.8, 0.9]);
const head = (x, y, z) => {
  const [u, v, w] = H.local(x, y, z);
  return smax(smin(smin(smin(skull(u, v, w), jaw(u, v, w), 0.9), whiskerPad(u, v, w), 0.8), brow(u, v, w), 0.9), -socket(u, v, w), 0.6) * CM;
};
const EAR = [4.0, 4.2, 6.2];
const earAt = (p, r) => ball(H.toBody(p), r.map((k) => k * CM), { pitch: 12, yaw: 38 });
const earOut = earAt(EAR, [1.0, 1.5, 1.35]);
const earIn = earAt([EAR[0] + 1.1, EAR[1] + 0.1, EAR[2] + 0.25], [0.55, 0.9, 0.75]);

const body = (x, y, z) => smin(smin(trunk(x, y, z), tail(x, y, z), 0.03), smin(neck(x, y, z), nape(x, y, z), 0.03), 0.04);
const foreLimb = (x, y, z) => smin(fore(x, y, z), foreFoot.d(x, y, z), 0.009);
const hindLimb = (x, y, z) => smin(hind(x, y, z), hindFoot.d(x, y, z), 0.01);
const whole = (x, y, zz) => {
  const z = Math.abs(zz);
  let d = smin(smin(body(x, y, z), foreLimb(x, y, z), 0.028), hindLimb(x, y, z), 0.028);
  d = smin(d, head(x, y, z), 0.016);
  d = smin(d, smax(earOut(x, y, z), -earIn(x, y, z), 0.0025), 0.004);
  return smax(d, -y, 0.003);
};

export default {
  id: 'ookawauso',
  field: whole,
  trunk: body,
  box: [[-0.54, -0.012, 0], [0.52, 0.31, 0.125]],
  step: 0.0065,
  remesh: { safe: 12, calm: 0 },
  limbReach: 0.055,
  limbFree: 0.024,
  size: legSize(sizeNear(0.036, [
    [H.toBody([16, 0.5, 1]), 0.02, 0.09, 0.0115], [H.toBody([12, 3.6, 4.2]), 0.007, 0.035, 0.0062], [H.toBody(EAR), 0.011, 0.04, 0.0066],
    [[-0.45, 0.018, 0], 0.05, 0.12, 0.0135], [[0.196, 0.01, 0.067], 0.03, 0.075, 0.013], [[-0.105, 0.01, 0.073], 0.04, 0.09, 0.014], [[0.33, 0.165, 0.02], 0.05, 0.12, 0.0135],
  ]), 0.013, 0.02, 0.22),
  limbs: [{ d: foreLimb, front: true, top: 0.115, low: 0.02 }, { d: hindLimb, front: false, top: 0.12, low: 0.022 }],
  claws: [...foreFoot.claws, ...hindFoot.claws],
  face: {
    ...H, eye: { from: [20, 6.5, 15], to: [12.0, 3.7, 4.2], r: 0.72 },
    lips: { turn: [15.2, [[0, -0.9], [28, -1.1], [55, -1.4]]], side: [[14.6, -1.5], [12.6, -1.5], [11, -1.1]] },
  },
  parts({ add, hit }) {
    foreFoot.webs(add);
    hindFoot.webs(add);
    // 鼻先は毛で覆われ、鼻孔のふちだけが黒い（左半分。細い三日月）
    const n = (v, w) => { const p = hit(H.toBody([30, v, w]), H.turn([-1, 0, 0])); return [p[0] + 0.0012, p[1] + 0.0004, p[2]]; };
    const slit = [n(2.2, 0.5), n(2.7, 1.1), n(2.45, 1.95), n(1.75, 1.6), n(1.7, 0.8)];
    add(slit, [[0, 1, 4], [1, 3, 4], [1, 2, 3]], R.BLACK);
    for (const [u, v, dx, dy, dz] of [[17, 1.4, 0.006, 0.004, 0.044], [16.6, 0.4, -0.004, -0.008, 0.05], [15.8, -0.2, -0.018, -0.016, 0.046], [15.4, 1.0, -0.024, 0, 0.05]]) {
      const a = hit(H.toBody([u, v, 24]), [0, 0, -1]);
      whisker(add, a, [a[0] + dx, a[1] + dy, a[2] + dz], 0.0008);
    }
  },
  view: { at: [0, 0.12, 0], head: [9, 0.5, 0], zoom: 1.0, headZoom: 0.6 },
  preview: [[92, 66, 48], [34, 28, 26], [20, 17, 16], [240, 240, 240], [48, 38, 32], [86, 66, 56], [66, 60, 58], [88, 80, 76], [216, 128, 36], [60, 60, 70], [120, 100, 100], [220, 212, 196], [70, 58, 48], [90, 90, 100]],
};
