import * as THREE from 'three';
import { mix, smooth, lump } from './creatureKit.js';
import { profile, hull, spikes, finish, hash3 } from './creatureHerpKit.js';
import { LIMB } from './creaturePose.js';

/**
 * オサガメ Dermochelys coriacea（c.kind = 'leatherback'）。参照なし型：写真をなぞらず、記載の数値と文から作る。
 * 全長（口先〜尾の先）を1、+X が頭、y = 0 が体の中ほど。甲板の無い革の背に7本の隆条、大きな前びれ。
 * 胴・首・頭・尾は一枚の面（creatureHerpKit の hull）、前びれと後ろびれは厚みのある板。
 * 前びれは印（LIMB.WING と付け根からの距離）を付け、泳ぎの姿勢 4（creatureBuilder.js）で付け根を軸に打つ。
 *
 * | 項目 | 値 | 出典 |
 * | 甲長 | 成体の曲甲長 平均 1〜1.75 m | Wikipedia 英語版 "Leatherback sea turtle"（https://en.wikipedia.org/wiki/Leatherback_sea_turtle） |
 * | 全長 | 1.83〜2.2 m（甲長／全長 約 0.7〜0.75） | 同上 |
 * | 前びれ | 左右の先の間は大きな個体で 2.7 m に達する。ウミガメの中で体に対して最も大きい。片側は甲長の半分以上（△） | 同上、△COSEWIC の現状報告 |
 * | 背甲 | 甲板は無く革質。前の縁から後ろの端まで7本の隆条。後ろは尾の上へ細く突き出る | 同上、△WIDECAST |
 * | 甲幅・体の高さ | 甲幅は甲長の 60〜75%、体の高さは 50〜75 cm | △WIDECAST ほか（Gemini の調査） |
 * | 色 | 背は暗い灰色〜黒に白や桃色の斑点、腹は淡い | Wikipedia 英語版 |
 * | 頭の斑 | 頭の上に桃色の斑 | △U.S. Fish & Wildlife Service |
 * | あご | 歯は無く、上あごの縁にとがり。中央の切れ込みの両側に2つ（△） | Wikipedia 英語版、△FAO 1990 |
 * | 爪 | 前後のひれに爪は無い | Wikipedia 英語版 |
 * | 頭・首 | 頭長は甲長の約 20%。首は太く短く、引っ込められない | △IAC、△WIDECAST |
 * △ は Gemini の調査だけで、本文は開いていない。
 * 推定で決めた値：甲長／全長 0.71、甲幅／甲長 0.60、体の高さ／甲長 0.34、頭長 0.14・頭幅 0.13（全長比）、
 *   前びれの長さ（全長の 0.5）と幅、後ろびれの形、斑点の多さ、隆条の高さ、泳ぎの打ち方。
 */
const D = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// [x, 幅の広い高さ, 背まで, 腹まで, 半幅, 丸み]
const BODY = profile([
  [-0.5, -0.02, 0.003, 0.003, 0.002, 1], [-0.455, -0.016, 0.012, 0.016, 0.011, 1], [-0.42, -0.008, 0.02, 0.028, 0.022, 0.9], // 尾と、背甲の後ろの突き出し
  [-0.34, 0, 0.05, 0.058, 0.072, 0.85], [-0.22, 0, 0.095, 0.085, 0.14, 0.8], [-0.08, 0, 0.128, 0.1, 0.195, 0.75], [0.07, 0, 0.138, 0.104, 0.214, 0.75],
  [0.18, 0, 0.122, 0.098, 0.198, 0.78], [0.26, 0, 0.092, 0.082, 0.14, 0.85], [0.315, 0.004, 0.07, 0.067, 0.085, 1], // 肩 → 首
  [0.37, 0.008, 0.065, 0.058, 0.07, 0.9], [0.415, 0.01, 0.067, 0.055, 0.07, 0.85], [0.455, 0.008, 0.056, 0.046, 0.056, 0.85], [0.483, 0.004, 0.038, 0.033, 0.037, 0.9], [0.5, 0, 0.012, 0.012, 0.012, 1], // 頭
]);
const BODY_X = [-0.5, -0.478, -0.45, -0.42, -0.385, -0.34, -0.28, -0.22, -0.15, -0.08, 0, 0.07, 0.13, 0.19, 0.25, 0.3, 0.34, 0.372, 0.392, 0.41, 0.428, 0.446, 0.462, 0.478, 0.492, 0.5];
const RIDGES = [0, 29, 56, 83]; // 隆条の角度（背の中央 0°。左右で7本）
const HALF = [0, 8, 21, 29, 37, 48, 56, 64, 75, 83, 91, 108, 140, 180];
const ridgeAt = (deg) => RIDGES.includes(Math.abs(deg));
const onShell = (x) => smooth(-0.46, -0.34, x) * (1 - smooth(0.22, 0.3, x));

/** 隆条：その角度の点を外へ押し出し、両脇はわずかに下げる */
function ridge(q, x, deg) {
  const a = deg * D;
  const near = Math.min(...RIDGES.map((r) => Math.abs(Math.abs(deg) - r)));
  const h = (ridgeAt(deg) ? 0.015 : near < 9 ? -0.002 : 0) * onShell(x);
  return [q[0], q[1] + h * Math.cos(a), q[2] + h * Math.sin(a)];
}

const [BACK, BACK2, RIDGE, SPOT, BELLY, MOTTLE, PINK] = [0x1f242e, 0x282e39, 0x434b58, 0xc4c6c8, 0xc6b8b4, 0x54505a, 0xd8a8ac];

/** 斑点：面の一部を小さな三角に割って色を変える（点を面から浮かせない）。pick(重心, 法線の y) → { hex, rate } */
function speckle(g, pick) {
  const p = g.attributes.position;
  const c = g.attributes.color;
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const put = (pts, rgb) => {
    for (const v of pts) pos.push(v.x, v.y, v.z);
    for (let k = 0; k < 3; k++) col.push(rgb.r, rgb.g, rgb.b);
  };
  for (let i = 0; i < p.count; i += 3) {
    const T = [0, 1, 2].map((k) => V(p.getX(i + k), p.getY(i + k), p.getZ(i + k)));
    const base = { r: c.getX(i), g: c.getY(i), b: c.getZ(i) };
    const G = T[0].clone().add(T[1]).add(T[2]).divideScalar(3);
    const n = T[1].clone().sub(T[0]).cross(T[2].clone().sub(T[0]));
    const { hex, rate } = pick(G, n.y / (n.length() || 1));
    const rnd = (k) => hash3(G.x * 3.1 + k * 0.713 + (G.z < 0 ? 0.37 : 0), G.y * 2.3 + k, G.z);
    if (rnd(1) > rate || n.length() < 4e-5) { put(T, base); continue; }
    const w = [rnd(2) + 0.6, rnd(3) + 0.6, rnd(4) + 0.6];
    const q = T.reduce((m, v, k) => m.addScaledVector(v, w[k] / (w[0] + w[1] + w[2])), V(0, 0, 0));
    const size = 0.34 + rnd(5) * 0.24;
    const t = T.map((v) => q.clone().lerp(v, size));
    for (let k = 0; k < 3; k++) {
      const l = (k + 1) % 3;
      put([T[k], T[l], t[l]], base);
      put([T[k], t[l], t[k]], base);
    }
    put(t, C.set(hex));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.userData.wound = true;
  return out;
}

/** ひれ：前の縁と後ろの縁の点列（[x, z]。右側）から、厚みのある板を張る。side ±1、y は付け根 → 先 */
function flipper(lead, trail, side, [y0, y1], thick, steps, colorAt) {
  const curveOf = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal');
  const [L, T] = [curveOf(lead), curveOf(trail)];
  const CH = [0, 0.16, 0.45, 0.75, 1]; // 前の縁 → 後ろの縁
  const TH = [0, 0.95, 1, 0.55, 0];
  const grid = [1, -1].map((up) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const [a, b] = [L.getPoint(t), T.getPoint(t)];
    return CH.map((u, k) => {
      const p = a.clone().lerp(b, u);
      return V(p.x, y0 + (y1 - y0) * t + up * thick * (1 - t * 0.8) * TH[k] * (i === steps ? 0 : 1) - 0.006 * u, p.z * side);
    });
  }));
  const pos = [];
  const col = [];
  const C = new THREE.Color();
  const tri = (a, b, c, hex) => {
    if (b.clone().sub(a).cross(c.clone().sub(a)).lengthSq() < 1e-12) return;
    for (const p of [a, b, c]) pos.push(p.x, p.y, p.z);
    C.set(hex);
    for (let k = 0; k < 3; k++) col.push(C.r, C.g, C.b);
  };
  grid.forEach((g, f) => {
    const up = f === 0 ? 1 : -1;
    for (let i = 0; i < steps; i++) for (let k = 0; k < CH.length - 1; k++) {
      const [a, b, c, d] = [g[i][k], g[i + 1][k], g[i][k + 1], g[i + 1][k + 1]];
      const out = (p, q, r, n) => {
        const hex = colorAt({ i, k, up, t: (i + 0.5) / steps, h: hash3((p.x + q.x + r.x) / 3, i + k * 0.31 + n * 0.17, (p.z + q.z + r.z) / 3) });
        if (q.clone().sub(p).cross(r.clone().sub(p)).y * up > 0) tri(p, q, r, hex);
        else tri(p, r, q, hex);
      };
      out(a, b, c, 0);
      out(c, b, d, 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.userData.wound = true;
  return g;
}

/** 付け根（x, z）からの距離を、打つ量の重みにする（泳ぎの姿勢 4 の印） */
function tagWing(g, [rx, rz]) {
  const p = g.attributes.position;
  const t = Float32Array.from({ length: p.count }, (_, i) => Math.max(0, Math.hypot((p.getX(i) - rx) * 0.45, Math.abs(p.getZ(i)) - rz)));
  g.setAttribute('aFin', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(LIMB.WING), 1));
  g.setAttribute('aFinT', new THREE.Float32BufferAttribute(t, 1));
  return g;
}

function leatherback(c, { solid }) {
  const sk = hull(BODY, BODY_X, HALF, ({ x, deg, h }) => {
    if (x > 0.34) {
      if (deg < 25 && x > 0.405 && x < 0.448) return mix(PINK, BACK2, deg < 12 ? h * 0.35 : 0.35 + h * 0.35); // 頭の上の桃色の斑
      if (deg < 40 && x > 0.39 && x < 0.462 && h < 0.3) return mix(PINK, BACK2, 0.55); // 斑のふちは不ぞろい
      if (deg > 101) return h < 0.06 ? mix(BELLY, MOTTLE, 0.6) : mix(BELLY, PINK, h * 0.3); // 下あご・のど
      if (deg > 90) return mix(BACK2, BELLY, x > 0.425 ? 0.25 + h * 0.25 : h * 0.3); // 上くちびる
      return mix(BACK, BACK2, h);
    }
    if (deg > 108) return mix(BELLY, PINK, h > 0.75 ? 0.3 : h * 0.12); // 腹：淡い地
    if (deg > 91) return h < 0.45 ? mix(BACK2, MOTTLE, h) : mix(BELLY, MOTTLE, h * 0.6); // 脇：背と腹の境はまだらに
    const near = Math.min(...RIDGES.map((r) => Math.abs(deg - r)));
    if (onShell(x) > 0.3 && near < 6) return mix(RIDGE, BACK2, h * 0.5); // 隆条は少し明るい
    return mix(BACK, BACK2, h);
  }, { shape: ridge });
  const parts = [speckle(sk.geo, (G) => (G.y > -0.012 ? { hex: SPOT, rate: G.x > 0.34 ? 0.05 : 0.11 } : { hex: MOTTLE, rate: G.x > 0.34 ? 0.02 : 0.11 }))];
  const skin = ({ k, up, h }) => {
    if (up < 0) return h < 0.18 ? mix(BELLY, MOTTLE, 0.55) : mix(BACK2, MOTTLE, h * 0.45); // 裏は暗い地に淡い虫食い
    if (k === 0 && h < 0.3) return mix(SPOT, BACK, 0.55); // 前の縁の淡い縁取り
    return mix(BACK, BACK2, h);
  };
  const dots = (g) => speckle(g, (G, ny) => (ny > 0 ? { hex: SPOT, rate: 0.12 } : { hex: BELLY, rate: 0.05 }));
  const lip = [];
  for (const s of [-1, 1]) {
    // 前びれ：肩から横へ長く伸び、後ろへ反って先がとがる
    const fore = flipper(
      [[0.245, 0.1], [0.27, 0.22], [0.255, 0.33], [0.21, 0.44], [0.135, 0.53], [0.04, 0.59]],
      [[0.11, 0.13], [0.11, 0.22], [0.115, 0.31], [0.1, 0.41], [0.075, 0.5], [0.04, 0.59]],
      s, [-0.02, -0.035], 0.017, 12, skin,
    );
    parts.push(tagWing(dots(fore), [0.18, 0.13]));
    // 後ろびれ：短く幅の広いかい。尾の両脇から後ろへ
    parts.push(dots(flipper(
      [[-0.27, 0.085], [-0.33, 0.16], [-0.405, 0.205], [-0.475, 0.19]],
      [[-0.37, 0.035], [-0.41, 0.07], [-0.455, 0.12], [-0.475, 0.19]],
      s, [-0.035, -0.045], 0.011, 6, skin,
    )));
    // 目：太い皮のまぶたに囲まれる
    const eye = sk.at(0.446, 68, s, 0);
    parts.push(lump(solid, 0.0145, mix(BACK2, PINK, 0.25), new THREE.Matrix4().setPosition(eye.p.clone().addScaledVector(eye.n, -0.008))));
    parts.push(lump(solid, 0.0095, 0x0b090a, new THREE.Matrix4().setPosition(eye.p.clone().addScaledVector(eye.n, 0.002))));
    parts.push(lump(solid, 0.0035, 0x101014, new THREE.Matrix4().setPosition(sk.at(0.494, 38, s, 0).p))); // 鼻の孔
    // 上あごのとがり（中央の切れ込みの両側に1つずつ）
    const tip = sk.at(0.483, 100, s, 0);
    parts.push(spikes([{ p: tip.p, n: V(0.35, -1, s * 0.15), long: V(1, 0, 0), len: 0.009, w: 0.005, h: 0.009, hex: mix(BELLY, BACK, 0.6) }]));
    // 口の合わせ目（吻端から口の角まで、途切れない帯）
    const LX = [0.499, 0.492, 0.478, 0.462, 0.446, 0.428];
    for (let i = 0; i < LX.length - 1; i++) {
      const q = [[LX[i], 99], [LX[i + 1], 99], [LX[i], 105], [LX[i + 1], 105]].map(([x, d]) => sk.at(x, d, s, 0.0015).p);
      lip.push([q[0], q[1], q[2]], [q[2], q[1], q[3]]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(lip.flat().flatMap((p) => p.toArray()), 3));
  const dark = new THREE.Color(0x0c0c10);
  g.setAttribute('color', new THREE.Float32BufferAttribute(lip.flat().flatMap(() => [dark.r, dark.g, dark.b]), 3));
  g.userData.wound = true;
  parts.push(g);
  const out = finish(parts);
  out.forEach((g) => (g.userData.photo = true)); // 暗い灰色の色相を動かさない
  return out;
}

export const leatherbackKind = (c, helpers) => (c.kind === 'leatherback' ? { parts: leatherback(c, helpers), mode: 4 } : null);
