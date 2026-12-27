import * as THREE from 'three';
import { loft, mix, rod, smooth } from './creatureKit.js';
import { curve, finish, hash3 } from './creatureHerpKit.js';
import { Faces, V, line, onSurf, oval, zoned } from './creatureZone.js';
import { FIN, tagFin } from './finTag.js';
import { awaeLump } from './creatureSoftLumpAwae.js';
import { restPose } from './creatureSoftLumpRest.js';

/**
 * サクラダンゴウオ（Eumicrotremus uenoi）。画像登録型（2026-12-20、第36弾）：ユーザーの写真で顔の比を測り、ひれの数などは記載から作る。
 * 全長（口の先〜尾びれの先）を1、+X が頭、原点は体軸。s は口の先からの距離、角度は背の正中 0°〜腹の正中 180°。
 * 丸い体は1枚の皮（TOP・BOT・WID・BELL の表）。幅の広い頭と、正面から見える目と口は、横の輪郭から作る方式では出ないので組み立てで作る。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 背びれ | 棘 5〜7・軟条 7〜9 | 棘 6・軟条 8 | FishBase（Eumicrotremus uenoi。Lee ほか 2017 による） |
 * | 尻びれ | 軟条 6〜9 | 8 | 同上 |
 * | 体の表面 | とげのあるこぶも肉質の突起も無い（あっても弱い） | なめらか | 同上 |
 * | 下あご | 前の3つの孔に、ひげのような短い管 | 片側3本 | 同上 |
 * | 腹の吸盤 | 小さな突起がたくさん並ぶ | 円盤と縁の突起 24 個 | 同上 |
 * | 尾びれ | 標準体長の 19.5〜31.4% | 25% | 同上 |
 * | 断面 | 円形 | 幅は高さのほぼ 1 倍 | 同上 |
 * | 目 | 小さく、下の縁が吻より高い。赤い個体では短い白い筋が放射状に出る | 同じ | 原記載（Kai, Ikeguchi & Nakabo in Lee ほか 2017、Plazi の本文 0534CF70FF90FFA6FF34FE19453AD8BB） |
 * | 目の間 | 広く、わずかにくぼむ | 同じ | 同上 |
 * | 鼻の孔 | 2対。前は長めの管、後ろは管が無いか短い | 同じ | 同上 |
 * | 口 | 端にあって広く、わずかに斜め | 幅は頭の幅の 0.55 倍 | 同上 |
 * | えら穴 | 短く、目の径よりずっと短い。えらぶたの端は小さく丸く、後ろ上を向く | 同じ | 同上 |
 * | 胸びれ | 短く、先は吸盤の後ろの端にふつう届かない | 先が吸盤の後ろの端のあたり | 同上 |
 * | 色 | 明るい緑〜暗い赤まで変わる。吸盤は白い | 桃色（和名に合わせた） | 同上 |
 * | 大きさ | 標準体長 2 cm まで | 全長 4 cm（種のデータ） | 同上 |
 *
 * 写真（reference/fish/サクラダンゴウオ/。git 管理外）から測った比：
 * - 正面の輪郭は裾が広く頭頂が狭い釣鐘形（高さの割合 0.2・0.4・0.6・0.8 で、幅は最大の 1・0.93・0.75・0.46 倍）。高さと幅はほぼ同じ
 * - 目の間隔は頭の幅の 0.52〜0.61 倍、高さは下から約 0.4。黒い目の径は高さの 0.04〜0.09 倍で、まわりを赤い斑の皮膚が囲む
 * - 口の幅は頭の幅の 0.54〜0.57 倍、上下のくちびるの厚さは高さの約 0.13 倍。角が下がる。下あごの厚さは高さの約 0.2 倍
 * - 横から見ると、吻の前面は高さの下半分がほぼ垂直で、そこから第1背びれまで急に上がる
 * 着底すると、尾を体の右へ丸め込む（creatureSoftLumpRest.js）。形の手直しはモデルエディター（npm run editor）で行い、保存したものが優先される
 * 推定：体長に対する体高、胸びれの条の数（片側 22）と広さ、吸盤の大きさ、桃色の濃さ。
 */
const X = (s) => 0.5 - s;
// s ごとの背の高さ・腹の高さ・いちばん広い所の半幅。吻の前面はほぼ垂直で、そこから背の高い所まで急に上がる
const TOP = curve([[0, 0.05], [0.03, 0.1], [0.07, 0.14], [0.12, 0.174], [0.18, 0.213], [0.25, 0.255], [0.31, 0.277], [0.36, 0.27], [0.42, 0.236], [0.5, 0.188], [0.57, 0.15], [0.64, 0.117], [0.71, 0.091], [0.765, 0.076], [0.8, 0.068]]);
const BOT = curve([[0, -0.208], [0.05, -0.226], [0.12, -0.235], [0.25, -0.24], [0.36, -0.234], [0.43, -0.215], [0.5, -0.184], [0.57, -0.149], [0.64, -0.115], [0.71, -0.089], [0.765, -0.074], [0.8, -0.066]]);
const WID = curve([[0, 0.122], [0.03, 0.166], [0.07, 0.211], [0.12, 0.239], [0.18, 0.249], [0.235, 0.244], [0.285, 0.226], [0.34, 0.237], [0.41, 0.214], [0.5, 0.17], [0.57, 0.135], [0.64, 0.098], [0.71, 0.066], [0.765, 0.036], [0.8, 0.012]]);
// 正面の輪郭：高さ（腹 0 → 背 1）ごとの幅の割合。裾が広く、頭頂が狭い釣鐘形（写真から測った）
const BELL = curve([[0, 0.96], [0.1, 0.975], [0.23, 1], [0.4, 0.93], [0.5, 0.855], [0.61, 0.785], [0.72, 0.675], [0.81, 0.565], [0.92, 0.44], [1, 0.35]]);
const round = (t) => (t >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)));
/** s の輪切り：{ t 背, b 腹, w(y) 高さ y の半幅 } */
function cut(s) {
  const f = s >= 0.07 ? 1 : (1 - (1 - Math.max(0, s) / 0.07) ** 2.8) ** (1 / 2.8); // 前面は角を丸めた平らな面
  const t = -0.08 + (TOP(s) + 0.08) * f;
  const b = -0.08 + (BOT(s) + 0.08) * f;
  const k = smooth(0.66, 0.4, s); // 尾へ向かって、だ円の断面に変わる
  const W = WID(s) * f;
  const half = Math.max(1e-5, (t - b) / 2);
  return { t, b, w: (y) => {
    const e = Math.sqrt(Math.max(0, 1 - ((y - b) / half - 1) ** 2));
    return W * (k * BELL((y + 0.235) / 0.512) * round((t - y) / Math.min(0.075, half)) * round((y - b) / Math.min(0.062, half)) + (1 - k) * e);
  } };
}
const yAt = (c, deg) => (c.t + c.b) / 2 + ((c.t - c.b) / 2) * Math.cos((deg * Math.PI) / 180);
const degAt = (c, y) => (Math.acos(Math.min(1, Math.max(-1, (2 * y - c.t - c.b) / (c.t - c.b)))) * 180) / Math.PI;
/** 正面から見た位置 (y, z) の、面の前後の位置 s */
function depth(y, z) {
  let [a, b] = [0, 0.3];
  for (let i = 0; i < 22; i++) {
    const m = (a + b) / 2;
    const c = cut(m);
    if (y < c.t && y > c.b && Math.abs(z) <= c.w(y)) b = m;
    else a = m;
  }
  return b;
}
const EYE = V(X(depth(-0.012, 0.143)), -0.012, 0.143); // 間隔は頭の幅の 0.59 倍、高さは下から 0.43
const MOUTH = { y: -0.14, w: 0.136 }; // くちびるの合わせ目の高さと、口の角までの幅（頭の幅の 0.55 倍）
/** 顔の肉の盛り上がり：目のまわりの丘・口のまわり・下あごの角。吻とくちびるの間には浅い溝 */
function shape(q) {
  if (q.x < X(0.3)) return q;
  const z = Math.abs(q.z);
  const side = Math.sign(q.z);
  const g = (a, b, c, ra, rb, rc) => Math.exp(-(((q.x - a) / ra) ** 2) - ((q.y - b) / rb) ** 2 - ((z - c) / rc) ** 2);
  const e = g(EYE.x, EYE.y, EYE.z, 0.055, 0.055, 0.055);
  const jaw = g(X(0.09), -0.165, 0.215, 0.07, 0.05, 0.06);
  const front = smooth(X(0.1), X(0.03), q.x);
  const lip = front * Math.exp(-(((q.y - MOUTH.y) / 0.05) ** 2) - (z / 0.15) ** 4);
  const dent = front * Math.exp(-(((q.y + 0.075) / 0.028) ** 2) - (z / 0.12) ** 4);
  return q.add(V(e * 0.011 + lip * 0.018 - dent * 0.005, 0, side * (e * 0.009 + jaw * 0.01)));
}
const S = (x, deg, side = 1) => {
  const c = cut(0.5 - x);
  const y = yAt(c, deg);
  const k = 1 + 0.03 * Math.sin(x * 33 + deg * 0.06) * smooth(0.22, 0.34, 0.5 - x) * smooth(0.62, 0.48, 0.5 - x); // 胴のゆるいこぶ
  return shape(V(x, y * k, side * c.w(y) * k));
};
const US = [0.0003, 0.0025, 0.007, 0.014, 0.025, 0.04, 0.06, 0.085, 0.115, 0.15, 0.19, 0.235, 0.285, 0.34, 0.4, 0.47, 0.55, 0.63, 0.71, 0.8].map(X);
/** 正面から見た位置 (y, z) の、顔の面の上の点と前向きの法線 */
function face(y, z, lift = 0) {
  const at = (u, v) => shape(V(X(depth(u, v)), u, v));
  const n = at(y + 0.008, z).sub(at(y - 0.008, z)).cross(at(y, z + 0.008).sub(at(y, z - 0.008))).normalize();
  if (n.x < 0) n.negate();
  return { p: at(y, z).addScaledVector(n, lift), n };
}
const BACK = (x) => TOP(0.5 - x);
const BELLY = (x) => BOT(0.5 - x);

/**
 * 条のあるひれ：付け根の点列 base から先の点列 tips へ。先は条の所が少し出て、間の膜がへこむ。
 * 表と裏の2枚を厚み t で重ねる。hex(i, outer) → 条の間 i の色
 */
function rayFin(base, tips, n, t, hex, bulge = null) {
  const f = new Faces();
  const along = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
  const A = [];
  for (let i = 0; i <= n * 2; i++) {
    const u = i / (n * 2);
    const a = along(base, u);
    const b = along(tips, u).sub(a).multiplyScalar(i % 2 ? 0.93 : 1).add(a);
    const m = a.clone().lerp(b, 0.55);
    if (bulge) m.add(V(...bulge));
    A.push([a, m, b]);
  }
  const nrm = A[n][0].clone().sub(A[0][0]).cross(A[0][2].clone().sub(A[0][0])).normalize();
  for (const s of [1, -1]) {
    const off = nrm.clone().multiplyScalar(s * t);
    const L = A.map(([a, m, b]) => [a.clone().add(off), m.clone().addScaledVector(off, 0.6), b]);
    for (let i = 0; i < L.length - 1; i++) for (let r = 0; r < 2; r++) {
      f.tri(L[i][r], L[i + 1][r], L[i][r + 1], hex(i, r), off);
      f.tri(L[i + 1][r], L[i + 1][r + 1], L[i][r + 1], hex(i, r), off);
    }
  }
  return f.build(true);
}

/** 吻の平らな前面では、体の軸からの向きで面の表裏を決められない。前を向くようにそろえる */
function frontOut(g) {
  const P = g.attributes.position;
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < P.count; i += 3) {
    v.forEach((p, k) => p.fromBufferAttribute(P, i + k));
    if (Math.min(v[0].x, v[1].x, v[2].x) < X(0.055)) continue;
    const [a, b, c] = v;
    if (b.clone().sub(a).cross(c.clone().sub(a)).x >= 0) continue;
    P.setXYZ(i + 1, c.x, c.y, c.z);
    P.setXYZ(i + 2, b.x, b.y, b.z);
  }
  return g;
}

function dango(c, { solid }) {
  const { body: pink, belly, fin } = c.colors;
  const rose = mix(pink, 0xb8505c, 0.42);
  const pale = mix(belly, 0xf6efec, 0.75);
  const plum = mix(rose, 0x8c5a86, 0.5); // くちびると吻の、紫がかった濃い色
  const skin = (u, deg, h) => {
    const s = 0.5 - u;
    const t = Math.max(smooth(120 - 30 * smooth(0.3, 0.5, s), 165 - 35 * smooth(0.3, 0.5, s), deg) * smooth(0.04, 0.2, s), smooth(128, 156, deg) * smooth(0.01, 0.04, s)) * 0.8;
    const snout = Math.exp(-(((yAt(cut(s), deg) + 0.068) / 0.045) ** 2)) * smooth(0.06, 0.02, s); // 目と口の間は濃い
    const mot = Math.sin(s * 27 + deg * 0.06) * Math.cos(deg * 0.085 - s * 15); // 淡い雲のような濃淡
    const k = mix(mix(mix(pink, rose, 0.25 + Math.max(0, mot) * 0.45 + (h - 0.5) * 0.16), plum, snout * 0.7), pale, t + Math.max(0, -mot) * 0.14);
    return h > 0.9 ? mix(k, 0xffffff, 0.1) : k;
  };
  const core = [];
  /** 部品を足す。g は一緒に動く組の名前、role は役割（モデルエディターと着底の姿勢で使う。creatureSoftLumpRest.js） */
  const put = (g, role, part, more = {}) => {
    if (!part) return;
    part.userData.meta = { g, role, ...more };
    core.push(part);
  };
  put('body', 'body', frontOut(zoned(S, US, [{ n: 14, hex: skin }])));
  const web = mix(fin, 0xf4d8d4, 0.35);
  const rayHex = mix(fin, rose, 0.45);
  for (const s of [1, -1]) {
    // 目：小さい。赤い斑の皮膚の低い丘の先に、細い金の輪で縁取られた黒い目がはまる。前の外側を向く
    const { p } = face(EYE.y, EYE.z * s);
    const n = V(0.6, 0.1, s * 0.79).normalize();
    const e1 = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const e2 = V(-n.z * s, 0, n.x * s); // 後ろ向き
    const M = 14;
    const ring = (r, d) => Array.from({ length: M }, (_, i) => { const a = (i / M) * Math.PI * 2; return p.clone().addScaledVector(n, d).addScaledVector(e1, Math.sin(a) * r * 1.12).addScaledVector(e2, Math.cos(a) * r).toArray(); });
    const red = mix(0xd9583c, pink, 0.3);
    const speck = (j, i) => hash3(i * 1.7, j * 3.1, 0.4);
    const eye = (part) => put(`eye${s}`, 'eye', part, { center: p.toArray() }); // 着底で体がつぶれても、目の形は変えない
    eye(loft([ring(0.053, -0.013), ring(0.042, 0.0025), ring(0.0315, 0.01), ring(0.0255, 0.012)], (j, i) => (j === 0 ? mix(skin(X(0.08), 80, 0.5), red, 0.25 + speck(j, i) * 0.4) : mix(red, speck(j, i) > 0.6 ? 0xf6d6c4 : 0xb03a34, 0.15 + speck(i, j) * 0.35)), { capStart: false, capEnd: false }));
    eye(loft([ring(0.0258, 0.0105), ring(0.0228, 0.0142), ring(0.0202, 0.016), ring(0.0105, 0.0195), ring(0.004, 0.0205)], (j) => [0xd9602e, 0xe0a048, 0x0b0d0e, 0x13201f][j], { capStart: false }));
    eye(solid(new THREE.IcosahedronGeometry(0.004, 0), 0xf4f4f4, new THREE.Matrix4().setPosition(p.clone().addScaledVector(n, 0.0185).addScaledVector(e1, 0.009).addScaledVector(e2, -0.004))));
    // 目から後ろ上へのびる白い筋と、まわりの短い筋
    for (const [a, d0, d1, w] of [[38, 0.056, 0.125, 0.009], [-35, 0.056, 0.076, 0.006]]) {
      const at = (d) => {
        const q = p.clone().addScaledVector(e1, Math.sin((a * Math.PI) / 180) * d).addScaledVector(V(-0.9, 0, s * 0.43), Math.cos((a * Math.PI) / 180) * d);
        return [q.x, degAt(cut(0.5 - q.x), q.y)];
      };
      put(`streak${s}`, 'skin', line(S, [at(d0), at((d0 * 2 + d1) / 3), at((d0 + d1 * 2) / 3), at(d1)], [w * 0.5, w, w * 0.8, w * 0.3], { hex: mix(pale, pink, 0.25), side: s }));
    }
    // 鼻の管：目と口の間に2対。内側の前の管が長い
    for (const [y, z, r, l] of [[-0.078, 0.056, 0.0075, 0.02], [-0.055, 0.1, 0.0065, 0.008]]) {
      const id = `nose${l > 0.01 ? 'A' : 'B'}${s}`;
      const m = face(y, z * s, -0.004);
      const tip = m.p.clone().addScaledVector(m.n, l).add(V(0, l * 0.3, 0));
      put(id, 'rigid', rod(solid, r, r * 0.8, m.p.toArray(), tip.toArray(), mix(pink, plum, 0.45), 6));
      put(id, 'rigid', rod(solid, r * 0.5, r * 0.45, tip.toArray(), tip.clone().addScaledVector(tip.clone().sub(m.p).normalize(), 0.0006).toArray(), 0x6a2c48, 5));
    }
    // 下あごの縁に並ぶ、ひげのような白い管。ほほの下の1本は長く横へ出る
    for (const [y, z] of [[-0.207, 0.036], [-0.204, 0.092], [-0.192, 0.15]]) {
      const m = face(y, z * s, -0.005);
      put(`whisker${Math.round(z * 1000)}_${s}`, 'rigid', rod(solid, 0.0058, 0.003, m.p.toArray(), m.p.clone().addScaledVector(m.n, 0.016).add(V(0, -0.003, s * 0.005)).toArray(), mix(0xf3e6dc, pink, 0.25), 5));
    }
    const ch = onSurf(S, X(0.15), 112, s, -0.005);
    put(`whisker200_${s}`, 'rigid', rod(solid, 0.006, 0.0035, ch.p.toArray(), ch.p.clone().addScaledVector(ch.n, 0.028).toArray(), mix(0xf3e6dc, pink, 0.15), 5));
    // 皮膚の小さな白い粒
    for (let i = 0; i < 15; i++) {
      const [u, d] = [0.075 + 0.4 * hash3(i, 2.3, 0.7), 22 + 95 * hash3(i * 1.3, 5.1, 0.2)];
      if (u < 0.12 || Math.hypot((u - 0.07) * 4, (d - 85) / 60) < 0.5) continue; // 顔の前と目のまわりには置かない
      const k = 0.0045 + 0.003 * hash3(i, 0.4, 0.9);
      put(`dot${s}`, 'skin', oval(S, { u: X(u), deg: d, ru: k, rd: k * 230, hex: mix(pale, pink, 0.35), side: s, n: 5 }));
    }
    // えら穴：目の径よりずっと短い。えらぶたの端は小さく丸く、後ろ上を向く
    put(`gill${s}`, 'skin', line(S, [[X(0.222), 63], [X(0.238), 69], [X(0.24), 77], [X(0.23), 84]], [0.003, 0.0065, 0.006, 0.003], { hex: mix(rose, 0x7a3038, 0.45), side: s }));
  }
  // 口：厚い上下のくちびるが合わさる。幅が広く、角へ向かって下がる。下くちびるの下は厚いあご
  const lip = (dy, lift, rad, n, hex) => {
    const K = [-1, -0.92, -0.76, -0.54, -0.28, 0, 0.28, 0.54, 0.76, 0.92, 1];
    return loft(K.map((k) => {
      const e = Math.sqrt(Math.max(0, 1 - k ** 4)); // 角へ向かって細くなる
      const m = face(MOUTH.y - 0.024 * k * k + dy * (0.25 + 0.75 * e), k * MOUTH.w, lift * (0.4 + 0.6 * e));
      const up = V(0, 1, 0).addScaledVector(m.n, -m.n.y).normalize();
      const R = rad * (0.22 + 0.78 * e);
      return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return m.p.clone().addScaledVector(m.n, Math.cos(a) * R * 0.85).addScaledVector(up, Math.sin(a) * R).toArray(); });
    }), hex);
  };
  const lipHex = mix(mix(plum, 0x9a5c86, 0.3), pink, 0.15);
  put('mouth', 'skin', lip(0.0155, 0.0015, 0.018, 7, (j, i) => mix(lipHex, i < 4 ? pink : 0x7a3c60, i < 4 ? 0.12 + (j % 2) * 0.1 : 0.15)));
  put('mouth', 'skin', lip(-0.0155, 0, 0.0175, 7, (j, i) => mix(lipHex, pink, (i < 4 ? 0.2 : 0.36) + (j % 2) * 0.1)));
  put('mouth', 'skin', lip(0, 0.0085, 0.0045, 4, () => 0x431a30));
  // 腹の吸盤：左右の腹びれが変わった円盤。縁に小さな突起が並ぶ
  const dy = BELLY(X(0.24)) + 0.018;
  const disc = (r, y, k = 1) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return V(X(0.235) + Math.cos(a) * r * 1.08 * k, y, Math.sin(a) * r * k); });
  const cup = new Faces();
  const rings = [[0.1, dy + 0.03], [0.116, dy - 0.004], [0.113, dy - 0.02], [0.092, dy - 0.021], [0.074, dy - 0.009], [0.04, dy - 0.004]].map(([r, y]) => disc(r, y));
  const dHex = [mix(pale, pink, 0.4), mix(pale, 0xffffff, 0.2), mix(pale, 0xffffff, 0.35), mix(pale, rose, 0.25), mix(pale, rose, 0.1)];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < 24; i++) {
    const [a, b, d, e] = [rings[j][i], rings[j][(i + 1) % 24], rings[j + 1][i], rings[j + 1][(i + 1) % 24]];
    const out = j < 2 ? a.clone().sub(V(X(0.235), dy + 0.02, 0)) : V(0, -1, 0);
    cup.tri(a, b, d, dHex[j] ?? pale, out);
    cup.tri(b, e, d, i % 2 && j === 2 ? mix(dHex[2], rose, 0.3) : dHex[j] ?? pale, out);
  }
  for (let i = 0; i < 24; i++) cup.tri(rings[5][i], rings[5][(i + 1) % 24], V(X(0.235), dy - 0.003, 0), mix(pale, pink, 0.3), V(0, -1, 0));
  put('sucker', 'sucker', cup.build(true));

  const tone = (i, r) => mix(i % 4 < 2 ? web : mix(web, rayHex, 0.45), rayHex, r ? 0 : 0.35);
  const fins = [];
  const on = (P, pts) => pts.map(([s, h]) => [X(s), P(X(s)) + h, 0]);
  // 第1背びれ：いちばん高い所に立つ短い棘（6本）。膜で厚くつながる
  const d1 = on(BACK, [[0.25, -0.02], [0.285, -0.016], [0.325, -0.016], [0.37, -0.016]]);
  fins.push(['spine', rayFin(d1, [[X(0.262), BACK(X(0.25)) + 0.034, 0], [X(0.3), BACK(X(0.285)) + 0.05, 0], [X(0.35), BACK(X(0.325)) + 0.04, 0], [X(0.395), BACK(X(0.37)) + 0.012, 0]], 6, 0.022, (i, r) => mix(pink, r ? pale : rose, 0.3)), FIN.DORSAL, d1]);
  // 第2背びれと尻びれ：尾の近くで向かい合う、丸いうちわ
  const d2 = on(BACK, [[0.52, -0.012], [0.59, -0.012], [0.665, -0.01], [0.725, -0.008]]);
  fins.push(['dorsal', rayFin(d2, [[X(0.56), BACK(X(0.52)) + 0.075, 0], [X(0.67), BACK(X(0.59)) + 0.125, 0], [X(0.77), BACK(X(0.665)) + 0.1, 0], [X(0.8), BACK(X(0.725)) + 0.035, 0]], 8, 0.008, tone), FIN.DORSAL, d2]);
  const an = on(BELLY, [[0.54, 0.012], [0.6, 0.012], [0.67, 0.01], [0.725, 0.008]]);
  fins.push(['anal', rayFin(an, [[X(0.575), BELLY(X(0.54)) - 0.06, 0], [X(0.675), BELLY(X(0.6)) - 0.105, 0], [X(0.77), BELLY(X(0.67)) - 0.085, 0], [X(0.8), BELLY(X(0.725)) - 0.03, 0]], 8, 0.008, tone), FIN.ANAL, an]);
  // 尾びれ：丸い扇
  const cb = [[X(0.785), 0.066, 0], [X(0.79), 0.022, 0], [X(0.79), -0.022, 0], [X(0.785), -0.064, 0]];
  fins.push(['caudal', rayFin(cb, [[X(0.94), 0.118, 0], [X(0.99), 0.066, 0], [X(1), 0, 0], [X(0.99), -0.064, 0], [X(0.94), -0.114, 0]], 10, 0.01, tone), FIN.CAUDAL, cb]);
  for (const s of [1, -1]) {
    // 胸びれ：付け根がとても広く、頭の後ろから下へ回り込む大きな扇
    const base = [[0.295, 80], [0.278, 94], [0.268, 109], [0.264, 124], [0.268, 139]].map(([u, deg]) => onSurf(S, X(u), deg, s, -0.006).p.toArray());
    const tips = [[0.37, 76, 0.026], [0.42, 90, 0.045], [0.43, 108, 0.055], [0.405, 126, 0.055], [0.345, 143, 0.036]].map(([u, deg, l]) => onSurf(S, X(u), deg, s, l).p.toArray());
    fins.push([`pectoral${s}`, rayFin(base, tips, 11, 0.007, tone, [0, 0, s * 0.022]), FIN.PAIRED, base]);
  }
  for (const [g, part, kind, base] of fins) part.userData.meta = { g, role: 'fin', fin: kind, base };
  const parts = [...core, ...fins.map(([, part]) => part)];
  finish(parts);
  for (const [, part, kind, base] of fins) tagFin(part, kind, base);
  parts.forEach((g) => { g.userData.photo = true; });
  restPose(parts);
  return { parts, mode: 0, rest: 1 };
}

export const lumpKind = (c, helpers) => (c.kind !== 'dango' ? null : c.id === 'dangouo' ? awaeLump(c) : dango(c, helpers));
