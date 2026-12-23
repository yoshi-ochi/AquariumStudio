/**
 * コビトカバ Choeropsis liberiensis の骨格と筋肉（左半身）。単位は全長 1（頭胴長＝約 160 cm。尾は尻に沿って垂れる）、足の裏が y=0、+X が頭。参照なし型。
 * 数値と出典の表は docs/model/batches/73.md。書き出し：node src/expedition/batches/mammal73.mjs kobitokaba 3000
 */
import { ball, group, loft, muscle, smax, smin } from '../../../tools/mammal/field.mjs';
import { R, headFrame, legSize, paw, sizeNear } from '../../../tools/mammal/kit.mjs';

const J = {
  shoulder: [0.165, 0.28, 0.088], elbow: [0.122, 0.19, 0.102], wrist: [0.145, 0.062, 0.098],
  iliac: [-0.25, 0.4, 0.07], hip: [-0.3, 0.325, 0.088], knee: [-0.24, 0.205, 0.112], heel: [-0.328, 0.082, 0.1],
};
const up = (p, dx, dy, dz = 0) => [p[0] + dx, p[1] + dy, p[2] + dz];

/** 胴：樽形。背の線は腰がいちばん高く、肩へゆるく下がる。行 = [x, 背の線, 腹の線, 半幅, いちばん広い高さ, 角ばり] */
const trunk = loft([
  [-0.49, 0.33, 0.3, 0.012, 0.315, 2], [-0.478, 0.385, 0.255, 0.056, 0.315, 2], [-0.45, 0.437, 0.215, 0.096, 0.31, 2.1], [-0.39, 0.482, 0.172, 0.132, 0.3, 2.2], [-0.3, 0.5, 0.148, 0.154, 0.292, 2.2],
  [-0.17, 0.498, 0.13, 0.168, 0.285, 2.2], [-0.03, 0.484, 0.126, 0.168, 0.28, 2.2], [0.09, 0.468, 0.138, 0.155, 0.285, 2.2], [0.18, 0.45, 0.17, 0.13, 0.295, 2.1], [0.245, 0.418, 0.225, 0.086, 0.315, 2], [0.272, 0.38, 0.28, 0.035, 0.325, 2],
]);
const neck = muscle([0.13, 0.33, 0], [0.31, 0.338, 0], 0.116, 0.072, { flat: 0.88 });
const throat = muscle([0.2, 0.27, 0], [0.32, 0.297, 0], 0.072, 0.05, { flat: 0.95 });
const fore = group([
  [muscle(up(J.shoulder, -0.03, 0.07, -0.012), J.shoulder, 0.048, 0.062, { flat: 0.75 })],
  [muscle(J.shoulder, J.elbow, 0.064, 0.05), 0.05],
  [muscle([0.055, 0.29, 0.095], up(J.elbow, -0.01, 0.01, 0), 0.056, 0.042), 0.05],
  [muscle(J.elbow, J.wrist, 0.049, 0.034, { belly: 0.003 }), 0.035],
]);
const hind = group([
  [muscle(J.iliac, J.hip, 0.078, 0.092, { flat: 0.85 })],
  [muscle(up(J.hip, 0.01, 0, 0), J.knee, 0.092, 0.058, { belly: 0.008 }), 0.05],
  [muscle([-0.4, 0.34, 0.07], [-0.33, 0.19, 0.092], 0.07, 0.05), 0.05],
  [muscle(J.knee, up(J.heel, 0.006, 0.01, 0), 0.054, 0.036, { belly: 0.004 }), 0.05],
]);
// 足：4本の指がどれも地面につき、扇に開く。爪は蹄のように丸く鈍い（nails）
const TOES = [[0.04, -0.049, 0.0145], [0.073, -0.02, 0.0162], [0.073, 0.018, 0.0162], [0.04, 0.051, 0.0145]];
const YAW = -8;
const foot = (at, joint) => ({ at, ...paw({ at, yaw: YAW, ankle: up(joint, 0, 0.004, 0), palm: [0.038, 0.034, 0.032], toes: TOES, k: 0.007 }) });
const foreFoot = foot([0.146, 0.098], J.wrist);
const hindFoot = foot([-0.322, 0.1], J.heel);
/** 指先にかぶさる丸い爪（八面体の下を平らにした形） */
function nails(add, outward, { at }) {
  const [c, s] = [Math.cos((YAW * Math.PI) / 180), Math.sin((YAW * Math.PI) / 180)];
  for (const [f, o, r] of TOES) {
    const l = Math.hypot(f - 0.02, o * 0.6);
    const [df, dz] = [(f - 0.02) / l, (o * 0.6) / l]; // 指の向き
    const q = (a, h, b) => { const [ff, oo] = [f + df * a - dz * b, o + dz * a + df * b]; return [at[0] + ff * c + oo * s, h, at[1] - ff * s + oo * c]; };
    const [w, k] = [r * 0.74, r * 1.08];
    const P = [q(k * 0.35, r * 1.75, 0), q(k * 0.75, r * 1.1, -w), q(k * 1.12, r * 1.15, 0), q(k * 0.75, r * 1.1, w), q(k * 0.8, 0.002, -w), q(k * 1.25, 0.002, 0), q(k * 0.8, 0.002, w), q(0, r * 0.8, 0)];
    add(P, outward(P, [[0, 1, 2], [0, 2, 3], [1, 4, 5], [1, 5, 2], [2, 5, 6], [2, 6, 3], [0, 7, 1], [0, 3, 7], [1, 7, 4], [3, 6, 7], [4, 7, 5], [5, 7, 6]]), R.CLAW);
  }
}
const tail = group([[muscle([-0.456, 0.42, 0], [-0.505, 0.36, 0], 0.024, 0.0165)], [muscle([-0.505, 0.36, 0], [-0.517, 0.262, 0], 0.0155, 0.0125), 0.01]]);

/** 頭（cm）。小さく丸い。目の前でゆるくくびれ、口先はカバより細い */
const CM = 1 / 160;
const H = headFrame([0.286, 0.332], -13, CM);
const skull = loft([
  [-2, 7.5, -7, 8.5, 0, 2], [3, 10.6, -8, 10.4, 0.8, 2.1], [9, 11.6, -8, 11.4, 1.0, 2.2], [15, 10.8, -7, 10.4, 1.2, 2.2],
  [21, 8.9, -5.6, 8.0, 1.0, 2.3], [26, 7.9, -5.2, 7.3, 0.6, 2.5], [31, 7.9, -5.3, 7.9, 0.4, 2.7], [34.8, 7.0, -4.8, 7.2, 0.4, 2.7], [37, 4.6, -2.9, 4.8, 0.4, 2.3],
]);
const jaw = loft([[2, -2, -11, 8.4, -5.5, 2], [9, -2, -11.6, 8.6, -5.6, 2.1], [17, -1.6, -9.6, 7.0, -5, 2.2], [25, -1.4, -8.4, 6.0, -4.6, 2.3], [31, -1.6, -7.8, 6.0, -4.5, 2.4], [34, -2, -6.6, 4.4, -4.2, 2.1]]);
const nose = ball([32.4, 6.6, 3.4], [3.0, 2.0, 2.7]);
const brow = ball([16.6, 7.6, 8.6], [2.6, 1.7, 1.9]);
const socket = ball([17.8, 6.0, 10.9], [1.5, 1.2, 1.4]);
const head = (x, y, z) => {
  const [u, v, w] = H.local(x, y, z);
  return smax(smin(smin(smin(skull(u, v, w), jaw(u, v, w), 1.6), nose(u, v, w), 1.6), brow(u, v, w), 1.6), -socket(u, v, w), 1) * CM;
};
const EAR = [3.8, 13.2, 7.8];
const earAt = (p, r) => ball(H.toBody(p), r.map((k) => k * CM), { pitch: 20, yaw: 32 });
const earOut = earAt(EAR, [1.9, 4.1, 3.0]);
const earIn = earAt([EAR[0] + 1.6, EAR[1] + 0.7, EAR[2] + 0.4], [1.2, 2.8, 1.9]);

const body = (x, y, z) => smin(trunk(x, y, z), smin(neck(x, y, z), throat(x, y, z), 0.05), 0.06);
const foreLimb = (x, y, z) => smin(fore(x, y, z), foreFoot.d(x, y, z), 0.016);
const hindLimb = (x, y, z) => smin(hind(x, y, z), hindFoot.d(x, y, z), 0.018);
const whole = (x, y, zz) => {
  const z = Math.abs(zz);
  let d = smin(smin(body(x, y, z), foreLimb(x, y, z), 0.055), hindLimb(x, y, z), 0.055);
  d = smin(d, head(x, y, z), 0.035);
  d = smin(d, tail(x, y, z), 0.012);
  d = smin(d, smax(earOut(x, y, z), -earIn(x, y, z), 0.006), 0.008);
  return smax(d, -y, 0.006);
};

export default {
  id: 'kobitokaba',
  field: whole,
  trunk: body,
  box: [[-0.55, -0.02, 0], [0.56, 0.56, 0.23]],
  limbReach: 0.03,
  remesh: { safe: 12, calm: 0 },
  size: legSize(sizeNear(0.054, [
    [[-0.33, 0.12, 0.1], 0.07, 0.16, 0.026], [[-0.51, 0.32, 0], 0.06, 0.12, 0.0125],
    [H.toBody([31, 1, 1]), 0.05, 0.2, 0.02], [H.toBody([17.6, 6, 9.5]), 0.011, 0.05, 0.0105], [H.toBody(EAR), 0.026, 0.07, 0.0092], [H.toBody([33.5, 6.5, 3.4]), 0.018, 0.06, 0.0115],
    [[0.17, 0.02, 0.1], 0.06, 0.13, 0.0145], [[-0.29, 0.02, 0.1], 0.06, 0.13, 0.0145],
  ]), 0.0165, 0.045, 0.13),
  limbs: [{ d: foreLimb, front: true, top: 0.28, low: 0.06 }, { d: hindLimb, front: false, top: 0.33, low: 0.07 }],
  face: {
    ...H, eye: { from: [27, 9, 30], to: [17.6, 6.0, 8.8], r: 1.35 },
    lips: { turn: [27, [[0, -3.3], [26, -3.5], [52, -4.0]]], side: [[27, -4.4], [23, -4.7], [20, -4.6]] },
  },
  parts({ add, hit, outward }) {
    nails(add, outward, foreFoot);
    nails(add, outward, hindFoot);
    // 鼻孔：鼻先の上の角に、前の外を向いた丸い穴（左半分）
    const n = (u, v, w) => { const p = hit(H.toBody([u + 20, v + 10, w + 4]), H.turn([-2, -1, -0.4])); return [p[0] + 0.002, p[1] + 0.0014, p[2] + 0.0004]; };
    const ring = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return n(33.8 - Math.sin(a) * 0.7, 6.6 + Math.sin(a) * 0.95, 3.6 + Math.cos(a) * 1.15); });
    add([...ring, n(33.8, 6.6, 3.6)], ring.map((_, i) => [(i + 1) % 7, i, 7]), R.BLACK);
  },
  view: { at: [0, 0.26, 0], head: [16, 2, 0], zoom: 1.02, headZoom: 1.1 },
  preview: [[78, 76, 70], [30, 28, 28], [20, 17, 16], [240, 240, 240], [40, 38, 36], [90, 90, 90], [90, 90, 90], [90, 90, 90], [90, 90, 90], [90, 90, 90], [90, 90, 90], [90, 90, 90], [60, 56, 50]],
};
