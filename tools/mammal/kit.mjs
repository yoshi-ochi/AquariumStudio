/**
 * 四足の哺乳類を作る道具 5：小型の種で共有する部品（頭の座標・指と水かき・ひげ・薄い板・三角形の大きさ）。
 * 使うのは kapibara・beaver・kamonohashi・kotsumekawauso の定義（<id>.mjs）。部品は左半分（z ≧ 0）だけを作る。
 */
import { ball, group, muscle } from './field.mjs';

/** parts で付ける面の役（色は src/expedition/creatureSoftAmphiMammal.js） */
export const R = { BLACK: 1, WEB: 5, TAIL: 6, TAIL2: 7, TOOTH: 8, BILL: 9, BILL_LOW: 10, WHISKER: 11, CLAW: 12, BILL_EDGE: 13 };

const rad = (d) => (d * Math.PI) / 180;
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

/** 三角形を、向き want（外向きにしたい向き）にそろえて足す */
export function face(add, a, b, c, want, role) {
  add([a, b, c], [dot(cross(sub(b, a), sub(c, a)), want) < 0 ? [0, 2, 1] : [0, 1, 2]], role);
}

/** 頭の座標（cm）：u 後頭部から前、v 口の線から上、w 外。O 後頭部の位置、pitch 上下の向き（度。− でうつむき）、cm 1cm の長さ */
export function headFrame(O, pitch, cm) {
  const [c, s] = [Math.cos(rad(pitch)), Math.sin(rad(pitch))];
  const toBody = ([u, v, w]) => [O[0] + (u * c - v * s) * cm, O[1] + (u * s + v * c) * cm, w * cm];
  const turn = ([u, v, w]) => [u * c - v * s, u * s + v * c, w];
  const local = (x, y, z) => { const [a, b] = [(x - O[0]) / cm, (y - O[1]) / cm]; return [a * c + b * s, -a * s + b * c, Math.abs(z) / cm]; };
  return { toBody, turn, local, cm, frame: [...O, pitch, cm] };
}

/**
 * 足と指。at [x, z]（足首の下の地面の点）、yaw + で先が内側、toes [[前へ, 外へ, 指の太さ]]（体の長さ 1）、palm [長さ, 高さ, 半幅]。
 * claw { len, r, role }、web { reach 指先までの割合（>1 で指より先）, dip 指のあいだのへこみ, role }
 * digits：指が格子より細い種は、指を立体に混ぜず、爪と同じ細いとげ（色は digits の役）で付ける
 */
export function paw({ at, yaw = 0, toes, palm, ankle = null, claw = null, web = null, digits = null, y = 0, k = 0.007 }) {
  const [c, s] = [Math.cos(rad(yaw)), Math.sin(rad(yaw))];
  const P = (f, h, o) => [at[0] + f * c + o * s, y + h, at[1] - f * s + o * c];
  const [len, ht, wide] = palm;
  const base = P(0, ht * 0.9, 0);
  const d = group([
    [muscle(ankle ?? P(0, ht * 1.2, 0), P(len * 0.6, ht * 0.8, 0), wide * 0.72, wide * 0.62)],
    [ball(P(len * 0.55, ht * 0.75, 0), [len * 0.6, ht * 0.75, wide], { yaw: -yaw }), 0.02],
    ...(digits === null ? toes.map(([f, o, r]) => [muscle(P(len * 0.55, r * 1.2, o * 0.45), P(f, r * 0.95, o), r * 1.15, r), k]) : []),
  ]);
  const spikes = digits === null ? [] : toes.map(([f, o, r]) => ({ a: P(len * 0.5, Math.max(r * 1.2, ht * 0.6), o * 0.4), b: P(f, r * 0.7, o), r: r * 1.15, role: digits }));
  // とがった指（digits）は先が細いので、爪の付け根を指の中（先から 2.2r 手前）に埋める。先端から始めると、爪だけが浮く
  const back = digits === null ? 0.4 : -2.2;
  const claws = claw ? toes.map(([f, o, r]) => { const u = Math.hypot(f - len * 0.55, o * 0.55) || 1; const [df, dz] = [(f - len * 0.55) / u, (o * 0.55) / u]; return { a: P(f + df * r * back, r * (digits === null ? 1.25 : 1.4), o + dz * r * back), b: P(f + df * (r + claw.len), r * 0.25, o + dz * (r + claw.len)), r: claw.r, role: claw.role, bow: digits === null ? 0.0045 : 0.0016 }; }) : [];
  const webs = (add) => {
    if (!web) return;
    const tip = toes.map(([f, o, r]) => P(len * 0.45 + (f - len * 0.45) * web.reach, Math.max(0.003, r * (web.reach > 1 ? 0.45 : 1.05)), o * web.reach));
    const root = [base[0], y + toes[1][2] * 1.3, base[2]];
    for (let i = 0; i < tip.length - 1; i++) {
      const mid = tip[i].map((v, j) => (v + tip[i + 1][j]) / 2 + (root[j] - (v + tip[i + 1][j]) / 2) * web.dip);
      for (const s of [1, -1]) { // 表と裏
        const [a, m, b] = [root, mid, tip[i + 1]].map((p) => [p[0], p[1] - (s < 0 ? 0.0015 : 0), p[2]]); const t = [tip[i][0], tip[i][1] - (s < 0 ? 0.0015 : 0), tip[i][2]];
        face(add, a, t, m, [0, s, 0], web.role ?? R.WEB);
        face(add, a, m, b, [0, s, 0], web.role ?? R.WEB);
      }
    }
  };
  return { d, claws: [...spikes, ...claws], webs };
}

/** ひげ：根元 a から先 b へ細くなる三角 */
export function whisker(add, a, b, w = 0.0016, role = R.WHISKER) {
  face(add, [a[0], a[1] + w, a[2]], [a[0], a[1] - w, a[2]], b, [0, 0, 1], role);
}

/** 三角形の辺の長さ：base から、点のまわり（[中心, 内の半径, 外の半径, 細かい値]）ほど細かく */
export const sizeNear = (base, list) => (p) => list.reduce((s, [c, r0, r1, a]) => Math.min(s, a + (base - a) * Math.min(1, Math.max(0, (Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r0) / (r1 - r0)))), base);
/** 脚の低い所は細かくする（粗いと、細い脚が縮んで消える）。low の高さで a、そこから上へ k ずつ粗くする */
export const legSize = (f, a = 0.02, low = 0.05, k = 0.16) => (p) => Math.min(f(p), a + k * Math.max(0, p[1] - low));
