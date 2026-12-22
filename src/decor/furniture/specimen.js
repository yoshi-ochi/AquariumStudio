import { t } from '../../i18n/i18n.js';
import { times, rng } from './kit.js';
import { WOOD, DARKWOOD, STEEL, IRON, WHITE, NAVY, legs, jar, coral, whelk, shell, text, fish, lines, ground, disc } from './parts.js';

const PI = Math.PI;
const BONE = [0xd8ccb0, 0xf2ead6];

/** クジラ・イルカの全身骨格（頭は -x）。L：全長、H：背骨の高さ、top：天井 */
function skeleton(k, { L, H, top, skull, ribs, girth, beak }) {
  const n = Math.round(ribs * 2.7);
  const x0 = -L / 2 + skull;
  const spine = (q) => [x0 + (L / 2 - 0.02 * L - x0) * q, H + Math.sin(q * PI) * L * 0.025 - q * q * L * 0.02, 0];
  times(n, (i) => {
    const q = i / (n - 1);
    const [x, y] = spine(q);
    const r = L * 0.013 * (1.1 - q * 0.8);
    k.cyl(r, (L / n) * 0.62, BONE, x + (L / n) * 0.3, y, 0, { rz: PI / 2, seg: 8 });
    if (q < 0.86) k.box(r * 0.6, r * (4.2 - q * 3), r * 0.35, BONE, x, y + r * 0.6, 0, { rz: -0.35 });
    if (q > 0.12 && q < 0.75) for (const s of [-1, 1]) k.box(r * 0.7, r * (3.6 - q * 3.4), r * 0.3, BONE, x, y, s * r * 0.7, { rx: s * 1.5 });
    if (q > 0.55 && q < 0.92) k.box(r * 0.5, r * 2, r * 0.3, BONE, x, y - r * 2.6, 0);
  });
  // 肋骨
  times(ribs, (i) => {
    const q = 0.06 + (i / ribs) * 0.36;
    const [x, y] = spine(q);
    const g = girth * (0.62 + Math.sin(((i + 1) / (ribs + 1)) * PI) * 0.38);
    for (const s of [-1, 1]) k.tube([[x, y, s * 0.01], [x + g * 0.12, y - g * 0.2, s * g * 0.62], [x + g * 0.3, y - g * 0.85, s * g * 0.66], [x + g * 0.42, y - g * 1.35, s * g * 0.24]], L * 0.0045, 0xe8dec6, { n: 10, seg: 5 });
  });
  // 頭骨：丸い脳頭蓋と、先の細い上あご・下あご
  const [sx, sy] = spine(0);
  const c = skull * 0.24;
  k.ball(c, BONE, sx - c * 0.8, sy, 0, { s: [1, 0.85, 1.15], seg: 16 });
  k.surf(10, 12, (u, v) => {
    const a = u * PI * 2;
    const w = c * (1.02 - v * 0.94) * (beak ? 1 - Math.sin(v * PI) * 0.4 : 1);
    return [sx - c * 1.1 - v * (skull - c * 1.15), sy - c * 0.25 + Math.sin(a) * w * 0.42 + Math.sin(v * PI) * skull * (beak ? -0.02 : 0.1) - v * c * 0.35, Math.cos(a) * w];
  }, 0xece2cc, 0, 0, 0, { m: 'solid' });
  for (const s of [-1, 1]) {
    k.tube([[sx - c * 0.5, sy - c * 0.8, s * c * 0.95], [sx - skull * 0.5, sy - c * (beak ? 0.85 : 1.05), s * c * (beak ? 0.5 : 1.15)], [sx - skull * 0.98, sy - c * 0.85, s * c * 0.08]], c * 0.12, 0xe8dec6, { n: 14 });
    k.ball(c * 0.2, 0x4a4034, sx - c * 1.15, sy - c * 0.1, s * c * 1.02, { s: [1.2, 0.8, 0.4], seg: 8 });
    if (beak) times(9, (i) => k.cyl(c * 0.035, c * 0.13, WHITE, sx - skull * (0.5 + i * 0.05), sy - c * 0.86, s * c * (0.44 - i * 0.04), { seg: 5, top: 0.001 }));
    // 前びれ（肩甲骨・腕・指）
    const [fx, fy] = spine(0.1);
    const f = girth * 0.95;
    k.slab([[0, 0], [f * 0.42, f * 0.2], [f * 0.32, f * 0.5], [-f * 0.05, f * 0.45]], f * 0.04, BONE, fx, fy - f * 0.75, s * girth * 0.72);
    k.rod([fx + f * 0.05, fy - f * 0.72, s * girth * 0.74], [fx + f * 0.18, fy - f, s * girth * 0.9], f * 0.06, 0xe8dec6);
    times(4, (i) => k.rod([fx + f * (0.16 + i * 0.04), fy - f, s * girth * 0.9], [fx + f * (0.5 + i * 0.16), fy - f * (1.42 - i * 0.05), s * girth * (1.25 - i * 0.05)], f * 0.024, 0xe8dec6, { seg: 5 }));
  }
  // 天井からのワイヤー
  for (const q of [0.02, 0.4, 0.8]) for (const s of [-1, 1]) k.rod(spine(q), [spine(q)[0], top, s * girth * 0.5], 0.004, 0x8a9298, { seg: 4 });
  k.rod([sx - skull * 0.55, sy, 0], [sx - skull * 0.55, top, 0], 0.004, 0x8a9298, { seg: 4 });
}

/** 光る解説板の絵 */
function guide(g, W, H, title, latin, hue) {
  ground(g, W, H, hue[0], hue[1]);
  fish(g, W * 0.3, H * 0.52, W * 0.46, '#ffffff', { eye: hue[1] });
  times(3, (i) => (g.fillStyle = hue[1], g.fillRect(W * (0.2 + i * 0.075), H * 0.4, W * 0.018, H * 0.24)));
  text(g, title, W * 0.58, H * 0.24, H * 0.15, '#ffffff', { align: 'left', max: W * 0.38 });
  text(g, latin, W * 0.58, H * 0.39, H * 0.075, '#cfeeff', { align: 'left', max: W * 0.38, weight: 500 });
  lines(g, W * 0.58, H * 0.5, W * 0.36, 4, H * 0.1, 'rgba(255,255,255,.75)');
}

export const SPECIMEN = {
  glowPanel(k, { w }) {
    for (const sx of [-1, 1]) k.box(0.05, 0.85, 0.05, IRON, sx * (w / 2 - 0.2), 0, -0.05, { m: 'metal' }).box(0.08, 0.02, 0.4, IRON, sx * (w / 2 - 0.2), 0, 0);
    k.at(0, 0.8, 0, { rx: -0.6 }, () => {
      k.soft(w, 0.5, 0.06, 0x20262c, 0, -0.12, 0, { r: 0.02 });
      k.art(w - 0.06, 0.44, 0, 0.13, 0.032, (g, W, H) => guide(g, W, H, t('クマノミ'), 'Amphiprion clarkii', ['#2a9ad0', '#0f4a78']), { lit: true });
    });
  },
  glowPanelBig(k, { w }) {
    k.box(w, 2.05, 0.12, 0x20262c, 0, 0.04, 0).box(w - 0.3, 0.04, 0.34, IRON, 0, 0, 0);
    k.art(w - 0.1, 1.93, 0, 1.06, 0.062, (g, W, H) => {
      ground(g, W, H, '#4ac0e8', '#07243f');
      text(g, t('海の深さとくらし'), W / 2, H * 0.08, H * 0.075, '#ffffff', { max: W * 0.86 });
      const zone = ['0 m', '200 m', '1000 m', '4000 m'];
      zone.forEach((s, i) => {
        const y = H * (0.18 + i * 0.21);
        g.fillStyle = 'rgba(255,255,255,.4)';
        g.fillRect(W * 0.05, y, W * 0.9, H * 0.003);
        text(g, s, W * 0.06, y + H * 0.028, H * 0.032, '#ffffff', { align: 'left' });
        lines(g, W * 0.68, y + H * 0.05, W * 0.26, 3, H * 0.034, 'rgba(255,255,255,.55)');
      });
      times(9, (i) => fish(g, W * (0.26 + (i % 3) * 0.1), H * (0.26 + Math.floor(i / 3) * 0.035), W * 0.075, '#e8faff'));
      fish(g, W * 0.4, H * 0.48, W * 0.36, '#ffd08a', { flip: true });
      fish(g, W * 0.36, H * 0.7, W * 0.24, '#c89af0');
      disc(g, W * 0.24, H * 0.64, W * 0.012, '#fff6a0');
      g.fillStyle = '#ffb0c8';
      g.beginPath();
      g.arc(W * 0.42, H * 0.9, W * 0.06, PI, 0);
      g.fill();
      times(4, (i) => g.fillRect(W * (0.37 + i * 0.03), H * 0.9, W * 0.008, H * 0.05));
    }, { lit: true });
  },
  keeperBoard(k, { w }) {
    for (const s of [-1, 1]) k.rod([s * (w / 2 - 0.06), 0, 0.22], [s * (w / 2 - 0.12), 1.68, -0.02], 0.02, WOOD).rod([s * (w / 2 - 0.06), 0, -0.26], [s * (w / 2 - 0.12), 1.6, -0.03], 0.018, WOOD);
    k.at(0, 0.62, 0.135, { rx: -0.14 }, () => {
      k.box(w - 0.06, 0.94, 0.03, WOOD, 0, 0, 0).box(w - 0.14, 0.03, 0.08, WOOD, 0, 0, 0.04);
      k.art(w - 0.14, 0.86, 0, 0.48, 0.017, (g, W, H) => {
        ground(g, W, H, '#fbfcfc');
        const F = '"Hannotate SC", "Yomogi", "M PLUS Rounded 1c", cursive';
        text(g, t('今日のごはん'), W / 2, H * 0.12, H * 0.115, '#1f6fb0', { max: W * 0.86, font: F });
        g.strokeStyle = '#f07a6a';
        g.lineWidth = H * 0.012;
        g.beginPath();
        times(25, (i) => g.lineTo(W * (0.1 + i * 0.0333), H * (0.205 + (i % 2) * 0.012)));
        g.stroke();
        [t('アジ・イカ・オキアミ'), t('11時と15時にあげます！')].forEach((s, i) => text(g, s, W * 0.08, H * (0.31 + i * 0.12), H * 0.075, '#2a3036', { align: 'left', max: W * 0.84, weight: 600, font: F }));
        fish(g, W * 0.34, H * 0.69, W * 0.36, '#ff9a4a');
        times(3, (i) => disc(g, W * (0.62 + i * 0.045), H * (0.62 - i * 0.05), W * 0.016, null, ['#4aa8d4', W * 0.007]));
        text(g, t('よく食べます'), W * 0.72, H * 0.76, H * 0.066, '#3a9a5a', { max: W * 0.42, font: F });
        text(g, '♪', W * 0.88, H * 0.62, H * 0.12, '#f07a6a');
      });
    });
    [0x2a6fc0, 0xe0483c, 0x3a9a5a].forEach((c, i) => k.rod([-0.2 + i * 0.13, 0.675, 0.17], [-0.1 + i * 0.13, 0.675, 0.17], 0.008, c));
  },
  noFlash(k) {
    aSign(k, t('フラッシュ撮影禁止'), (g, x, y, s) => {
      g.fillStyle = '#2a3036';
      g.fillRect(x - s * 0.5, y - s * 0.26, s, s * 0.62);
      g.fillRect(x - s * 0.2, y - s * 0.4, s * 0.4, s * 0.2);
      disc(g, x, y + s * 0.05, s * 0.2, '#ffffff');
      disc(g, x, y + s * 0.05, s * 0.12, '#2a3036');
      g.fillStyle = '#f2b83a';
      g.beginPath();
      for (const [a, b] of [[0.5, -0.62], [0.32, -0.34], [0.46, -0.34], [0.36, -0.08], [0.66, -0.42], [0.52, -0.42], [0.64, -0.62]]) g.lineTo(x + a * s, y + b * s);
      g.fill();
    });
  },
  noKnock(k) {
    aSign(k, t('水槽を叩かないで'), (g, x, y, s) => {
      g.fillStyle = '#9fdcf2';
      g.fillRect(x - s * 0.62, y - s * 0.45, s * 0.62, s * 0.9);
      fish(g, x - s * 0.32, y, s * 0.42, '#1f7fb4');
      // こぶし
      g.fillStyle = '#e8b088';
      g.fillRect(x + s * 0.24, y - s * 0.02, s * 0.44, s * 0.26);
      disc(g, x + s * 0.22, y + s * 0.08, s * 0.21, '#e8b088');
      g.strokeStyle = '#2a3036';
      g.lineWidth = s * 0.05;
      for (const a of [-0.5, 0, 0.5]) (g.beginPath(), g.moveTo(x + s * 0.02, y + s * (-0.14 + a * 0.2)), g.lineTo(x + s * -0.05, y + s * (-0.2 + a * 0.6)), g.stroke());
    });
  },
  whaleBones(k, { w, h }) {
    skeleton(k, { L: w, H: h - 0.62, top: h, skull: 1.35, ribs: 13, girth: 0.62 });
  },
  dolphinBones(k, { w, h }) {
    skeleton(k, { L: w, H: h - 0.7, top: h, skull: 0.52, ribs: 11, girth: 0.27, beak: true });
  },
  jarRack(k, size) {
    rack(k, size, 4, 6, 0.065);
  },
  shellShelf(k, { w, h, d }) {
    k.box(w, h, 0.03, 0x24404f, 0, 0, -d / 2 + 0.015);
    for (const s of [-1, 1]) k.box(0.04, h, d, WOOD, s * (w / 2 - 0.02), 0, 0);
    times(5, (i) => k.box(w - 0.06, 0.035, d - 0.02, WOOD, 0, 0.08 + i * 0.445, 0));
    for (const i of [1, 2, 3, 4]) k.box(w - 0.12, 0.01, 0.015, 0xffe8b8, 0, 0.068 + i * 0.445, d / 2 - 0.05, { m: 'glow' });
    const y = (i) => 0.115 + i * 0.445;
    coral(k, 0.42, 0xf0a090, -0.45, y(0), 0, { seed: 3, r: 0.03 });
    coral(k, 0.42, 0xf4efe4, 0.45, y(0), 0, { seed: 8, r: 0.032 });
    k.ball(0.15, 0xe8dcc0, 0, y(0) + 0.1, 0, { s: [1, 0.72, 1] });
    whelk(k, 0.2, 0xd8905a, -0.42, y(1), 0.02, { rz: 0.5 });
    shell(k, 0.36, 0.2, 0xf6c8c0, 0.02, y(1) + 0.06, 0, { ribs: 7, rx: -1.2, deep: 0.05 });
    whelk(k, 0.22, 0xb87a8a, 0.38, y(1), 0, { rz: -0.4 });
    times(5, (i) => (i % 2 ? whelk(k, 0.1, [0xc8a06a, 0x8a6a9a][i % 2], -0.48 + i * 0.24, y(2), 0.04, { rz: 0.7 }) : shell(k, 0.17, 0.12, [0xffe0c0, 0xe8b0b8, 0xd8e4ee][i / 2], -0.48 + i * 0.24, y(2) + 0.03, 0, { rx: -1.2, deep: 0.03 })));
    k.ring(0.1, 0.045, 0xe8c09a, -0.38, y(3) + 0.12, 0, { arc: 5.2 }).ball(0.075, 0xe8c09a, -0.31, y(3) + 0.09, 0);
    coral(k, 0.34, 0xd8586a, 0.08, y(3), 0, { seed: 12, r: 0.022 });
    k.ball(0.1, 0x9a7aa8, 0.44, y(3) + 0.06, 0, { s: [1, 0.65, 1] });
  },
  microscopeDesk(k, { w }) {
    k.box(w, 0.04, 0.65, 0xe8e2d4, 0, 0.72, -0.2);
    k.at(0, 0, -0.2, {}, () => legs(k, w - 0.06, 0.6, 0.72, 0.02, IRON, { m: 'metal' }));
    k.box(0.4, 0.5, 0.52, 0xc8d2d8, 0.5, 0.2, -0.2);
    times(3, (i) => k.box(0.36, 0.14, 0.01, WHITE, 0.5, 0.22 + i * 0.16, 0.062).box(0.1, 0.015, 0.015, IRON, 0.5, 0.3 + i * 0.16, 0.07));
    k.at(-0.32, 0.76, -0.16, { ry: 0.35 }, () => {
      k.soft(0.18, 0.03, 0.24, WHITE, 0, 0, 0, { r: 0.012 }).box(0.05, 0.3, 0.05, WHITE, 0, 0.02, -0.09, { rx: 0.05 }).box(0.13, 0.012, 0.13, 0x20262c, 0, 0.12, 0.02);
      k.cyl(0.032, 0.18, WHITE, 0, 0.22, 0.02, { rx: 0 }).cyl(0.012, 0.07, STEEL, 0, 0.15, 0.02, { m: 'metal' }).cyl(0.012, 0.07, STEEL, 0.02, 0.16, 0.02, { m: 'metal', rz: 0.4 });
      for (const s of [-1, 1]) k.cyl(0.017, 0.1, 0x20262c, s * 0.03, 0.38, 0.03, { rx: 0.7 }).cyl(0.026, 0.03, 0x20262c, s * 0.04, 0.09, -0.09, { rz: -s * PI / 2 });
      k.cyl(0.02, 0.012, 0xbfe8ff, 0, 0.03, 0.02, { m: 'glow' });
    });
    k.soft(0.5, 0.36, 0.03, 0x20262c, 0.26, 0.86, -0.38, { r: 0.012 }).box(0.05, 0.12, 0.04, IRON, 0.26, 0.76, -0.4);
    k.art(0.46, 0.32, 0.26, 1.04, -0.362, (g, W, H) => {
      ground(g, W, H, '#0a1c22');
      disc(g, W / 2, H / 2, H * 0.46, '#bfe6c8');
      const r = rng(4);
      times(16, (i) => disc(g, W / 2 + (r() - 0.5) * H * 0.62, H / 2 + (r() - 0.5) * H * 0.62, H * (0.02 + r() * 0.05), ['#4a9a6a', '#d8a04a', '#4a8ab8'][i % 3], ['#24503a', H * 0.006]));
    }, { lit: true });
    k.cyl(0.05, 0.012, 0xd8f0f8, 0.02, 0.76, 0, { m: 'glass' }).box(0.14, 0.02, 0.2, NAVY, -0.6, 0.76, -0.1, { ry: 0.2 });
    k.cyl(0.17, 0.05, 0x3a94c4, -0.2, 0.44, 0.36, { seg: 24 }).cyl(0.02, 0.44, STEEL, -0.2, 0, 0.36, { m: 'metal' }).cyl(0.17, 0.02, IRON, -0.2, 0, 0.36, { seg: 24 });
  },
  jellyLamp(k, { h }) {
    k.cyl(0.2, 0.03, IRON, 0, 0, 0, { m: 'metal', seg: 28 }).cyl(0.012, h - 0.35, STEEL, 0, 0.02, 0, { m: 'metal' });
    k.lathe([[0.27, 0], [0.29, 0.05], [0.26, 0.17], [0.17, 0.27], [0.001, 0.31]], [0xffc8e8, 0xb8e4ff], 0, h - 0.34, 0, { m: 'glow', seg: 28 });
    k.lathe([[0.001, 0.05], [0.18, 0.02], [0.27, 0]], 0xfff0fa, 0, h - 0.34, 0, { m: 'glow', seg: 28 });
    times(14, (i) => {
      const a = (i / 14) * PI * 2;
      const l = 0.7 + (i % 3) * 0.16;
      k.tube([...Array(6)].map((_, j) => [Math.cos(a + j * 0.12) * (0.25 - j * 0.014 + Math.sin(j * 2 + i) * 0.018), h - 0.34 - (l * j) / 5, Math.sin(a + j * 0.12) * (0.25 - j * 0.014)]), 0.0045, [0x9fd8ff, 0xffd8ee][i % 2], { m: 'glow', n: 14, seg: 4 });
    });
    times(4, (i) => k.surf(3, 14, (u, v) => {
      const a = i * 1.57 + v * 2.4 + u * 0.6;
      const r = 0.05 + Math.sin(v * 16 + u * 3) * 0.025 + u * 0.05;
      return [Math.cos(a) * r, h - 0.32 - v * 0.72, Math.sin(a) * r];
    }, (u, v) => (v > 0.7 ? 0xe8b8e0 : 0xffe4f4), 0, 0, 0, { m: 'glow' }));
  },
  coralLamp(k) {
    k.lathe([[0.001, 0], [0.26, 0], [0.24, 0.05], [0.1, 0.12], [0.001, 0.14]], 0xe8dcc8, 0, 0, 0, { seg: 24 });
    coral(k, 1.2, [0xff8a6a, 0xffc4a0], 0, 0.1, 0, { seed: 21, r: 0.05, m: 'glow', depth: 4 });
  },
};

/** A字の立て看板。draw は丸い禁止マークの中の絵 */
function aSign(k, label, draw) {
  for (const s of [-1, 1]) k.at(0, 0, s * 0.19, { rx: -s * 0.17 }, () => {
    k.box(0.48, 0.96, 0.025, s > 0 ? WOOD : DARKWOOD, 0, 0.02, 0);
    if (s > 0) k.art(0.42, 0.82, 0, 0.53, 0.0135, (g, W, H) => {
      ground(g, W, H, '#fffdf4');
      const r = W * 0.42;
      const [x, y] = [W / 2, H * 0.36];
      draw(g, x, y, r);
      disc(g, x, y, r, null, ['#e0342c', W * 0.055]);
      g.beginPath();
      g.moveTo(x - r * 0.7, y - r * 0.7);
      g.lineTo(x + r * 0.7, y + r * 0.7);
      g.stroke();
      text(g, label, W / 2, H * 0.75, H * 0.09, '#c0281f', { max: W * 0.92 });
      lines(g, W * 0.16, H * 0.85, W * 0.68, 2, H * 0.05, '#9aa4aa');
    });
  });
}
/** 標本びんの棚。rows 段・cols 列、奥から光る */
export function rack(k, { w, h, d }, rows, cols, r) {
  k.box(w, h, 0.03, 0x1c2328, 0, 0, -d / 2 + 0.015);
  for (const s of [-1, 1]) k.box(0.04, h, d, 0x2a3238, s * (w / 2 - 0.02), 0, 0);
  k.box(w, 0.04, d, 0x2a3238, 0, h - 0.04, 0);
  const step = (h - 0.12) / rows;
  times(rows, (j) => {
    const y = 0.06 + j * step;
    k.box(w - 0.06, 0.03, d - 0.02, 0x3a444c, 0, y, 0);
    k.box(w - 0.1, step - 0.09, 0.006, [0xffe2a0, 0xfff4d4], 0, y + 0.04, -d / 2 + 0.036, { m: 'glow' });
    const gap = (w - 0.12) / cols;
    times(cols, (i) => {
      const big = 0.72 + ((i * 7 + j * 5) % 4) * 0.12;
      jar(k, Math.min(r * (0.8 + ((i + j) % 3) * 0.14), gap * 0.46), (step - 0.1) * big * 0.86, -w / 2 + 0.06 + (i + 0.5) * gap, y + 0.03, 0.02, i + j * 2);
      k.box(gap * 0.4, 0.022, 0.004, WHITE, -w / 2 + 0.06 + (i + 0.5) * gap, y + 0.004, d / 2 - 0.008);
    });
  });
}
