/**
 * カモノハシ Ornithorhynchus anatinus の骨格と筋肉（左半身）。単位は全長 1（くちばしの先から尾の先まで約 50 cm）、足の裏が y=0、+X が頭。参照なし型。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 大きさ | 全長 オス約 50 cm・メス約 43 cm、体重 0.9〜1.7 kg | 全長 50 cm（オス） | Wikipedia 英語版（Platypus） |
 * | くちばし | カモのような形で、柔らかい皮に覆われる。鼻孔は先のほう。長さ 約 5〜7 cm・幅 3〜5 cm | 別の網目。長さ 7 cm・幅 4.7 cm、付け根に前の板 | 同上／寸法は Mammalian Species 585（Gemini の調べ・未確認） |
 * | 尾 | ビーバーのように幅広く扁平で、うろこでなく毛がある | 別の網目（幅 8 cm・厚さ 1.6〜0.5 cm） | Wikipedia（幅と厚さは推定） |
 * | 脚 | 短く、体の横へ張り出す | 肘と膝を横へ | 同上 |
 * | 水かき | 前足のほうが大きい（指の先より外まで広がる）。歩くときは折りたたむ | 前は指より先、後ろは指の根元寄り | 同上／Australian Museum（Gemini の調べ・未確認） |
 * | 目と耳 | くちばしのすぐ後ろの溝にあり、潜るときは閉じる。耳たぶはない | 小さな目だけ。耳は付けない | Wikipedia |
 * | 毛 | 短く密な茶色。腹は淡い。目のそばに淡い斑 | 背は焦げ茶、腹は灰色がかったクリーム | 同上／斑は Australian Museum（Gemini の調べ・未確認） |
 * | けづめ | オスの後ろ足に毒のけづめ | 小さな淡色のとげ | Wikipedia |
 *
 * 推定（数値の出典なし）：胴の断面、関節の高さ、筋肉の太さ、頭の断面、指の長さ、くちばしと尾の輪郭。
 */
import { group, loft, muscle, smax, smin } from './field.mjs';
import { R, face, headFrame, legSize, paw, sizeNear } from './kit.mjs';

const J = {
  shoulder: [0.14, 0.085, 0.082], elbow: [0.13, 0.055, 0.132], wrist: [0.165, 0.024, 0.148],
  hip: [-0.13, 0.09, 0.08], knee: [-0.11, 0.056, 0.132], heel: [-0.172, 0.022, 0.136],
};
const up = (p, dx, dy, dz = 0) => [p[0] + dx, p[1] + dy, p[2] + dz];

/** 胴：低く、横に少し広い。行 = [x, 背の線, 腹の線, 半幅, いちばん広い高さ, 角ばり] */
const trunk = loft([
  [-0.275, 0.085, 0.055, 0.012, 0.068, 2], [-0.25, 0.122, 0.04, 0.056, 0.074, 2.1], [-0.19, 0.16, 0.03, 0.094, 0.084, 2.2], [-0.09, 0.184, 0.024, 0.116, 0.088, 2.2],
  [0.02, 0.188, 0.024, 0.118, 0.09, 2.2], [0.11, 0.176, 0.028, 0.108, 0.092, 2.2], [0.19, 0.16, 0.038, 0.09, 0.094, 2.1], [0.26, 0.15, 0.052, 0.072, 0.096, 2], [0.31, 0.135, 0.07, 0.035, 0.1, 2],
]);
const fore = group([[muscle(J.shoulder, J.elbow, 0.036, 0.026)], [muscle(J.elbow, J.wrist, 0.026, 0.017), 0.022]]);
const hind = group([[muscle(J.hip, J.knee, 0.042, 0.027)], [muscle(J.knee, J.heel, 0.027, 0.017), 0.022]]);
const foreFoot = paw({ at: [0.17, 0.152], yaw: -38, ankle: up(J.wrist, 0, -0.008), palm: [0.034, 0.012, 0.022], toes: [[0.048, -0.034, 0.0052], [0.063, -0.018, 0.0056], [0.068, 0.001, 0.0058], [0.063, 0.021, 0.0056], [0.047, 0.038, 0.0052]], claw: { len: 0.009, r: 0.0032 }, digits: R.WEB, web: { reach: 1.3, dip: 0.08 } });
const hindFoot = paw({ at: [-0.178, 0.14], yaw: -62, ankle: up(J.heel, 0, -0.008), palm: [0.03, 0.012, 0.018], toes: [[0.04, -0.028, 0.0048], [0.054, -0.015, 0.0052], [0.058, 0.001, 0.0054], [0.053, 0.017, 0.0052], [0.04, 0.03, 0.0048]], claw: { len: 0.012, r: 0.0032 }, digits: R.WEB, web: { reach: 0.92, dip: 0.2 } });

/** 頭（cm）。小さく、くちばしへ向かって低くなる */
const CM = 0.02;
const H = headFrame([0.242, 0.097], -3, CM);
const skull = loft([[0, 2.9, -2.3, 3.4, 0, 2], [2.4, 2.75, -2.05, 3.0, 0, 2.2], [4.4, 2.3, -1.6, 2.4, 0, 2.3], [5.8, 1.75, -1.15, 1.95, 0, 2.4], [6.8, 1.1, -0.75, 1.55, 0, 2.2]]);
const head = (x, y, z) => { const [u, v, w] = H.local(x, y, z); return skull(u, v, w) * CM; };

const body = trunk;
const foreLimb = (x, y, z) => smin(fore(x, y, z), foreFoot.d(x, y, z), 0.01);
const hindLimb = (x, y, z) => smin(hind(x, y, z), hindFoot.d(x, y, z), 0.01);
const whole = (x, y, zz) => {
  const z = Math.abs(zz);
  let d = smin(smin(body(x, y, z), foreLimb(x, y, z), 0.026), hindLimb(x, y, z), 0.026);
  d = smin(d, head(x, y, z), 0.022);
  return smax(d, -y, 0.004);
};

const sub = (a, b) => a.map((v, i) => v - b[i]);
/** 輪切りを並べた薄い部品：行 = [長さの位置, 半幅, 上, 下]。上・下・ふちの面を左半分だけ作る */
function slab(add, rows, at, roles, cols = [0, 0.5, 0.85, 1]) {
  const P = (i, j, s) => { const [u, wide, top, low] = rows[i]; const mid = (top + low) / 2; const k = 1 - cols[j] ** 3 * 0.8; return at(u, mid + (s > 0 ? top - mid : low - mid) * k, wide * cols[j]); };
  const n = cols.length - 1;
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < n; j++) for (const s of [1, -1]) {
      face(add, P(i, j, s), P(i + 1, j, s), P(i + 1, j + 1, s), [0, s, 0], roles(s, i, j));
      face(add, P(i, j, s), P(i + 1, j + 1, s), P(i, j + 1, s), [0, s, 0], roles(s, i, j));
    }
    face(add, P(i, n, 1), P(i + 1, n, 1), P(i + 1, n, -1), [0, 0, 1], roles(0, i, n));
    face(add, P(i, n, 1), P(i + 1, n, -1), P(i, n, -1), [0, 0, 1], roles(0, i, n));
  }
  for (const [i, o] of [[0, 1], [rows.length - 1, rows.length - 2]]) for (let j = 0; j < n; j++) { // 両端をふさぐ
    const out = sub(P(i, j, 1), P(o, j, 1));
    face(add, P(i, j, 1), P(i, j + 1, 1), P(i, j + 1, -1), out, roles(0, i, j));
    face(add, P(i, j, 1), P(i, j + 1, -1), P(i, j, -1), out, roles(0, i, j));
  }
}
/** くちばし（cm）：付け根が細く、先が丸く広がる */
const BILL = [[5.6, 1.65, 1.5, -1.05], [6.8, 1.75, 1.0, -0.8], [8.3, 1.85, 0.68, -0.6], [10, 2.15, 0.55, -0.52], [11.4, 2.38, 0.48, -0.48], [12.5, 2.2, 0.4, -0.42], [13.2, 1.55, 0.28, -0.34], [13.5, 0.5, 0.15, -0.22]];
/** 尾（体の長さ 1）：行 = [x, 半幅, 上の高さ, 下の高さ] */
const TAIL = [[-0.235, 0.05, 0.125, 0.045], [-0.29, 0.07, 0.098, 0.032], [-0.345, 0.082, 0.072, 0.022], [-0.4, 0.083, 0.055, 0.017], [-0.45, 0.07, 0.042, 0.015], [-0.482, 0.048, 0.034, 0.015], [-0.5, 0.01, 0.028, 0.017]];

export default {
  id: 'kamonohashi',
  field: whole,
  trunk: body,
  box: [[-0.3, -0.015, 0], [0.4, 0.22, 0.2]],
  step: 0.0075,
  remesh: { safe: 12, calm: 0 },
  limbReach: 0.08,
  limbFree: 0.028,
  size: legSize(sizeNear(0.04, [
    [H.toBody([5, 0.5, 2]), 0.03, 0.11, 0.015], [H.toBody([4.2, 1.6, 2.4]), 0.012, 0.045, 0.01],
    [[0.17, 0.01, 0.14], 0.03, 0.09, 0.016], [[-0.17, 0.01, 0.14], 0.03, 0.09, 0.016],
  ]), 0.016, 0.02, 0.22),
  limbs: [{ d: foreLimb, front: true, top: 0.09, low: 0.015 }, { d: hindLimb, front: false, top: 0.09, low: 0.015 }],
  claws: [...foreFoot.claws, ...hindFoot.claws, { a: up(J.heel, -0.004, 0.006, -0.006), b: up(J.heel, -0.034, 0.012, -0.022), r: 0.0055, role: R.CLAW }],
  face: { ...H, eye: { from: [9, 5, 14], to: [4.3, 1.45, 2.4], r: 0.34 } },
  parts({ add }) {
    foreFoot.webs(add);
    hindFoot.webs(add);
    slab(add, BILL, (u, v, w) => H.toBody([u, v, w]), (s) => (s > 0 ? R.BILL : s < 0 ? R.BILL_LOW : R.BILL_EDGE));
    // 付け根の前の板（頭の毛にかぶさる）
    slab(add, [[4.6, 0.6, 2.32, 2.05], [5.6, 2.0, 1.95, 1.45], [6.7, 1.9, 1.28, 0.9]], (u, v, w) => H.toBody([u, v, w]), () => R.BILL_EDGE, [0, 0.55, 1]);
    slab(add, TAIL, (x, y, z) => [x, y, z], (s, i) => (s < 0 ? R.TAIL2 : R.TAIL), [0, 0.55, 0.85, 1]);
    // 鼻孔（くちばしの先の上）
    const t = (u, v, w) => H.toBody([u, v, w]);
    face(add, t(12.0, 0.5, 0.35), t(12.7, 0.45, 0.65), t(11.9, 0.52, 0.85), [0, 1, 0], R.BLACK);
  },
  view: { at: [0, 0.09, 0], head: [8, 0, 0], zoom: 0.95, headZoom: 0.62 },
  preview: [[92, 62, 44], [30, 26, 26], [20, 17, 16], [240, 240, 240], [44, 34, 30], [86, 68, 58], [78, 54, 40], [110, 88, 70], [216, 128, 36], [78, 76, 82], [160, 130, 122], [190, 170, 150], [206, 190, 160], [64, 62, 68]],
};
