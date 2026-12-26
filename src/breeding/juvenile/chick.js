import { Mesh, both, lerp3, mix, rand } from './kit.js';
import { skin, leg } from './skin.js';
import { LIMB, POSE_MODE } from '../../expedition/creaturePose.js';

/**
 * 鳥のひな。寸法は胴の長さを1前後に取り、最後に高さか長さの大きいほうを1にそろえる（足の裏が y=0）。
 *   body [前後の半径, 高さの半径, 半幅]・pitch 体の起こし（0 水平 → 1.4 直立） / c 胴 [背, 体側, 腹]・z・s・d は胴の模様（t 0 尾 → 1 胸）
 *   neck [前, 上, 太さ] 胴の中心から頭の中心まで・neckC / head 半径・hc 頭 [上, 横, 下]・hz・hs・hd は頭の模様（t 0 うなじ → 1 顔）
 *   bill [形, 長さ, 幅, 色, 先の色]：cone 短い円すい・duck 平たい・hook 先が鉤・long 細長い（下曲がり S.bend）・spoon へら・shoe 幅広・parrot 鉤形で厚い・gape 口を開けてねだる（色 = 縁, 先の色 = 口の中）
 *   eye 半径（負なら閉じた目）・iris・ring 目の周りの色 / legs [長さ, 太さ, 色, 前へのずれ]・foot web 水かき・toe 指・fold すわって足を前に出す / wing 大きさ（0 で無し）・wingC・flip ペンギンの翼
 *   fluff 綿羽の房 [数, 長さ, 色] / tuft まばらな綿毛や羽鞘 [数, 長さ, 色, 太さ]（頭と背） / crest 頭の毛 [数, 長さ, 色] / tail 尾 [長さ, 色]
 */
export function chick(c, S) {
  const m = new Mesh();
  const [a, b, w] = S.body;
  const p = S.pitch ?? 0.25;
  const [cp, sp] = [Math.cos(p), Math.sin(p)];
  const [ll, lr = 0.02, lhex = 0x5a5048, ldx = 0] = S.legs;
  const fold = S.foot === 'fold';
  const By = fold ? b * 0.92 : ll + b * Math.abs(cp) * 0.86 + a * Math.abs(sp) * 0.72;
  const U = [[-1, 0.12], [-0.8, 0.56], [-0.35, 0.96], [0.15, 1], [0.62, 0.82], [0.95, 0.36]];
  const sk = skin(m, U.map(([u, r]) => [cp * a * u, By + sp * a * u, b * r, b * r * (S.belly ?? 1.04), w * r]), S);
  const [nx, ny, nr = S.head * 0.6] = S.neck;
  const H = [nx, By + ny];
  const R = S.head;
  const [c0] = [S.c].flat();
  // 首
  const from = [cp * a * 0.42, By + sp * a * 0.42 + b * 0.18, 0];
  const nk = S.neckC ?? [S.c].flat()[1] ?? c0;
  const mid = lerp3(from, [H[0], H[1], 0], 0.52);
  if (S.ess) mid[0] += S.ess;
  m.tube([from, mid, [H[0] - R * 0.15, H[1] - R * 0.2, 0]], [nr * 1.5, nr, nr * 0.95], (j, i) => (Array.isArray(nk) ? nk[(i + j) % nk.length] : nk), { n: 7, cap0: false, cap1: false });
  // 頭
  const hc = S.hc ?? S.c;
  const hs = skin(m, [[-1, 0.2], [-0.78, 0.66], [-0.2, 1], [0.35, 0.94], [0.78, 0.6], [0.98, 0.22]].map(([u, r]) => [H[0] + R * u * 1.08, H[1] - (u > 0 ? u * R * 0.14 : 0), R * r * 0.98, R * r * 0.88, R * r * 0.94]), { c: hc, z: S.hz, s: S.hs, d: S.hd });
  beak(m, [H[0] + R * 0.86, H[1] - R * 0.16], R, S);
  const er = Math.abs(S.eye ?? 0.04);
  const et = S.et ?? 0.63;
  const ev = S.ev ?? 0.4;
  both((s) => {
    const n = hs.normal(et, ev, s);
    const o = hs.at(et, ev, s);
    if (S.eye < 0) { m.ball(o.map((q, i) => q - n[i] * er * 0.55), [er, er * 0.9, er], S.lid ?? 0x5a4858, { n: 6, m: 4 }); return; }
    if (S.ring) m.eye(o.map((q, i) => q + n[i] * er * 0.05), n, er * 1.45, { iris: S.ring, pupil: S.ring, k: 1, shine: false, sides: 8 });
    m.eye(o.map((q, i) => q + n[i] * er * 0.3), n, er, { iris: S.iris ?? 0x2a1c14, k: S.pk ?? 0.72, sides: 7 });
  });
  if (S.face) both((s) => { const n = hs.normal(0.76, 0.42, s); m.eye(hs.at(0.72, 0.44, s).map((q, i) => q - n[i] * R * 0.1), n, R * 0.62, { iris: S.face, pupil: S.face, k: 1, shine: false, sides: 9 }); });
  // 脚
  if (fold) both((s) => {
    const hip = [cp * a * 0.1, b * 0.5, s * w * 0.62];
    leg(m, [hip, [a * 0.5 + ldx, b * 0.32, s * w * 0.95], [a * 0.42 + ldx, 0.02, s * w * 0.7], [a * 0.42 + ldx + ll, 0.014, s * w * 0.8]], [lr * 1.7, lr * 1.4, lr, lr * 0.9], lhex, { toes: 3, toe: ll * 0.75, spread: 0.5, dir: [1, 0, s * 0.2] });
  });
  else both((s) => {
    const z = w * (S.stance ?? 0.5);
    const x = S.hip ?? -a * 0.08;
    const top = By - b * 0.62 - (sp > 0.8 ? a * 0.5 : 0);
    const k = s > 0 ? LIMB.LEG : LIMB.LEG_R;
    const long = ll > 0.28;
    const pts = long ? [[x, top, s * z], [x - 0.035, ll * 0.52, s * z], [x + 0.015 + ldx, lr * 0.6, s * z]] : [[x, Math.max(top, ll * 0.7), s * z], [x + 0.01 + ldx, lr * 0.6, s * z]];
    leg(m, pts, long ? [lr * 1.3, lr * 1.35, lr] : [lr * 1.35, lr], lhex, { n: 5, toes: 3, toe: S.toe ?? 0.11, spread: 0.55, dir: [1, 0, s * 0.12], web: S.foot === 'web' ? S.webC ?? mix(lhex, 0xffffff, 0.12) : null, k });
  });
  // 翼
  const ws = S.wing ?? 1;
  const wh = S.wingC ?? c0;
  const turn = (q) => [q[0] * cp - q[1] * sp, q[0] * sp + q[1] * cp, q[2]];
  if (S.flip) both((s) => {
    const o = sk.at(0.78, 0.42, s, -0.01);
    const L = S.flip;
    const rows = [[0, 0.055], [0.35, 0.075], [0.75, 0.06], [1, 0.02]].map(([u, h]) => { const q = [o[0] - 0.05 * u, o[1] - L * u * 0.93, o[2] + s * (0.03 + L * 0.42 * u)]; return [[q[0] + h, q[1], q[2]], [q[0], q[1], q[2] + s * 0.016 * (1 - u * 0.6)], [q[0] - h, q[1], q[2]], [q[0], q[1], q[2] - s * 0.016 * (1 - u * 0.6)]]; });
    m.loft(rows, wh, { k: LIMB.WING, tag: (j) => [0, 0.35, 0.75, 1][j] * L });
  });
  else if (ws) both((s) => { const o = sk.at(0.52, S.wv ?? 0.44, s); m.ball([o[0], o[1], o[2] - s * w * 0.05], [a * 0.42 * ws, b * 0.4 * ws, w * 0.17], (u) => (u < 0.3 ? mix(wh, 0x000000, 0.1) : wh), { n: 7, m: 4, turn }); });
  if (S.tail) { const o = sk.at(0.03, 0.3, 1, 0); both((s) => m.sheet([o[0] + 0.03, o[1] + 0.02, 0], [o[0] + 0.02, o[1], s * w * 0.35], [o[0] - S.tail[0] * cp, o[1] - S.tail[0] * sp, s * w * 0.2], S.tail[1])); }
  // 綿羽：房は体の面から寝かせて生やす
  const grow = (k0, n, len, hex, r, head) => {
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      const u = head ? 0.12 + ((i * 0.618) % 1) * 0.42 : 0.07 + ((i * 0.618) % 1) * 0.86;
      const v = ((i * 0.377 + 0.05) % 1) * (head ? 0.42 : S.cover ?? 0.8);
      const g = Math.max(0.04, v);
      const [o, d] = [k0.at(u, g, s, -0.004), k0.normal(u, g, s)];
      const back = head ? 0.35 : 0.8;
      const l = len * (0.75 + rand(i, 5) * 0.5);
      m.cone(o, [o[0] + (d[0] * 0.75 - back * cp) * l, o[1] + (d[1] * 0.75 - back * sp * 0.7) * l, o[2] + d[2] * 0.75 * l], r, i % 3 ? hex : mix(hex, 0xffffff, 0.22), 3);
    }
  };
  if (S.fluff) { const [n, len, hex = c0] = S.fluff; grow(sk, n, len, hex, len * 0.55, false); if (S.hfluff !== 0) grow(hs, Math.round(n / 4), len * 0.7, S.hfluff ?? [hc].flat()[0], len * 0.4, true); }
  if (S.tuft) { const [n, len, hex, r = 0.01] = S.tuft; grow(sk, Math.round(n * 0.65), len, hex, r, false); grow(hs, Math.round(n * 0.35), len, hex, r, true); }
  if (S.crest) for (let i = 0; i < S.crest[0]; i++) { const u = 0.18 + (i / S.crest[0]) * 0.42; const s = i % 2 ? 1 : -1; const o = hs.at(u, 0.12, s, -0.004); m.cone(o, [o[0] - S.crest[1] * 0.45, o[1] + S.crest[1], o[2] + s * S.crest[1] * 0.25], 0.012, S.crest[2], 3); }
  fit(m);
  return { parts: [m.build()], mode: S.flip ? 3 : fold ? 3 : POSE_MODE.stilt };
}

/** くちばし。o 付け根 [x, y]、R 頭の半径 */
function beak(m, o, R, S) {
  const [type, L, W, hex, tip = hex] = S.bill;
  const [x, y] = o;
  const ringAt = (u, dy, h, w) => [[x + L * u, y + dy + h, 0], [x + L * u, y + dy + h * 0.35, w], [x + L * u, y + dy - h, w * 0.7], [x + L * u, y + dy - h, -w * 0.7], [x + L * u, y + dy + h * 0.35, -w]];
  const loft = (rows) => m.loft(rows.map((q) => ringAt(...q)), (j, i) => { const h = j >= rows.length - 1 - (S.billTip ?? 1) ? tip : hex; return i === 2 ? mix(h, 0x000000, 0.18) : h; }, { cap0: false });
  if (type === 'duck') return loft([[-0.25, 0, W * 0.75, W * 0.95], [0.3, -0.01, W * 0.48, W * 0.88], [0.75, -0.016, W * 0.3, W], [1, -0.022, W * 0.12, W * 0.55]]);
  if (type === 'hook') return loft([[-0.2, 0, W, W * 0.8], [0.4, 0, W * 0.78, W * 0.62], [0.8, -W * 0.18, W * 0.6, W * 0.42], [0.92, -W * 1.05, W * 0.12, W * 0.08]]);
  if (type === 'parrot') return loft([[-0.25, 0, W * 1.1, W * 0.85], [0.35, W * 0.02, W * 1.05, W * 0.75], [0.8, -W * 0.45, W * 0.75, W * 0.5], [0.78, -W * 1.6, W * 0.12, W * 0.1]]);
  if (type === 'shoe') return loft([[-0.2, 0, W * 0.72, W], [0.35, -W * 0.05, W * 0.6, W * 1.08], [0.82, -W * 0.12, W * 0.42, W * 0.9], [1, -W * 0.5, W * 0.12, W * 0.25]]);
  if (type === 'spoon') return loft([[-0.15, 0, W * 0.5, W * 0.6], [0.45, -0.01, W * 0.2, W * 0.42], [0.8, -0.02, W * 0.14, W * 1.05], [1, -0.024, W * 0.06, W * 0.6]]);
  if (type === 'long') { const b = S.bend ?? 0; return loft([[-0.12, 0, W, W], [0.35, -b * 0.12, W * 0.62, W * 0.62], [0.72, -b * 0.5, W * 0.42, W * 0.42], [1, -b, W * 0.12, W * 0.12]]); }
  if (type === 'gape') {
    // 上下のくちばしを開き、口の中と縁（口角の黄色いふくらみ）を見せる
    const g = S.gape ?? 0.5;
    const back = [x - R * 0.45, y - R * 0.02, 0];
    for (const e of [1, -1]) {
      const t = [x + L * Math.cos(g * (e > 0 ? 1.15 : 0.5)), y + e * L * Math.sin(g * (e > 0 ? 1.15 : 0.7)), 0];
      const q = (s) => [x - R * 0.2, y - R * 0.05 + e * W * 0.12, s * W];
      const midS = (s) => { const v = lerp3(q(s), t, 0.55); return [v[0], v[1], s * W * 0.62]; };
      both((s) => {
        m.out([x - R, y - e * L, 0], back, q(s), midS(s), tip);
        m.out([x - R, y - e * L, 0], back, midS(s), t, tip);
        const up = (v, k = 1) => [v[0] + 0.004, v[1] + e * W * 0.3 * k, v[2] * 1.06];
        const ridge = [x - R * 0.15, y + e * W * 0.75, 0];
        m.sheet(q(s), midS(s), up(q(s)), hex); m.sheet(midS(s), up(midS(s), 0.7), up(q(s)), hex);
        m.sheet(midS(s), t, up(midS(s), 0.7), hex);
        m.out(back, ridge, up(q(s)), up(midS(s), 0.7), S.billC ?? hex); m.out(back, ridge, up(midS(s), 0.7), t, S.billC ?? hex);
      });
    }
    return null;
  }
  return loft([[-0.2, 0, W, W], [0.4, -0.004, W * 0.72, W * 0.7], [1, -W * 0.35, W * 0.1, W * 0.1]]);
}

/** 足の裏を y=0、いちばん長い辺を1にそろえる */
export function fit(m, size = 1) {
  const lo = [9, 9, 9];
  const hi = [-9, -9, -9];
  m.pos.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
  const k = size / Math.max(...hi.map((v, i) => v - lo[i]));
  const o = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  m.pos = m.pos.map((v, i) => (v - o[i % 3]) * k);
}

