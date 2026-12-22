import { t } from '../../i18n/i18n.js';
import { times } from './kit.js';
import { WOOD, DARKWOOD, STEEL, IRON, WHITE, text, fish, ground } from './parts.js';

const PI = Math.PI;
/** 丸いスツール型のイス（背もたれ付き） */
function chair(k, x, z, ry, c) {
  k.at(x, 0, z, { ry }, () => {
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.rod([a * 0.17, 0, b * 0.17], [a * 0.12, 0.43, b * 0.12], 0.013, WOOD);
    k.soft(0.4, 0.05, 0.38, c, 0, 0.42, 0, { r: 0.024 });
    k.surf(10, 4, (u, v) => {
      const a = (u - 0.5) * 2;
      return [Math.sin(a) * 0.21, 0.5 + v * 0.32, -Math.cos(a) * 0.21 + 0.03];
    }, c);
    for (const s of [-1, 1]) k.rod([s * 0.13, 0.44, -0.12], [s * 0.13, 0.6, -0.14], 0.012, WOOD);
  });
}
/** 青いクリームソーダ */
export function creamSoda(k, x, y, z) {
  k.lathe([[0.03, 0], [0.032, 0.008], [0.008, 0.015], [0.008, 0.035], [0.034, 0.06], [0.042, 0.17]], 0xe6f8ff, x, y, z, { m: 'glass' });
  k.cyl(0.031, 0.095, [0x1f8fe8, 0x7fe0ff], x, y + 0.06, z, { top: 0.038, m: 'gloss' }).ball(0.034, 0xfff6e0, x, y + 0.172, z, { seg: 10 }).ball(0.011, 0xe0283c, x + 0.008, y + 0.212, z, { seg: 8, m: 'gloss' });
  k.rod([x - 0.02, y + 0.1, z], [x - 0.04, y + 0.25, z], 0.004, 0xff6a7a);
}
/** チンアナゴのチュロス（紙の筒から顔を出す） */
export function churro(k, x, y, z, c) {
  k.cyl(0.018, 0.09, WHITE, x, y, z, { top: 0.03, seg: 10 }).tube([[x, y + 0.06, z], [x, y + 0.17, z], [x, y + 0.22, z + 0.012], [x, y + 0.235, z + 0.04]], 0.015, c, { n: 10, seg: 8 });
  k.ball(0.016, c, x, y + 0.235, z + 0.042, { seg: 8 });
  for (const s of [-1, 1]) k.ball(0.005, 0x15181c, x + s * 0.012, y + 0.242, z + 0.046, { seg: 6 });
  for (const h of [0.11, 0.15, 0.19]) k.ball(0.006, 0x5a3a20, x, y + h, z + 0.013, { seg: 6 });
}

/** 休憩・観覧の家具 */
export const REST = {
  bench(k, { w, h, d }) {
    k.soft(w, 0.12, d, 0x2f6f9a, 0, h - 0.12, 0, { r: 0.05 }).box(w - 0.06, 0.03, d - 0.06, WOOD, 0, h - 0.15, 0);
    times(3, (i) => k.box(0.004, 0.004, d - 0.06, 0x24587c, (i - 1) * (w / 4), h - 0.003, 0));
    for (const sx of [-1, 1]) k.box(0.05, h - 0.15, d - 0.1, STEEL, sx * (w / 2 - 0.2), 0, 0, { m: 'metal' });
  },
  benchBack(k, { w }) {
    for (const sx of [-1, 1]) k.at(sx * (w / 2 - 0.12), 0, 0, {}, () => {
      k.rod([0, 0, 0.24], [0, 0.42, 0.2], 0.022, IRON, { m: 'metal' }).rod([0, 0, -0.22], [0, 0.42, -0.16], 0.022, IRON, { m: 'metal' }).rod([0, 0.4, 0.24], [0, 0.38, -0.18], 0.02, IRON, { m: 'metal' }).rod([0, 0.38, -0.16], [0, 0.84, -0.27], 0.02, IRON, { m: 'metal' });
      k.rod([0, 0.62, 0.2], [0, 0.62, -0.2], 0.018, IRON, { m: 'metal' }).rod([0, 0.4, 0.2], [0, 0.62, 0.2], 0.016, IRON, { m: 'metal' });
    });
    times(4, (i) => k.soft(w, 0.03, 0.09, WOOD, 0, 0.42, 0.19 - i * 0.105, { r: 0.01 }));
    times(3, (i) => k.soft(w, 0.09, 0.026, WOOD, 0, 0.5 + i * 0.115, -0.165 - i * 0.028, { r: 0.01, rx: -0.23 }));
  },
  cafeTable(k) {
    k.cyl(0.36, 0.03, [DARKWOOD, WOOD], 0, 0.7, 0, { seg: 28 }).cyl(0.03, 0.7, IRON, 0, 0, 0, { m: 'metal' }).cyl(0.24, 0.02, IRON, 0, 0, 0, { m: 'metal', seg: 24 });
    chair(k, -0.62, 0, PI / 2, 0x5ab4d8);
    chair(k, 0.62, 0, -PI / 2, 0xf2a65a);
    creamSoda(k, -0.12, 0.73, 0.06);
    k.cyl(0.08, 0.008, WHITE, 0.14, 0.73, -0.02).cyl(0.034, 0.055, WHITE, 0.14, 0.738, -0.02, { top: 0.042 }).cyl(0.036, 0.004, 0x6a3f22, 0.14, 0.785, -0.02);
  },
  tierSeat(k, { w, h, d }) {
    times(3, (i) => {
      const y = (h / 3) * (i + 1);
      const z = d / 2 - (d / 3) * i;
      k.box(w, y, d / 3, [0x7a5638, WOOD], 0, 0, z - d / 6);
      k.soft(w - 0.16, 0.05, d / 3 - 0.16, [0x2f6f9a, 0x3f93b8, 0x62b4cc][i], 0, y - 0.005, z - d / 6 + 0.02, { r: 0.02 });
      k.box(w - 0.1, 0.012, 0.012, 0x9fe8ff, 0, y - 0.05, z + 0.003, { m: 'glow' });
    });
  },
  roundSofa(k) {
    k.lathe([[0.42, 0.06], [0.9, 0.06], [0.94, 0.12], [0.94, 0.38], [0.9, 0.44], [0.42, 0.44]], 0x3f93b8, 0, 0, 0, { seg: 40 }).cyl(0.86, 0.07, IRON, 0, 0, 0, { seg: 36 });
    k.lathe([[0.44, 0.4], [0.36, 0.86], [0.3, 0.9], [0.001, 0.9]], 0x2f7596, 0, 0, 0, { seg: 32 });
    times(8, (i) => k.box(0.012, 0.004, 0.46, 0x2b6c8c, Math.sin((i * PI) / 4) * 0.68, 0.438, Math.cos((i * PI) / 4) * 0.68, { ry: (i * PI) / 4 }));
    for (const [a, c] of [[0.5, 0xffc46a], [2.6, WHITE], [4.4, 0xf28a7a]]) k.soft(0.34, 0.32, 0.12, c, Math.sin(a) * 0.52, 0.45, Math.cos(a) * 0.52, { ry: a, rx: -0.2, r: 0.055 });
  },
  cafeCounter(k, { w, h }) {
    k.box(w, 0.98, 0.6, 0xf4efe4, 0, 0, 0.25);
    times(17, (i) => k.box(0.05, 0.86, 0.02, i % 2 ? WOOD : 0xb98a5a, -w / 2 + 0.12 + (i * (w - 0.24)) / 16, 0.08, 0.555));
    k.box(w + 0, 0.05, 0.76, DARKWOOD, 0, 0.98, 0.22);
    // 奥の棚とメニューボード
    k.box(w, 0.98, 0.3, DARKWOOD, 0, 0, -0.45);
    for (const sx of [-1, 1]) k.box(0.07, h, 0.07, DARKWOOD, sx * (w / 2 - 0.035), 0, -0.5);
    k.box(w, 0.9, 0.05, 0x23302c, 0, h - 0.9, -0.5);
    k.art(w - 0.16, 0.8, 0, h - 0.45, -0.473, (g, W, H) => {
      ground(g, W, H, '#23302c');
      text(g, 'SEA CAFE', W * 0.5, H * 0.13, H * 0.17, '#ffe9a8');
      const menu = [[t('青いクリームソーダ'), '#7fd8ff'], [t('チンアナゴチュロス'), '#ffd08a'], [t('ペンギンラテ'), '#ffffff'], [t('クラゲゼリー'), '#e6c8ff']];
      menu.forEach(([s, c], i) => text(g, s, W * 0.07, H * (0.35 + i * 0.165), H * 0.105, c, { align: 'left', max: W * 0.5 }));
      g.fillStyle = '#4ab8f0';
      g.fillRect(W * 0.66, H * 0.45, W * 0.07, H * 0.42);
      g.beginPath();
      g.arc(W * 0.695, H * 0.42, W * 0.04, 0, PI * 2);
      g.fillStyle = '#fff6e0';
      g.fill();
      fish(g, W * 0.86, H * 0.5, W * 0.16, '#7fd8ff');
      fish(g, W * 0.86, H * 0.74, W * 0.12, '#ffd08a', { flip: true });
    });
    // カウンターの上：クリームソーダ・チュロスの台・レジ・サイフォン風の機械
    times(3, (i) => creamSoda(k, -0.95 + i * 0.14, 1.03, 0.4));
    k.box(0.5, 0.03, 0.16, WOOD, -0.2, 1.03, 0.4);
    times(4, (i) => churro(k, -0.38 + i * 0.12, 1.06, 0.4, i % 2 ? 0xe0a050 : 0xf4e6c4));
    k.soft(0.28, 0.16, 0.24, 0x2a3036, 0.95, 1.03, 0.25, { r: 0.02 }).soft(0.24, 0.17, 0.02, 0x2a3036, 0.95, 1.18, 0.22, { rx: -0.25 }).box(0.2, 0.12, 0.004, 0x9fe0ff, 0.95, 1.2, 0.232, { m: 'glow', rx: -0.25 });
    k.soft(0.5, 0.36, 0.26, STEEL, 0.5, 0.98, -0.42, { m: 'metal', r: 0.03 }).cyl(0.02, 0.06, IRON, 0.4, 1.1, -0.27).cyl(0.02, 0.06, IRON, 0.6, 1.1, -0.27);
    times(5, (i) => k.cyl(0.035, 0.08, [WHITE, 0x7fd0ee, 0xffc46a][i % 3], -1 + i * 0.13, 0.98, -0.42, { top: 0.04 }));
    k.box(w * 0.9, 0.02, 0.012, 0x9fe8ff, 0, 0.94, 0.565, { m: 'glow' });
  },
};
