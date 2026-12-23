/**
 * アメリカビーバー Castor canadensis の骨格と筋肉（左半身）。単位は全長 1（尾の先まで約 110 cm）、足の裏が y=0、+X が頭。参照なし型。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 大きさ | 体長 90〜117 cm（尾を含む）、尾 約 25 cm、体重 13〜32 kg | 全長 110 cm、頭胴 80 cm・尾 30 cm | Animal Diversity Web（Castor canadensis） |
 * | 尾 | 幅が広く扁平で、黒っぽい大きなうろこ。幅 12〜15 cm・厚さ 1〜2 cm | 別の網目（幅 0.13・厚さ 0.022〜0.007）。うろこは2色の市松 | 同上／幅と厚さは Mammalian Species 120（Gemini の調べ・未確認） |
 * | 脚 | 後ろ脚が前脚より長く、歩くと腰が高い | 腰を高く丸く（0.27）、肩 0.21 | Animal Diversity Web |
 * | 切歯 | 鮮やかな橙色で伸び続ける | 上あごの前に橙色の板 | 同上 |
 * | 足 | 前足は小さく水かきなし、後ろ足は大きく指の先まで水かき。指は前後とも5本 | 同じ | Mammalian Species 120（Gemini の調べ・未確認） |
 * | 頭 | 頭骨長 120〜148 mm、目・耳・鼻孔は上寄り、耳長 23〜29 mm | 頭（皮と毛を含む）16 cm | 同上（Gemini の調べ・未確認） |
 * | 色 | 赤褐色〜黒褐色の毛。耳・足・尾は暗い | 同じ | Animal Diversity Web |
 *
 * 推定（数値の出典なし）：胴の断面、関節の高さ、筋肉の太さ、頭の断面、指の長さ、尾の輪郭。
 */
import { ball, group, loft, muscle, smax, smin } from './field.mjs';
import { R, face, headFrame, legSize, paw, sizeNear, whisker } from './kit.mjs';

const J = {
  shoulder: [0.17, 0.14, 0.072], elbow: [0.14, 0.085, 0.092], wrist: [0.18, 0.032, 0.09],
  iliac: [-0.09, 0.2, 0.065], hip: [-0.13, 0.165, 0.09], knee: [-0.055, 0.1, 0.122], heel: [-0.15, 0.04, 0.12],
};
const up = (p, dx, dy, dz = 0) => [p[0] + dx, p[1] + dy, p[2] + dz];

/** 胴：腰が高く丸い。行 = [x, 背の線, 腹の線, 半幅, いちばん広い高さ, 角ばり] */
const trunk = loft([
  [-0.268, 0.085, 0.065, 0.008, 0.075, 2], [-0.255, 0.13, 0.04, 0.05, 0.08, 2], [-0.215, 0.2, 0.035, 0.098, 0.095, 2.1], [-0.14, 0.268, 0.038, 0.138, 0.12, 2.2],
  [-0.05, 0.285, 0.04, 0.142, 0.13, 2.2], [0.06, 0.262, 0.045, 0.13, 0.128, 2.2], [0.15, 0.242, 0.054, 0.117, 0.13, 2.1], [0.23, 0.228, 0.072, 0.096, 0.14, 2], [0.29, 0.206, 0.102, 0.055, 0.152, 2],
]);
const neck = muscle([0.21, 0.152, 0], [0.345, 0.163, 0], 0.083, 0.064, { flat: 0.92 });
const tailRoot = muscle([-0.2, 0.105, 0], [-0.268, 0.06, 0], 0.062, 0.022, { flat: 0.55 });
const fore = group([
  [muscle(J.shoulder, J.elbow, 0.042, 0.031)],
  [muscle(J.elbow, J.wrist, 0.031, 0.02), 0.025],
]);
const hind = group([
  [muscle(J.iliac, J.hip, 0.06, 0.07, { flat: 0.85 })],
  [muscle(J.hip, J.knee, 0.066, 0.038, { belly: 0.008 }), 0.04],
  [muscle(J.knee, J.heel, 0.036, 0.024), 0.03],
]);
const foreFoot = paw({ at: [0.19, 0.09], yaw: -6, ankle: up(J.wrist, 0, -0.008), palm: [0.032, 0.015, 0.022], toes: [[0.042, -0.025, 0.0062], [0.056, -0.012, 0.0068], [0.059, 0.002, 0.0068], [0.054, 0.017, 0.0064], [0.04, 0.029, 0.0058]], claw: { len: 0.012, r: 0.0036 }, digits: R.WEB, y: 0 });
const hindFoot = paw({ at: [-0.145, 0.124], yaw: -16, ankle: up(J.heel, 0, -0.022), palm: [0.072, 0.017, 0.03], toes: [[0.105, -0.043, 0.0068], [0.135, -0.022, 0.0075], [0.143, 0.004, 0.0075], [0.13, 0.031, 0.0072], [0.097, 0.054, 0.0068]], claw: { len: 0.013, r: 0.0042 }, digits: R.WEB, web: { reach: 0.96, dip: 0.12 } });

/** 頭（cm）。ずんぐりして鼻づらが鈍い */
const CM = 1 / 110;
const H = headFrame([0.34, 0.152], -4, CM);
const skull = loft([
  [0, 6.2, -5, 5.4, 0.8, 2], [4, 7.9, -5.6, 6.5, 1.8, 2.2], [8, 7.6, -4.8, 5.8, 2, 2.3], [11, 6.6, -3.2, 4.4, 1.8, 2.5],
  [13.8, 5.8, -2.3, 3.7, 1.7, 2.8], [15.6, 4.9, -1.2, 3.0, 1.7, 2.6], [16.7, 3.6, 0.2, 2.0, 1.8, 2.2],
]);
const jaw = loft([[3, 0, -6.4, 4.6, -3, 2], [8, -0.4, -5.6, 3.7, -2.6, 2], [12, -0.6, -4, 2.8, -2.1, 2.1], [14.3, -1.2, -2.9, 1.5, -2, 2]]);
const brow = ball([8.2, 5.8, 3.6], [1.8, 0.9, 1.4]); const socket = ball([10.2, 5.2, 5.1], [0.95, 0.75, 0.9]);
const head = (x, y, z) => {
  const [u, v, w] = H.local(x, y, z);
  return smax(smin(smin(skull(u, v, w), jaw(u, v, w), 1), brow(u, v, w), 1), -socket(u, v, w), 0.7) * CM;
};
const EAR = [3.4, 8.4, 4.6];
const earAt = (p, r) => ball(H.toBody(p), r.map((k) => k * CM), { pitch: 12, yaw: 20 });
const earOut = earAt(EAR, [0.95, 1.75, 1.5]);
const earIn = earAt([EAR[0] + 0.95, EAR[1] + 0.2, EAR[2] + 0.2], [0.6, 1.15, 0.95]);

const body = (x, y, z) => smin(smin(trunk(x, y, z), neck(x, y, z), 0.04), tailRoot(x, y, z), 0.03);
const foreLimb = (x, y, z) => smin(fore(x, y, z), foreFoot.d(x, y, z), 0.012);
const hindLimb = (x, y, z) => smin(hind(x, y, z), hindFoot.d(x, y, z), 0.014);
const whole = (x, y, zz) => {
  const z = Math.abs(zz);
  let d = smin(smin(body(x, y, z), foreLimb(x, y, z), 0.035), hindLimb(x, y, z), 0.035);
  d = smin(d, head(x, y, z), 0.028);
  d = smin(d, smax(earOut(x, y, z), -earIn(x, y, z), 0.004), 0.006);
  return smax(d, -y, 0.004);
};

/** 扁平な尾：行 = [x, 中心の高さ, 半幅, 半分の厚さ]。左半分を作る */
const TAIL = [[-0.245, 0.075, 0.03, 0.017], [-0.285, 0.05, 0.043, 0.012], [-0.325, 0.032, 0.058, 0.01], [-0.37, 0.022, 0.066, 0.009], [-0.415, 0.017, 0.066, 0.008], [-0.455, 0.015, 0.055, 0.007], [-0.485, 0.014, 0.036, 0.006], [-0.502, 0.014, 0.006, 0.004]];
function tail(add) {
  const COL = [0, 0.4, 0.75, 1];
  const P = (i, j, s) => { const [x, y, wide, th] = TAIL[i]; const w = COL[j]; return [x, y + s * th * (j === 3 ? 0.15 : 1 - w * w * 0.45), wide * w]; };
  for (let i = 0; i < TAIL.length - 1; i++) for (let j = 0; j < 3; j++) for (const s of [1, -1]) {
    const role = (i + j) % 2 ? R.TAIL2 : R.TAIL;
    face(add, P(i, j, s), P(i + 1, j, s), P(i + 1, j + 1, s), [0, s, 0], role);
    face(add, P(i, j, s), P(i + 1, j + 1, s), P(i, j + 1, s), [0, s, 0], role);
  }
  for (let i = 0; i < TAIL.length - 1; i++) { // ふち
    face(add, P(i, 3, 1), P(i + 1, 3, 1), P(i + 1, 3, -1), [0, 0, 1], R.TAIL);
    face(add, P(i, 3, 1), P(i + 1, 3, -1), P(i, 3, -1), [0, 0, 1], R.TAIL);
  }
}

export default {
  id: 'amerikabiibaa',
  field: whole,
  trunk: body,
  box: [[-0.29, -0.015, 0], [0.52, 0.31, 0.2]],
  step: 0.0075,
  remesh: { safe: 12, calm: 0 },
  limbReach: 0.075,
  limbFree: 0.035,
  size: legSize(sizeNear(0.046, [
    [H.toBody([15, 1, 1]), 0.035, 0.13, 0.016], [H.toBody([10, 4.5, 4.5]), 0.01, 0.04, 0.0085], [H.toBody(EAR), 0.018, 0.055, 0.009],
    [[0.2, 0.01, 0.09], 0.04, 0.1, 0.015], [[-0.11, 0.01, 0.125], 0.06, 0.13, 0.017],
  ]), 0.016, 0.03, 0.2),
  limbs: [{ d: foreLimb, front: true, top: 0.13, low: 0.03 }, { d: hindLimb, front: false, top: 0.16, low: 0.035 }],
  claws: [...foreFoot.claws, ...hindFoot.claws],
  face: {
    ...H, eye: { from: [20, 9, 16], to: [10.1, 5.1, 4.2], r: 0.62 },
    lips: { turn: [13.5, [[0, -0.5], [28, -0.6], [55, -0.9]]], side: [[13.2, -1.0], [11.8, -1.5]] },
  },
  parts({ add, hit }) {
    foreFoot.webs(add);
    hindFoot.webs(add);
    tail(add);
    // 鼻先の黒っぽい鼻鏡
    const n = (u, v, w) => { const p = hit(H.toBody([u + 14, v + 4, w]), H.turn([-2, -0.55, 0])); return [p[0] + 0.0022, p[1] + 0.0012, p[2]]; };
    const pad = [n(16, 3.4, 0), n(16, 3.7, 1.1), n(16, 2.9, 1.7), n(16.4, 1.9, 1.0), n(16.5, 1.6, 0)];
    pad[0][2] = 0; pad[4][2] = 0;
    add(pad, [[0, 1, 3], [1, 2, 3], [0, 3, 4]], R.BLACK);
    // 橙色の切歯（上の2本と、下あごの先）
    const t = (u, v, w) => H.toBody([u, v, w]);
    face(add, t(16.45, 0.4, 0.05), t(16.3, 0.4, 0.8), t(16.55, -1.5, 0.7), H.turn([1, 0, 0]), R.TOOTH);
    face(add, t(16.45, 0.4, 0.05), t(16.55, -1.5, 0.7), t(16.65, -1.55, 0.05), H.turn([1, 0, 0]), R.TOOTH);
    for (const [v, w, dy, dz] of [[2.4, 3, 0.004, 0.05], [1.4, 3.2, -0.008, 0.052], [0.5, 2.8, -0.018, 0.045]]) {
      const a = hit(H.toBody([14.2, v, 14]), [0, 0, -1]);
      whisker(add, a, [a[0] - 0.012, a[1] + dy, a[2] + dz], 0.0011);
    }
  },
  view: { at: [0, 0.14, 0], head: [9, 1, 0], zoom: 1.0, headZoom: 0.72 },
  preview: [[132, 84, 52], [40, 32, 28], [20, 17, 16], [240, 240, 240], [50, 38, 30], [70, 56, 48], [66, 60, 58], [88, 80, 76], [216, 128, 36], [60, 60, 70], [120, 100, 100], [190, 170, 150], [60, 50, 40], [90, 90, 100]],
};
