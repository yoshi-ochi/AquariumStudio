import { times, rng } from './kit.js';

/** 家具どうしで使い回す小さな部品と、看板の絵 */
export const WOOD = 0xa9774a;
export const DARKWOOD = 0x6a4528;
export const STEEL = 0xb4bcc2;
export const IRON = 0x3a4046;
export const WHITE = 0xf2f3f0;
export const NAVY = 0x123f63;
export const SEA = 0x2a8fc0;
const TAU = Math.PI * 2;

/** 四隅の脚 */
export function legs(k, w, d, h, r, c, o = {}) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(r, h, c, sx * (w / 2 - r), o.y ?? 0, sz * (d / 2 - r), { seg: 8, ...o });
}

/** 根元から上へ伸びて外（+z）へしなる葉 */
export function blade(k, len, wid, c, x, y, z, { lean = 0.4, bend = 1.2, ...o } = {}) {
  const line = [[0, 0]];
  times(8, (i) => {
    const a = lean + (bend * i) / 7;
    const [Y, Z] = line.at(-1);
    line.push([Y + (Math.cos(a) * len) / 8, Z + (Math.sin(a) * len) / 8]);
  });
  k.surf(2, 8, (u, v) => {
    const [Y, Z] = line[Math.round(v * 8)];
    const w = wid * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.88)) ** 0.8;
    return [(u - 0.5) * w, Y + Math.abs(u - 0.5) * w * 0.35, Z];
  }, c, x, y, z, o);
}

/** 羽のように小葉が並ぶ葉（ヤシ・シダ） */
export function frond(k, len, wid, c, x, y, z, { lean = 0.5, bend = 1.4, n = 12, ...o } = {}) {
  const pts = [[0, 0, lean]];
  times(n, (i) => {
    const a = lean + (bend * (i + 1)) / n;
    const [Y, Z] = pts.at(-1);
    pts.push([Y + (Math.cos(a) * len) / n, Z + (Math.sin(a) * len) / n, a]);
  });
  k.at(x, y, z, o, () => {
    k.tube(pts.filter((_, i) => i % 3 === 0).map(([Y, Z]) => [0, Y, Z]), len * 0.008, c, { seg: 4, m: 'sheet' });
    for (const side of [-1, 1]) for (let i = 1; i <= n; i++) {
      const [Y, Z, a] = pts[i];
      const w = wid * Math.sin(Math.PI * (0.1 + (0.86 * i) / n)) ** 0.7;
      const t = (len / n) * 0.85;
      k.surf(1, 2, (u, v) => [side * w * v, Y - Math.cos(a) * t * (u - 0.5) * (1 - v * 0.9) - w * 0.35 * v * v, Z + Math.sin(a) * t * (0.5 - u) * (1 - v * 0.9) + w * 0.35 * v], c);
    }
  });
}

/** 曲がった幹のヤシの木。上端の高さは葉も入れて およそ h */
export function palm(k, h, x, z, { lean = 0.15, ry = 0, y = 0, n = 9, len = 1 } = {}) {
  const th = h * 0.82 - y;
  k.at(x, y, z, { ry }, () => {
    const at = (t) => [lean * t * t, th * t, 0];
    times(9, (i) => k.cyl(0.075 - i * 0.004, th / 9 + 0.01, i % 2 ? 0x9a7a52 : 0x86683f, ...at(i / 9), { seg: 9, top: 0.085 - i * 0.004, rz: -lean * (i / 9) * 0.8 }));
    times(n, (i) => frond(k, len * (0.85 + (i % 3) * 0.1), 0.24 * len, i % 2 ? 0x3f8a3c : 0x54a04a, ...at(1), { ry: (i / n) * TAU, lean: 0.55 + (i % 3) * 0.22, bend: 1.5 }));
    for (const a of [0, 2.1, 4.2]) k.ball(0.075, 0x6a4a2a, lean + Math.cos(a) * 0.1, th - 0.06, Math.sin(a) * 0.1, { seg: 10 });
  });
}

/** 植木鉢（土まで） */
export function pot(k, r, h, c, x, z, o = {}) {
  k.lathe([[0.001, 0], [r * 0.72, 0], [r * 0.95, h * 0.9], [r, h * 0.9], [r, h], [r * 0.88, h], [r * 0.86, h * 0.9]], c, x, 0, z, o);
  k.cyl(r * 0.88, 0.02, 0x3a2a1c, x, h * 0.88, z);
}

/** ずんぐりした魚・海獣のぬいぐるみ。kind：shark / seal / penguin / whale（顔は +z） */
export function plush(k, kind, s, x, y, z, o = {}) {
  const c = { shark: 0x6f8fa8, seal: 0xf0ece2, penguin: 0x2f3a48, whale: 0x3f78b8 }[kind];
  k.at(x, y, z, { ...o, s }, () => {
    if (kind === 'penguin') {
      k.ball(0.5, c, 0, 0.55, 0, { s: [0.85, 1.1, 0.8] }).ball(0.42, WHITE, 0, 0.5, 0.13, { s: [0.8, 1, 0.75] });
      k.cyl(0.09, 0.18, 0xf0a030, 0, 0.78, 0.38, { rx: Math.PI / 2, top: 0.01, seg: 8 });
      for (const sx of [-1, 1]) k.ball(0.2, c, sx * 0.44, 0.52, 0, { s: [0.35, 1.3, 0.7], rz: sx * 0.35, seg: 8 }).ball(0.13, 0xf0a030, sx * 0.2, 0.06, 0.18, { s: [1, 0.5, 1.4], seg: 8 });
    } else {
      k.ball(0.5, c, 0, 0.42, 0, { s: [0.9, 0.8, 1.35] }).ball(0.44, WHITE, 0, 0.34, 0.08, { s: [0.88, 0.72, 1.35] });
      for (const sx of [-1, 1]) k.ball(0.2, c, sx * 0.5, 0.25, 0.1, { s: [1.3, 0.3, 0.8], rz: -sx * 0.4, seg: 8 }).ball(0.2, c, sx * 0.17, 0.45, -0.75, { s: kind === 'shark' ? [0.4, 1.4, 0.7] : [1.1, 0.3, 0.8], ry: sx * 0.5, seg: 8 });
      if (kind === 'shark') k.cyl(0.18, 0.36, c, 0, 0.72, -0.1, { top: 0.02, rx: -0.4, seg: 8, s: [0.35, 1, 1] });
      if (kind === 'seal') k.ball(0.07, 0x3a3030, 0, 0.5, 0.66, { seg: 8 });
    }
    const [ey, ez, ex] = kind === 'penguin' ? [0.88, 0.34, 0.15] : [0.55, 0.52, 0.22];
    for (const sx of [-1, 1]) k.ball(0.055, 0x15181c, sx * ex, ey, ez, { seg: 8, m: 'gloss' });
  });
}

/** 標本びん（中に小さな生き物の影） */
export function jar(k, r, h, x, y, z, i = 0) {
  k.cyl(r, h, 0xdff0ee, x, y, z, { m: 'glass', seg: 14 });
  k.cyl(r * 0.92, h * 0.82, [0xe8dfa8, 0xf2ecc8], x, y + 0.004, z, { m: 'glass', seg: 14 });
  k.cyl(r * 1.04, h * 0.1, i % 3 ? 0x2c3238 : 0xe6e6e0, x, y + h, z, { seg: 14 });
  const c = [0xd8c8a8, 0xc8a088, 0xe0d8c8, 0xb8a8a0][i % 4];
  if (i % 3 === 0) k.ball(r * 0.4, c, x, y + h * 0.45, z, { s: [0.6, h / r / 2.2, 0.9], seg: 8 }).ball(r * 0.25, c, x, y + h * 0.14, z, { s: [0.3, 1, 1.4], seg: 6 });
  else if (i % 3 === 1) {
    k.dome(r * 0.55, c, x, y + h * 0.5, z, { seg: 10 });
    times(5, (j) => k.rod([x + Math.cos(j * 1.26) * r * 0.35, y + h * 0.52, z + Math.sin(j * 1.26) * r * 0.35], [x + Math.cos(j * 1.26 + 0.6) * r * 0.45, y + h * 0.1, z + Math.sin(j * 1.26 + 0.6) * r * 0.45], r * 0.06, c, { seg: 5 }));
  } else k.ring(r * 0.42, r * 0.15, c, x, y + h * 0.4, z, { seg: 14, arc: 5, rx: 0.5 });
}

/** 枝サンゴ（根元から枝分かれする棒） */
export function coral(k, h, c, x, y, z, { seed = 1, r = 0.03, m = 'solid', depth = 3 } = {}) {
  const rand = rng(seed);
  const grow = (p, a, tilt, len, rad, d) => {
    const q = [p[0] + Math.sin(tilt) * Math.cos(a) * len, p[1] + Math.cos(tilt) * len, p[2] + Math.sin(tilt) * Math.sin(a) * len];
    k.rod(p, q, rad, c, { top: rad * 0.75, m, seg: 7 }).ball(rad * 0.76, c, ...q, { m, seg: 7, rows: 5 });
    if (d) times(d === depth ? 4 : 2, (i) => grow(q, d === depth ? i * 1.57 + rand() : a + (i ? 1 : -1) * (0.5 + rand() * 0.6), 0.25 + rand() * 0.5, len * (0.72 + rand() * 0.2), rad * 0.75, d - 1));
  };
  grow([x, y, z], 0, 0, h * 0.3, r, depth);
}

/** 巻き貝 */
export function whelk(k, s, c, x, y, z, o = {}) {
  k.at(x, y, z, { ...o, s }, () => times(6, (i) => k.ball(0.5 * 0.72 ** i, i % 2 ? c : WHITE, 0, 0.35 + (1 - 0.72 ** i) * 1.35, 0, { s: [1, 0.75, 1], seg: 12, rows: 7 })));
}

/** 二枚貝の殻1枚。口の縁が波打つ。蝶番が原点、+z へ開く。lift：起こす角度 */
export function shell(k, w, d, c, x, y, z, { ribs = 5, wave = 0.08, deep = 0.3, ...o } = {}) {
  k.surf(ribs * 8, 8, (u, v) => {
    const a = (u - 0.5) * Math.PI * 0.98;
    const rib = Math.cos(u * ribs * TAU);
    const r = v * (1 + wave * rib * v);
    return [Math.sin(a) * r * (w / 2), -Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.08)) * deep * (1 + 0.12 * rib) + deep * v * 0.6, (Math.cos(a) * r * 0.86 + 0.1 * v) * d];
  }, c, x, y, z, o);
}

/** 提灯 */
export function lantern(k, r, x, y, z, c = 0xf0563c, o = {}) {
  k.lathe([[r * 0.55, -r], [r * 0.86, -r * 0.7], [r, 0], [r * 0.86, r * 0.7], [r * 0.55, r]], c, x, y, z, { m: 'glow', ...o });
  times(5, (i) => k.ring(r * [0.76, 0.95, 1, 0.95, 0.76][i], r * 0.018, 0x8a2a1c, x, y + (i - 2) * r * 0.38, z, { rx: Math.PI / 2, rs: 4, seg: 18 }));
  for (const s of [-1, 1]) k.cyl(r * 0.56, r * 0.14, 0x1c1614, x, y + s * r - r * 0.07, z);
}

// ---- 看板の絵 ---------------------------------------------------------------------

export const FONT = '"M PLUS Rounded 1c", system-ui, sans-serif';
/** 文字を枠の幅に収めて描く */
export function text(g, s, x, y, size, color, { align = 'center', max, weight = 800, font = FONT } = {}) {
  g.font = `${weight} ${size}px ${font}`;
  const w = g.measureText(s).width;
  if (max && w > max) g.font = `${weight} ${(size * max) / w}px ${font}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
/** 縦書き */
export const column = (g, s, x, y, size, color) => [...s].forEach((ch, i) => text(g, ch, x, y + i * size * 1.08, size, color));
/** 横向きの魚の影（頭は左） */
export function fish(g, x, y, len, color, { flip = false, eye = '#fff', tall = 0.42 } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(flip ? -len : len, len);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-0.5, 0);
  g.bezierCurveTo(-0.3, -tall * 0.75, 0.1, -tall * 0.75, 0.3, -0.03);
  g.lineTo(0.5, -tall * 0.5);
  g.lineTo(0.44, 0);
  g.lineTo(0.5, tall * 0.5);
  g.lineTo(0.3, 0.03);
  g.bezierCurveTo(0.1, tall * 0.75, -0.3, tall * 0.75, -0.5, 0);
  g.fill();
  g.beginPath();
  g.arc(-0.33, -0.05, 0.03, 0, TAU);
  g.fillStyle = eye;
  g.fill();
  g.restore();
}
/** 文章の代わりの線 */
export function lines(g, x, y, w, n, step, color) {
  g.fillStyle = color;
  times(n, (i) => g.fillRect(x, y + i * step, i === n - 1 ? w * 0.6 : w, step * 0.32));
}
/** 地の色（上から下へ） */
export function ground(g, w, h, a, b = a) {
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, a);
  f.addColorStop(1, b);
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
}
export function disc(g, x, y, r, color, ring) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  if (color) (g.fillStyle = color), g.fill();
  if (ring) (g.strokeStyle = ring[0]), (g.lineWidth = ring[1]), g.stroke();
}
