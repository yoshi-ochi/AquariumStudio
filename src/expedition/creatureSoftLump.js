import * as THREE from 'three';
import { loft, mix, rod, smooth } from './creatureKit.js';
import { curve, finish, hash3 } from './creatureHerpKit.js';
import { Faces, V, line, onSurf, oval, zoned } from './creatureZone.js';
import { FIN, tagFin } from './finTag.js';
import { restPose } from './creatureSoftLumpRest.js';

/**
 * サクラダンゴウオ（Eumicrotremus uenoi）。画像登録型（2026-12-20、第36弾）：ユーザーの写真9枚で比を測り、ひれの数などは記載から作る。
 * 全長（口の先〜尾びれの先）を1、+X が頭、原点は体軸。s は口の先からの距離、角度は背の正中 0°〜腹の正中 180°。
 * 丸い体は1枚の皮（TOP・BOT・EYEW・LOW・BELL の表）。幅の広い頭と、正面から見える目と口は、横の輪郭から作る方式では出ないので組み立てで作る。
 *
 * | 項目 | 値 | モデル | 出典 |
 * |---|---|---|---|
 * | 背びれ | 棘 5〜7・軟条 7〜9 | 棘は皮の下（背のこぶ）・軟条 8 | FishBase（Eumicrotremus uenoi。Lee ほか 2017 による） |
 * | 尻びれ | 軟条 6〜9 | 8 | 同上 |
 * | 体の表面 | とげのあるこぶも肉質の突起も無い（あっても弱い） | なめらか | 同上 |
 * | 下あご | 前の3つの孔に、ひげのような短い管 | 片側4本 | 同上 |
 * | 腹の吸盤 | 小さな突起がたくさん並ぶ | 縁が波うつ杯 | 同上 |
 * | 尾びれ | 標準体長の 19.5〜31.4% | 21% | 同上 |
 * | 断面 | 円形 | 幅は高さのほぼ 1 倍 | 同上 |
 * | 目 | 小さく、下の縁が吻より高い。赤い個体では短い白い筋が放射状に出る | 同じ | 原記載（Kai, Ikeguchi & Nakabo in Lee ほか 2017、Plazi の本文 0534CF70FF90FFA6FF34FE19453AD8BB） |
 * | 目の間 | 広く、わずかにくぼむ | 同じ | 同上 |
 * | 鼻の孔 | 2対。前は長めの管、後ろは管が無いか短い | 同じ | 同上 |
 * | 口 | 端にあって広く、わずかに斜め | 幅は頭の幅の 0.55 倍 | 同上 |
 * | えら穴 | 短く、目の径よりずっと短い。えらぶたの端は小さく丸く、後ろ上を向く | 同じ | 同上 |
 * | 胸びれ | 短く、先は吸盤の後ろの端にふつう届かない | 写真に合わせて少し後ろまで | 同上 |
 * | 色 | 明るい緑〜暗い赤まで変わる。吸盤は白い | 桃色（和名に合わせた） | 同上 |
 * | 大きさ | 標準体長 2 cm まで | 全長 4 cm（種のデータ） | 同上 |
 *
 * 写真9枚（reference/fish/サクラダンゴウオ/。git 管理外）から測った比。横の輪郭は、ひれまで写った真横の1枚（side_full）に重ねて合わせた：
 * - 体高（吸盤を除く）は全長の 0.48 倍。眉間の角は体高の 0.68、そこから背のこぶ（全長の 0.44 の所）までほぼまっすぐ上がる
 * - 第1背びれは皮と肉におおわれて背のこぶになり、後ろの縁で急に落ちる。尾柄の高さは全長の 0.11〜0.14 倍
 * - 目は側面。口の先から全長の 0.19 倍後ろ、高さは体高の 0.48。正面から見た間隔は頭の幅の 0.54〜0.59 倍
 * - 口は体高の 0.33 の高さで、角は全長の 0.1 倍まで横へ回り込む。下あごは前へ向かって上がる
 * - 第2背びれ・尻びれ・尾びれ・胸びれは透ける膜に赤茶色の条。吸盤は縁の波うつ深い杯
 * - 着底すると、尾を体の右へ丸め込み、頭が下がり、腹が底まで垂れて横へふくらむ（creatureSoftLumpRest.js）
 * 推定：胸びれの条の数（片側 22 を 11 本で表す）、桃色の濃さ、丸め込みの曲がりの強さ。
 */
const X = (s) => 0.5 - s;
// 真横の写真（side_full）の輪郭。s ごとの背の高さ・腹の高さ。眉間（s 0.024）で折れ、背のこぶ（皮をかぶった第1背びれ）まで
// ほぼまっすぐ上がり、こぶの後ろの縁で急に落ちて、細い尾の付け根へ続く。下あごは前へ向かって上がる
const TOP = curve([[0, 0.085], [0.012, 0.1075], [0.024, 0.125], [0.07, 0.143], [0.118, 0.1606], [0.177, 0.196], [0.236, 0.2254], [0.295, 0.249], [0.354, 0.2667], [0.413, 0.2796], [0.472, 0.2785], [0.507, 0.263], [0.537, 0.2396], [0.56, 0.2], [0.59, 0.142], [0.61, 0.113], [0.66, 0.06], [0.708, 0.019], [0.778, -0.004], [0.806, -0.01], [0.822, -0.042]]);
const BOT = curve([[0, -0.095], [0.012, -0.122], [0.035, -0.14], [0.07, -0.161], [0.1, -0.1755], [0.177, -0.196], [0.27, -0.211], [0.41, -0.216], [0.5, -0.211], [0.566, -0.197], [0.613, -0.172], [0.66, -0.137], [0.708, -0.12], [0.755, -0.118], [0.806, -0.114], [0.822, -0.083]]);
const round = (t) => (t >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)));
// 半幅：上から見ると吻は丸い。目の高さ（EYEW）は目の所で細く、その後ろのほほと胴で広がる。下のほほと腹（LOW）は前から広い
const blunt = (t) => (t >= 1 ? 1 : (1 - (1 - t) ** 2.3) ** (1 / 2.3));
const EYEW = (s) => 0.136 * blunt(s / 0.22) + 0.12 * smooth(0.16, 0.36, s);
const LOW = (s) => 0.222 * blunt(s / 0.31) + 0.036 * smooth(0.14, 0.36, s);
const TAPER = curve([[0.4, 1], [0.47, 0.94], [0.54, 0.8], [0.6, 0.63], [0.66, 0.44], [0.71, 0.31], [0.755, 0.22], [0.79, 0.16], [0.806, 0.13], [0.822, 0.05]]);
// 高さ（腹 0 → こぶの頂 1）ごとの幅の割合：胴は裾が広く背のこぶへ向かって狭い。頭の前は眉間まで幅が残る
const BELL = curve([[0, 1], [0.3, 1], [0.45, 0.97], [0.55, 0.9], [0.65, 0.78], [0.75, 0.62], [0.85, 0.42], [0.93, 0.26], [1, 0.17]]);
const BROW = curve([[0, 1], [0.5, 1], [0.62, 0.94], [0.72, 0.82], [0.85, 0.62], [1, 0.4]]);
/** s の輪切り：{ t 背, b 腹, w(y) 高さ y の半幅 } */
function cut(s) {
  const [t, b, half] = [TOP(s), BOT(s), (TOP(s) - BOT(s)) / 2];
  const [we, wl, k, head] = [EYEW(s), LOW(s), s > 0.4 ? TAPER(s) : 1, smooth(0.3, 0.14, s)];
  return { t, b, w: (y) => {
    const h = (y + 0.211) / 0.49;
    const bell = BELL(Math.max(0, h));
    return k * (wl + (we - wl) * smooth(0.2, 0.5, h)) * (bell + (BROW(Math.max(0, h)) - bell) * head) * round((t - y) / Math.min(0.06, half)) * round((y - b) / Math.min(0.1, half));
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
const EYE = { s: 0.168, y: 0.025 }; // 頭の側面。口の先から全長の 0.19 倍後ろ、高さは腹から 0.48
const MOUTH = { y: -0.046, w: 0.145 }; // くちびるの合わせ目の高さと、口の角までの幅
/** 顔の肉の盛り上がり：目のまわりの丘・口のまわり */
function shape(q) {
  if (q.x < X(0.3)) return q;
  const z = Math.abs(q.z);
  const e = Math.exp(-(((q.x - X(EYE.s)) / 0.05) ** 2) - ((q.y - EYE.y) / 0.05) ** 2 - ((z - 0.138) / 0.06) ** 2);
  const lip = smooth(X(0.12), X(0.04), q.x) * Math.exp(-(((q.y - MOUTH.y + 0.005) / 0.045) ** 2));
  return q.add(V(lip * 0.01, 0, Math.sign(q.z) * e * 0.009));
}
const S = (x, deg, side = 1) => {
  const c = cut(0.5 - x);
  const y = yAt(c, deg);
  return shape(V(x, y, side * c.w(y)));
};
/** 位置 s・高さ y の、横の面の角度 */
const at = (s, y) => degAt(cut(s), y);
const US = [0.0004, 0.003, 0.008, 0.016, 0.028, 0.045, 0.068, 0.095, 0.125, 0.16, 0.2, 0.245, 0.295, 0.35, 0.41, 0.47, 0.53, 0.562, 0.59, 0.615, 0.66, 0.71, 0.76, 0.806, 0.822].map(X);
/** 正面から見た位置 (y, z) の、顔の面の上の点と前向きの法線 */
function face(y, z, lift = 0) {
  const g = (u, v) => shape(V(X(depth(u, v)), u, v));
  const n = g(y + 0.008, z).sub(g(y - 0.008, z)).cross(g(y, z + 0.008).sub(g(y, z - 0.008))).normalize();
  if (n.x < 0) n.negate();
  return { p: g(y, z).addScaledVector(n, lift), n };
}

/**
 * 透ける膜と、赤茶色の条のひれ：base の点列から tips の点列へ n 本。{ rays 不透明の条, web 透ける膜 }
 */
function rayFin(base, tips, n, w, hex, webHex, bulge = null) {
  const [rays, web] = [new Faces(), new Faces()];
  const along = (P, u) => { const k = u * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(k)); return V(...P[i]).lerp(V(...P[i + 1]), k - i); };
  const A = Array.from({ length: n * 2 - 1 }, (_, i) => {
    const u = i / (n * 2 - 2);
    const a = along(base, u);
    const b = along(tips, u).sub(a).multiplyScalar(i % 2 ? 0.88 : 1).add(a); // 条の間の膜はへこむ
    const m = a.clone().lerp(b, 0.5);
    if (bulge) m.add(V(...bulge));
    return [a, m, b];
  });
  const nrm = A[n - 1][2].clone().sub(A[n - 1][0]).cross(A[n][2].clone().sub(A[n - 2][2])).normalize();
  for (let i = 0; i < A.length - 1; i++) for (let r = 0; r < 2; r++) {
    web.tri(A[i][r], A[i + 1][r], A[i][r + 1], webHex, nrm);
    web.tri(A[i + 1][r], A[i + 1][r + 1], A[i][r + 1], webHex, nrm);
  }
  for (let i = 0; i < A.length; i += 2) {
    const P = A[i];
    const d = P[2].clone().sub(P[0]).normalize();
    const e = nrm.clone().cross(d).normalize();
    const sec = P.map((p, r) => { const k = w * [1, 0.8, 0.35][r]; return [e.clone().multiplyScalar(k), nrm.clone().multiplyScalar(k), e.clone().multiplyScalar(-k)].map((v) => v.add(p)); });
    for (let r = 0; r < 2; r++) for (let j = 0; j < 3; j++) {
      const [a, b, c, f] = [sec[r][j], sec[r][(j + 1) % 3], sec[r + 1][j], sec[r + 1][(j + 1) % 3]];
      const out = a.clone().add(b).sub(P[r].clone().multiplyScalar(2));
      rays.tri(a, b, c, hex, out);
      rays.tri(b, f, c, hex, out);
    }
  }
  const g = { rays: rays.build(true), web: web.build(true) };
  g.web.userData.clear = true;
  g.web.userData.opacity = 0.42;
  return g;
}

/** 頭の前面では、体の軸からの向きで面の表裏を決められない。頭の中の1点から外を向くようにそろえる */
function frontOut(g) {
  const P = g.attributes.position;
  const v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < P.count; i += 3) {
    v.forEach((p, k) => p.fromBufferAttribute(P, i + k));
    if (Math.min(v[0].x, v[1].x, v[2].x) < X(0.1)) continue;
    const [a, b, c] = v;
    if (b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().sub(V(X(0.14), -0.01, 0))) >= 0) continue;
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
    const y = yAt(cut(s), deg);
    const t = smooth(0.1, 0.02, y - BOT(s)) * (0.4 + 0.5 * smooth(0.05, 0.2, s) - 0.35 * smooth(0.5, 0.7, s)); // 下を向く面は陰で赤く沈むので、白に近づける
    const mot = Math.sin(s * 27 + deg * 0.06) * Math.cos(deg * 0.085 - s * 15); // 淡い雲のような濃淡
    const k = mix(mix(pink, rose, 0.25 + Math.max(0, mot) * 0.45 + (h - 0.5) * 0.16), pale, t + Math.max(0, -mot) * 0.14);
    return h > 0.9 ? mix(k, 0xffffff, 0.1) : k;
  };
  const core = [frontOut(zoned(S, US, [{ n: 14, hex: skin }]))];
  const web = mix(fin, 0xf6e4e0, 0.55);
  const rayHex = mix(fin, 0xa8483c, 0.5);
  for (const s of [1, -1]) {
    // 目：小さい。赤い斑の皮膚の低い丘の先に、細い金の輪で縁取られた黒い目がはまる。頭の側面にあり、横を向く
    const p = S(X(EYE.s), degAt(cut(EYE.s), EYE.y), s);
    const n = V(0.36, 0.06, s * 0.93).normalize();
    const e1 = V(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const e2 = V(-n.z * s, 0, n.x * s); // 後ろ向き
    const M = 12;
    const from = core.length;
    const ring = (r, d) => Array.from({ length: M }, (_, i) => { const a = (i / M) * Math.PI * 2; return p.clone().addScaledVector(n, d).addScaledVector(e1, Math.sin(a) * r * 1.12).addScaledVector(e2, Math.cos(a) * r).toArray(); });
    const red = mix(0xd9583c, pink, 0.3);
    const speck = (j, i) => hash3(i * 1.7, j * 3.1, 0.4);
    core.push(loft([ring(0.053, -0.013), ring(0.042, 0.0025), ring(0.0315, 0.01), ring(0.0255, 0.012)], (j, i) => (j === 0 ? mix(skin(X(EYE.s), 85, 0.5), red, 0.25 + speck(j, i) * 0.4) : mix(red, speck(j, i) > 0.6 ? 0xf6d6c4 : 0xb03a34, 0.15 + speck(i, j) * 0.35)), { capStart: false, capEnd: false }));
    core.push(loft([ring(0.0258, 0.0105), ring(0.0228, 0.0142), ring(0.0202, 0.016), ring(0.0105, 0.0195), ring(0.004, 0.0205)], (j) => [0xd9602e, 0xe0a048, 0x0b0d0e, 0x13201f][j], { capStart: false }));
    core.push(solid(new THREE.IcosahedronGeometry(0.004, 0), 0xf4f4f4, new THREE.Matrix4().setPosition(p.clone().addScaledVector(n, 0.0185).addScaledVector(e1, 0.009).addScaledVector(e2, -0.004))));
    for (let i = from; i < core.length; i++) core[i].userData.rigid = p; // 着底で腹が垂れても、目の形は変えない
    // 目から後ろ上へのびる白い筋と、まわりの短い筋
    for (const [a, d0, d1, w] of [[35, 0.056, 0.125, 0.011], [146, 0.056, 0.085, 0.008], [-35, 0.056, 0.076, 0.006]]) {
      const on = (d) => {
        const q = p.clone().addScaledVector(e1, Math.sin((a * Math.PI) / 180) * d).addScaledVector(V(-1, 0, 0), Math.cos((a * Math.PI) / 180) * d);
        return [q.x, degAt(cut(0.5 - q.x), q.y)];
      };
      core.push(line(S, [on(d0), on((d0 * 2 + d1) / 3), on((d0 + d1 * 2) / 3), on(d1)], [w * 0.5, w, w * 0.8, w * 0.3], { hex: mix(pale, pink, 0.25), side: s }));
    }
    // 鼻の管：目の高さの、左右の目の間に2対。内側の前の管が長い
    for (const [y, z, r, l] of [[0.05, 0.045, 0.0065, 0.016], [0.035, 0.1, 0.006, 0.007]]) {
      const m = face(y, z * s, -0.004);
      const tip = m.p.clone().addScaledVector(m.n, l).add(V(0, l * 0.3, 0));
      core.push(rod(solid, r, r * 0.8, m.p.toArray(), tip.toArray(), mix(pale, pink, 0.5), 6));
      core.push(rod(solid, r * 0.5, r * 0.45, tip.toArray(), tip.clone().addScaledVector(tip.clone().sub(m.p).normalize(), 0.0006).toArray(), 0x6a2c48, 5));
    }
    // 下あごからほほの下へ並ぶ、ひげのような短い白い管
    for (const [u, y, l] of [[0.022, -0.112, 0.014], [0.077, -0.124, 0.015], [0.135, -0.14, 0.016], [0.19, -0.145, 0.02]]) {
      const m = onSurf(S, X(u), at(u, y), s, -0.005);
      core.push(rod(solid, 0.0058, 0.0032, m.p.toArray(), m.p.clone().addScaledVector(m.n, l + 0.005).add(V(0, -0.003, 0)).toArray(), mix(0xf3e6dc, pink, 0.2), 5));
    }
    // 皮膚の小さな白い粒
    for (let i = 0; i < 15; i++) {
      const [u, d] = [0.075 + 0.5 * hash3(i, 2.3, 0.7), 22 + 95 * hash3(i * 1.3, 5.1, 0.2)];
      if (u < 0.1 || Math.hypot((u - EYE.s) * 4, (d - 85) / 60) < 0.5 || Math.hypot((u - 0.32) * 25, (d - 66) / 18) < 1) continue; // 顔の前・目のまわり・えら穴には置かない
      const k = 0.0045 + 0.003 * hash3(i, 0.4, 0.9);
      core.push(oval(S, { u: X(u), deg: d, ru: k, rd: k * 230, hex: mix(pale, pink, 0.35), side: s, n: 5 }));
    }
    // えら穴：目の径よりずっと短い。えらぶたの端は小さく丸く、後ろ上を向く
    core.push(line(S, [[0.315, 0.115], [0.328, 0.098], [0.33, 0.078], [0.322, 0.06]].map(([u, y]) => [X(u), at(u, y)]), [0.002, 0.0045, 0.004, 0.002], { hex: mix(rose, 0x7a3038, 0.25), side: s }));
  }
  // 口：厚い上下のくちびるが合わさる。幅が広く、角へ向かって下がる。下くちびるの下は厚いあご
  const lip = (dy, lift, rad, n, hex) => {
    const K = [-1, -0.92, -0.76, -0.54, -0.28, 0, 0.28, 0.54, 0.76, 0.92, 1];
    return loft(K.map((k) => {
      const e = Math.sqrt(Math.max(0, 1 - k ** 4)); // 角へ向かって細くなる
      const m = face(MOUTH.y - 0.032 * k * k + dy * (0.25 + 0.75 * e), k * MOUTH.w, lift * (0.4 + 0.6 * e));
      const up = V(0, 1, 0).addScaledVector(m.n, -m.n.y).normalize();
      const R = rad * (0.22 + 0.78 * e);
      return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return m.p.clone().addScaledVector(m.n, Math.cos(a) * R * 0.85).addScaledVector(up, Math.sin(a) * R).toArray(); });
    }), hex);
  };
  const lipHex = mix(plum, pink, 0.5);
  core.push(lip(0.0155, 0.0015, 0.018, 6, (j, i) => mix(lipHex, i < 4 ? pink : 0x7a3c60, i < 4 ? 0.12 + (j % 2) * 0.1 : 0.15)));
  core.push(lip(-0.0155, 0, 0.0175, 6, (j, i) => mix(lipHex, pink, (i < 4 ? 0.2 : 0.36) + (j % 2) * 0.1)));
  core.push(lip(0, 0.0085, 0.0045, 4, () => 0x431a30));
  // 腹の吸盤：左右の腹びれが変わった、縁が波うつ深い杯。泳ぐときは下へ張り出し、着底すると縮む（creatureSoftLumpRest.js）
  const N = 20;
  const ring = (rr, y, f = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const k = rr * (1 + f * 0.05 * (i % 2 ? -1 : 1)); return V(X(0.258) + Math.cos(a) * k * 1.06, y + f * 0.007 * (i % 2 ? 1 : -1), Math.sin(a) * k * 0.92); });
  const cup = new Faces();
  const rings = [ring(0.095, -0.18), ring(0.126, -0.232), ring(0.146, -0.288, 1), ring(0.128, -0.274, 0.6), ring(0.085, -0.243), ring(0.04, -0.234)];
  const red = mix(rose, 0xb04048, 0.35);
  const dHex = [mix(pink, red, 0.45), mix(pink, red, 0.7), mix(pale, 0xffffff, 0.3), mix(pale, rose, 0.25), mix(pale, rose, 0.1)];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const [a, b, d, e] = [rings[j][i], rings[j][(i + 1) % N], rings[j + 1][i], rings[j + 1][(i + 1) % N]];
    const out = j < 2 ? a.clone().sub(V(X(0.258), -0.2, 0)) : V(0, -1, 0);
    const hex = j < 2 && i % 4 < 2 ? mix(dHex[j], rose, 0.35) : dHex[j];
    cup.tri(a, b, d, hex, out);
    cup.tri(b, e, d, hex, out);
  }
  for (let i = 0; i < N; i++) cup.tri(rings[5][i], rings[5][(i + 1) % N], V(X(0.258), -0.233, 0), mix(pale, pink, 0.3), V(0, -1, 0));
  const sucker = cup.build(true);

  const fins = [];
  const P3 = (pts) => pts.map(([s, y]) => [X(s), y, 0]);
  const add = (base, tips, n, w, kind, bulge) => {
    const g = rayFin(base, tips, n, w, kind === FIN.PAIRED ? mix(pink, rayHex, 0.3) : rayHex, web, bulge);
    fins.push([g.rays, kind, base], [g.web, kind, base]);
  };
  // 第2背びれ・尻びれ・尾びれ：条がばらけた扇。第1背びれは皮と肉におおわれ、背のこぶになっている（TOP）
  add(P3([[0.595, 0.12], [0.64, 0.075], [0.69, 0.028], [0.745, 0.002]]), P3([[0.665, 0.205], [0.742, 0.175], [0.765, 0.09], [0.765, 0.016]]), 8, 0.0042, FIN.DORSAL);
  add(P3([[0.575, -0.185], [0.63, -0.154], [0.69, -0.118], [0.75, -0.112]]), P3([[0.632, -0.252], [0.715, -0.246], [0.757, -0.195], [0.768, -0.132]]), 8, 0.0042, FIN.ANAL);
  add(P3([[0.8, -0.012], [0.806, -0.045], [0.806, -0.08], [0.8, -0.112]]), P3([[0.896, 0.078], [0.972, 0.006], [0.972, -0.12], [0.885, -0.222]]), 10, 0.0048, FIN.CAUDAL);
  for (const s of [1, -1]) {
    // 胸びれ：付け根がとても広く、頭の後ろから下へ回り込む扇
    const on = (pts) => pts.map(([u, y, l]) => onSurf(S, X(u), at(u, y), s, l).p.toArray());
    add(on([[0.39, -0.02, -0.003], [0.378, -0.07, -0.003], [0.372, -0.12, -0.003], [0.37, -0.16, -0.003], [0.372, -0.19, -0.003]]), on([[0.465, 0.012, 0.016], [0.535, -0.05, 0.034], [0.555, -0.115, 0.04], [0.52, -0.165, 0.042], [0.44, -0.2, 0.034]]), 11, 0.0036, FIN.PAIRED, [0, 0, s * 0.012]);
  }
  const parts = [...core.filter(Boolean), sucker, ...fins.map(([g]) => g)];
  finish(parts);
  for (const [g, kind, base] of fins) tagFin(g, kind, base);
  parts.forEach((g) => { g.userData.photo = true; });
  restPose({ body: core.filter(Boolean), sucker, fins });
  return { parts, mode: 0, rest: 1 };
}

export const lumpKind = (c, helpers) => (c.kind === 'dango' ? dango(c, helpers) : null);
