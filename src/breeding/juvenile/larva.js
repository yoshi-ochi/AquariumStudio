import { Mesh, both, clamp, lerp, mix } from './kit.js';
import { FIN } from '../../expedition/finTag.js';

/**
 * 透きとおった浮遊期の魚（うなぎ系のレプトセファルス・ニザダイ類のアクロヌルス・変態前のヒラメとカレイ・アンコウ類の仔魚）。
 * 体とひれは透ける膜、目・背骨・腸・筋節の線・色素だけを透けない部品にする。位置は t（0 吻端 → 1 尾の付け根）と v（0 背 → 1 腹）。長さは全長1に対する比。
 *   body [[t, 上の高さ, 下の深さ, 半幅], …] / L 体長 / c [背, 体側, 腹] / op 体の透け具合 / fin ひれの色
 *   eye [t, v, 半径]・iris / myo [本数, 色, 折れの深さ, 始まり, 終わり] 筋節 / ek 目を置く深さ / bone 背骨の色 / gut [色, 太さ, 肛門の t] 腹の縁の腸 / sac [t, y, rx, ry, rz, 色] 内臓のかたまり
 *   D・A [t0, t1, 高さ]（背びれ・しりびれ） / C [長さ, 高さ, 0 丸い〜1 切れ込み] / P [t, v, 長さ, 幅, 開き] / rays [[t, dx, dy, 太さ, 色], …] 伸びた鰭条
 *   s [[t, v, 半径, 色], …] 色素 / inner [倍率, 色, 背の色] ふくらんだ皮の中の体（sk 色素を置く深さ） / trail [t, 長さ, 色] 体の外へ垂れる腸 / thread 尾の先の糸の長さ / bill くちばしの長さ
 */
export function larva(c, S) {
  const skin = new Mesh(); // 透ける
  const core = new Mesh(); // 透けない
  const L = S.L ?? 0.92;
  const x0 = 0.5 - (S.bill ?? 0);
  const X = (t) => x0 - t * L;
  const B = S.body;
  const size = (t) => {
    let i = 0;
    while (i < B.length - 2 && t > B[i + 1][0]) i++;
    const u = clamp((t - B[i][0]) / (B[i + 1][0] - B[i][0]));
    const [a, b, d, e] = [B[Math.max(0, i - 1)], B[i], B[i + 1], B[Math.min(B.length - 1, i + 2)]];
    return [1, 2, 3].map((q) => Math.max(0.0008, 0.5 * (2 * b[q] + (d[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * u * u + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * u ** 3)));
  };
  const at = (t, v, side = 1, k = 1) => {
    const [up, dn, w] = size(clamp(t));
    const y = Math.cos(v * Math.PI);
    return [X(t), y * (y > 0 ? up : dn) * k, side * Math.sin(v * Math.PI) * w * k];
  };
  const [back, side, belly] = S.c;
  const NC = S.cols ?? 34;
  const shell = (m, k, hex) => m.loft(Array.from({ length: NC + 1 }, (_, j) => Array.from({ length: 14 }, (__, i) => { const v = i / 7; return v <= 1 ? at(j / NC, v, 1, k) : at(j / NC, 2 - v, -1, k); })), hex);
  shell(skin, 1, (j, i) => { const v = i < 7 ? (i + 0.5) / 7 : 2 - (i + 0.5) / 7; return v < 0.5 ? mix(back, side, v * 2) : mix(side, belly, v * 2 - 1); });
  if (S.inner) shell(core, S.inner[0], S.inner[2] ? (j, i) => { const v = i < 7 ? (i + 0.5) / 7 : 2 - (i + 0.5) / 7; return mix(S.inner[2], S.inner[1], clamp(v * 2.2 - 0.6)); } : S.inner[1]);

  // ---- 透けて見える中身 ----
  if (S.bone) core.tube([0.1, 0.35, 0.6, 0.8, 0.985].map((t) => { const [up, dn] = size(t); return [X(t), (up - dn) * 0.35, 0]; }), [0.005, 0.0045, 0.004, 0.003, 0.0015], S.bone, { n: 4 });
  if (S.gut) { const ts = Array.from({ length: 12 }, (_, i) => lerp(0.07, S.gut[2], i / 11)); core.tube(ts.map((t) => [X(t), -size(t)[1] * 0.93, 0]), ts.map((t, i) => S.gut[1] * (i === 11 ? 0.4 : 1)), S.gut[0], { n: 4 }); }
  if (S.sac) core.ball([X(S.sac[0]), S.sac[1], 0], S.sac.slice(2, 5), S.sac[5], { n: 10, m: 7 });
  if (S.myo) {
    const [n, hex, lean, t0, t1] = S.myo;
    const V = [[0.1, 0], [0.3, 1], [0.5, 0.25], [0.7, 1], [0.9, 0]];
    for (let i = 0; i < n; i++) both((s) => {
      const t = lerp(t0, t1, i / (n - 1));
      const pt = (q, d) => at(t + V[q][1] * lean + d, V[q][0], s, 1.004);
      for (let q = 0; q < V.length - 1; q++) { const [a, b, d, e] = [pt(q, -0.0011), pt(q, 0.0011), pt(q + 1, -0.0011), pt(q + 1, 0.0011)]; const o = [a[0], (a[1] + d[1]) / 2, 0]; core.out(o, a, b, d, hex); core.out(o, b, e, d, hex); }
    });
  }
  for (const [t, v, r, hex] of S.s ?? []) both((s) => core.ball(at(t, v, s, S.sk ?? 0.97), [r, r, r * 0.35], hex, { n: 6, m: 3 }));
  both((s) => {
    const o = at(S.eye[0], S.eye[1], s, S.ek ?? 0.9);
    core.eye(o, [0.12, 0.05, s], S.eye[2], { iris: S.iris ?? 0xb4bcc0, pupil: 0x0c0e12, k: 0.68, sides: 10 });
  });
  const [mu, md] = size(0.05);
  core.tube([[X(0.004), (mu - md) * 0.4, 0], [X(S.eye[0] * 0.55), -size(S.eye[0] * 0.55)[1] * 0.55, 0], [X(S.eye[0] * 1.05), -size(S.eye[0])[1] * 0.62, 0]], [0.0018, 0.003, 0.0015], S.lip ?? 0x9aa6a8, { n: 3 });

  // ---- ひれ・糸 ----
  const fc = S.fin ?? side;
  const edge = ([t0, t1, h, lead = 0.12], v, sg, kind) => {
    const us = Array.from({ length: 15 }, (_, i) => i / 14);
    const a = us.map((u) => { const p = at(lerp(t0, t1, u), v); return [p[0], p[1] * 0.98, 0]; });
    skin.strip(a, a.map(([x, y], i) => { const k = Math.min(1, us[i] / lead + 0.05) * Math.min(1, (1 - us[i]) / 0.1 + 0.45); return [x - h * 0.35 * k, y + sg * h * k, 0]; }), fc, kind);
  };
  if (S.D) edge(S.D, 0, 1, FIN.DORSAL);
  if (S.A) edge(S.A, 1, -1, FIN.ANAL);
  if (S.C) {
    const [len, high, fork] = S.C;
    const [up, dn] = size(1);
    const us = Array.from({ length: 9 }, (_, i) => i / 4 - 1);
    skin.strip(us.map((u) => [X(1), u > 0 ? u * up : u * dn, 0]), us.map((u) => [X(1) - len * (fork ? 1 - fork * (1 - Math.abs(u)) : Math.sqrt(1 - u * u * 0.75)), u * high * 0.5, 0]), fc, FIN.CAUDAL);
  }
  if (S.P) both((s) => {
    const [t, v, len, wide, open] = S.P;
    const o = at(t, v, s, 0.98);
    const us = Array.from({ length: 7 }, (_, i) => i / 3 - 1);
    skin.strip(us.map((u) => [o[0], o[1] + u * wide * 0.16, o[2]]), us.map((u) => { const k = len * Math.sqrt(1 - u * u * 0.45); return [o[0] - k * Math.cos(open), o[1] + u * wide * 0.5, o[2] + s * k * Math.sin(open)]; }), S.pec ?? fc, FIN.PAIRED);
  });
  for (const [t, dx, dy, w, hex] of S.rays ?? []) { const o = at(t, dy > 0 ? 0 : 1); core.tube([[o[0], o[1] * 0.97, 0], [o[0] + dx * 0.4, o[1] + dy * 0.62, 0], [o[0] + dx, o[1] + dy, 0]], [w, w * 0.8, w * 0.35], hex, { n: 3 }); }
  if (S.trail) { const [t, len, hex] = S.trail; const o = at(t, 1); core.tube([0, 0.3, 0.65, 1].map((u) => [o[0] - u * len, o[1] * 0.9 - Math.sin(u * 2) * len * 0.16, 0]), [0.006, 0.005, 0.0042, 0.002], hex, { n: 4 }); }
  if (S.thread) core.tube([0, 0.5, 1].map((u) => [X(0.985) - u * S.thread, 0, 0]), [0.003, 0.002, 0.0008], S.bone ?? side, { n: 3 });
  if (S.bill) for (const sg of [1, -1]) core.tube([0, 0.5, 1].map((u) => [X(0.01) + u * S.bill, sg * (0.0025 + u * u * 0.006), 0]), [0.004, 0.0026, 0.001], S.lip ?? 0xb8c4c6, { n: 3 });
  return { parts: [core.build(), skin.build({ clear: true, opacity: S.op ?? 0.36 })], mode: 0, opacity: 1 };
}
