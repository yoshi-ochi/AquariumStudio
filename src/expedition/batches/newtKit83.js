import { mix, smooth } from '../creatureKit.js';
import { fitLength } from '../creatureSpineKit.js';
import { digits, eye, eyeRings } from './frogKit83.js';
import { lidEye } from './newtFace83.js';
import { Faces, V, centerZ, curve, done, floating, legOf, limbTube, skull, spined, trunk, tubeOn, zoned } from './herp74.js';

/**
 * 第83弾の有尾類7種とアシナシイモリで共有する組み立て。数値と出典は docs/model/batches/83.md。
 * 全長1、+X が頭、y = 0 が地面（アシナシイモリは体の中心が原点）。種は newts83.js の表で分ける。長さの値は全長の 1/1000。
 *   vent 尾の付け根の位置、neck 頭の付け根の位置
 *   tail [付け根からの割合, 背まで, 腹まで, 半幅]、trunk [尾の付け根から首までの割合, 背まで, 腹まで, 半幅]
 *   head { w 半幅, top, bot, a, b 口先の丸み, my 口の高さ, pinch 首のくびれ, nose 口先の幅の下限, blunt 口先の厚み（0 薄い 〜 1 鈍く丸い） }
 */
const pick = (h, ...x) => (typeof h === 'function' ? h(...x) : h);

export function newtBody({ vent, neck, tail, body, head, height, sway = 16, waves = 1.05, grooves = 0, depth = 0.07, line = 0, tailRings = 8, pt = 0.95, pb = 0.9, tp = 1.15 }) {
  const { w, top, bot, a = 2.6, b = 1.9, my = -4, pinch = 0.9, nose = 0.12, blunt = 0 } = head;
  const keys = [
    ...tail.slice().reverse().map(([k, t, d, h]) => [vent - k * (vent + 0.5), trunk(t, d, h, tp, tp)]),
    ...body.map(([k, t, d, h]) => [vent + 0.012 + k * (neck - vent - 0.03), trunk(t, d, h, pb, pt)]),
  ];
  const prof = (u, p, q) => Math.pow(1 - Math.pow(Math.min(u, 0.9995), p), 1 / q);
  const hl = 0.5 - neck;
  for (const u of [0.08, 0.3, 0.52, 0.7, 0.84, 0.94, 1]) {
    const L = w * Math.max(nose, prof(u, a, b)) * (1 - (1 - pinch) * smooth(0.3, 0, u));
    const t = my + (top - my) * Math.max(0.14 + 0.2 * blunt, prof(u, 2.4 + 2.6 * blunt, 1.7 + 0.8 * blunt));
    const d = my - (bot + my) * (1 - 0.35 * u) * Math.max(0.2 + 0.1 * blunt, prof(u, 6, 1.7 + 0.5 * blunt));
    keys.push([neck + u * hl, skull(t, [L * 0.68, my + (t - my) * 0.76], [L * 0.97, my + (t - my) * 0.25], [L, my], [L * 0.86, my - (my - d) * 0.5], d)]);
  }
  const yaw = (s) => sway * Math.sin((neck - s) * Math.PI * 2 * waves) * smooth(neck + 0.04, neck - 0.1, s);
  const sk = spined({ from: -0.5, to: 0.505, height, yaw, keys });
  const [g0, g1] = [neck - 0.05, vent + 0.03];
  const pitch = (g0 - g1) / Math.max(1, grooves);
  /** 肋条：区切りごとに胴を浅くくびれさせる（背と腹の正中では消える） */
  const S = (s, deg, side = 1) => {
    const p = sk.S(s, deg, side);
    if (!grooves || s > g0 + 0.001 || s < g1 - 0.001) return p;
    const k = 0.5 + 0.5 * Math.cos(((s - g1) / pitch) * Math.PI * 2);
    return p.lerp(sk.S(s, 0, 1).add(sk.S(s, 180, 1)).multiplyScalar(0.5), depth * k * Math.sin((Math.min(180, Math.max(0, deg)) * Math.PI) / 180));
  };
  const mid = grooves && line ? Array.from({ length: grooves + 1 }, (_, i) => [-line, line, 0.5].map((k) => g1 + (i + k) * pitch)).flat().filter((s) => s >= g1 && s <= g0) // line：溝だけを細い輪にして、色を変えられるようにする
    : grooves ? Array.from({ length: grooves * 2 + 1 }, (_, i) => g1 + (i * pitch) / 2) : Array.from({ length: 11 }, (_, i) => g1 + ((g0 - g1) * i) / 10);
  const tailAt = Array.from({ length: tailRings }, (_, i) => -0.5 + (vent + 0.5) * Math.pow(i / tailRings, 0.9));
  const rings = [...tailAt, vent, ...mid, neck - 0.015, ...[0.14, 0.38, 0.6, 0.78, 0.91, 0.98, 1].map((u) => neck + u * hl)];
  return { ...sk, S, rings, groove: (s) => { const k = (((s - g1) / pitch) % 1 + 1) % 1; return s > g1 && s < g0 && Math.min(k, 1 - k) < line; }, vent, neck, hl, u: (k) => neck + k * hl, w: (s) => sk.S(s, 90, 1).distanceTo(sk.S(s, 90, -1)) / 2 };
}

/** 細いひれ・背のうね：背（deg 0）か腹（deg 180）の正中に立つ薄い板。h(k) 高さ、hex(i) 色（k は 0 後ろ → 1 前） */
export function crest(B, [s0, s1], n, { h, hex, w = 0.004, deg = 0 }) {
  const f = new Faces();
  const L = Array.from({ length: n + 1 }, (_, i) => {
    const s = s0 + ((s1 - s0) * i) / n;
    const { p, n: up } = B.on(s, deg, 1);
    const side = B.frame(s).b;
    const at = (k, y) => p.clone().addScaledVector(side, k).addScaledVector(up, y);
    return [at(w, -0.004), at(0, Math.max(0.0005, h(i / n))), at(-w, -0.004), side];
  });
  for (let i = 0; i < n; i++) for (const [a, b, q] of [[0, 1, 1], [1, 2, -1]]) {
    const out = L[i][3].clone().multiplyScalar(q);
    f.tri(L[i][a], L[i][b], L[i + 1][a], pick(hex, i), out);
    f.tri(L[i][b], L[i + 1][b], L[i + 1][a], pick(hex, i), out);
  }
  return f.build(true);
}

/** 横へ張り出して歩くあし。s 付け根の位置、k 長さ、th 太さ、list [向き, 長さ]、back 後ろあしか */
function walker(B, q, { s, k, th = 1, y, list, r = 0.0035, back = false, hex, toeHex = hex, web = null, reach = 0.6, out = 0 }) {
  const f = B.frame(s);
  const w = B.w(s);
  const t = f.t.clone().setY(0).normalize();
  const at = (fwd, h, side) => f.o.clone().setY(h).addScaledVector(t, fwd * k).addScaledVector(f.b, q * (side + out)).toArray();
  const pts = back
    ? [at(0, y, 0.45 * w), at(0.006, y, 0.95 * w), at(0.03, y * 0.86, w + 0.036 * k), at(0.004, y * 0.42, w + 0.05 * k), at(0.012, r * 1.3, w + 0.066 * k)]
    : [at(0, y, 0.45 * w), at(-0.004, y, 0.95 * w), at(-0.022, y * 0.86, w + 0.034 * k), at(0.008, y * 0.42, w + 0.048 * k), at(0.03, r * 1.3, w + 0.056 * k)];
  const R = [0.008, 0.0125, 0.0098, 0.0086, [0.0045, 0.0085]].map((v) => (Array.isArray(v) ? v.map((x) => x * th) : v * th));
  const turn = (Math.atan2(t.z, t.x) * 180 * q) / Math.PI;
  const foot = pts[4];
  return legOf([limbTube(pts, R, (a, i, j) => pick(hex, a, i, j), { steps: 7, seg: 6 }), ...digits(foot, q, list.map(([d, l]) => [d + turn, l]), { r, hex: toeHex, web, reach, knuckle: 1.3 })], pts[0], foot);
}

/** 葉形の薄い面（両面で4枚）。root 根元、dir のびる向き、wide 幅の向き、droop 先の垂れ。先は丸い */
function leaf(f, root, dir, wide, len, w, droop, hex) {
  const n = wide.clone().cross(dir).normalize();
  const at = (k, x) => root.clone().addScaledVector(dir, len * k).addScaledVector(wide, w * x).add(V(0, -droop * len * k * k, 0));
  const P = [at(0, 0), at(0.8, 0.5), at(1, 0), at(0.8, -0.5)];
  for (const s of [1, -1]) {
    const q = P.map((p) => p.clone().addScaledVector(n, s * 0.0005));
    f.tri(q[0], q[1], q[3], hex, n.clone().multiplyScalar(s));
    f.tri(q[1], q[2], q[3], hex, n.clone().multiplyScalar(s));
  }
}

/** 外えら：頭の後ろから左右3本。後ろへ寝た柄の両側に、葉形の房を重ねて垂らす（羽毛のような形）。len 柄の長さ、tuft 房の長さ、n 片側の房の数 */
export function gills(B, q, { s, len, tuft, n = 4, stem, red, tip, up = 1, w = 0.0032 }) {
  const parts = [];
  const f = new Faces();
  [[0, 40, [-0.78, 0.62 * up, 0.34]], [-0.005, 70, [-0.74, 0.22 * up, 0.66]], [-0.01, 98, [-0.8, -0.1, 0.66]]].forEach(([ds, deg, dir], g) => {
    const root = B.on(s + ds, deg, q, -0.004).p;
    const fr = B.frame(s);
    const out = fr.b.clone().multiplyScalar(q);
    const d = fr.t.clone().multiplyScalar(dir[0]).addScaledVector(V(0, 1, 0), dir[1]).addScaledVector(out, dir[2]).normalize();
    const L = len * [0.94, 1, 0.86][g];
    const at = (k) => root.clone().addScaledVector(d, L * k).add(V(0, -0.16 * L * k * k, 0));
    parts.push(tubeOn([-0.05, 0.4, 0.9].map(at), [w * 1.4, w * 1.4, w * 0.6], () => stem, 4));
    const side = d.clone().cross(V(0, 1, 0)).normalize();
    const lift = side.clone().cross(d).normalize();
    for (let i = 0; i < n; i++) for (const a of [1, -1]) { // 上の列と下の列。根元から先へ重なる
      const k = 0.18 + (0.72 * (i + (a > 0 ? 0 : 0.5))) / n;
      const go = d.clone().multiplyScalar(0.8).addScaledVector(lift, 0.6 * a).addScaledVector(side, 0.17 * (i % 2 ? 1 : -1)).normalize();
      const wide = d.clone().addScaledVector(go, -d.dot(go)).normalize();
      leaf(f, at(k), go, wide, tuft * (1.05 - 0.55 * Math.abs(k - 0.4)), (L * 0.98) / n, a > 0 ? 0.35 : 0.1, mix(red, tip, 0.75 * k + (i % 2 ? 0.25 : 0)));
    }
    leaf(f, at(0.82), d, lift, tuft * 0.75, (L * 1.1) / n, 0.25, tip);
  });
  return [...parts, f.build(true)];
}

/** 有尾類1匹。o：newtBody の値と { zones(B), eye, mouth, fore, hind, extras(B), swim 泳ぐ種（原点が体の中心） } */
export function newt(o) {
  const B = newtBody(o);
  const parts = [zoned(B.S, B.rings, o.zones(B))];
  for (const q of [1, -1]) {
    if (o.eye) {
      const { u, deg, r, sink = 0.45, ...e } = o.eye;
      if (e.lids) parts.push(lidEye({ ...B.on(B.u(u), deg, q), t: B.frame(B.u(u)).t }, r, e));
      else parts.push(...eye(B.on(B.u(u), deg, q, -r * sink), r, { k: 8, turn: [0.1, -0.2, 0], ...e }));
    }
    const m = B.on(B.u(0.95), o.nostril?.deg ?? 62, q, 0.0003 + 0.0012 * (o.head.blunt ?? 0));
    parts.push(eyeRings(m.p, m.n, [[o.nostril?.r ?? 0.002, 0, 0x0c0a09]], { k: 5 }));
    if (o.fore) parts.push(...walker(B, q, { s: B.neck - 0.045, ...o.fore }));
    if (o.hind) parts.push(...walker(B, q, { s: B.vent + 0.02, back: true, ...o.hind }));
  }
  const m = o.mouth;
  parts.push(B.mouth((m.pts ?? [[1, 101], [0.9, 101], [0.55, 101], [(m.end ?? 0.3) + 0.12, 101], [m.end ?? 0.3, 97]]).map(([k, d]) => [B.u(k), d]), m.w ?? 0.0018, m.hex, m.lift ?? 0.0007));
  parts.push(...(o.extras?.(B) ?? []).flat());
  fitLength(centerZ(parts));
  return o.swim ? floating(parts) : done(parts);
}
export { Faces, V, curve, smooth, tubeOn };
