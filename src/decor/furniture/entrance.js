import { t } from '../../i18n/i18n.js';
import { times } from './kit.js';
import { WOOD, STEEL, IRON, WHITE, NAVY, SEA, legs, text, fish, lines, ground, disc } from './parts.js';

const PI = Math.PI;
/** 走る人の絵（非常口） */
function runner(g, x, y, s, color) {
  g.strokeStyle = color;
  g.lineWidth = s * 0.13;
  g.lineCap = g.lineJoin = 'round';
  disc(g, x + s * 0.12, y - s * 0.42, s * 0.1, color);
  for (const line of [[[0.05, -0.25], [-0.05, 0.05]], [[0.05, -0.25], [0.25, -0.12], [0.36, -0.22]], [[0.02, -0.24], [-0.2, -0.2], [-0.26, -0.02]], [[-0.05, 0.05], [0.16, 0.16], [0.12, 0.42]], [[-0.05, 0.05], [-0.18, 0.26], [-0.42, 0.24]]]) {
    g.beginPath();
    line.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * s, y + b * s));
    g.stroke();
  }
}
function arrow(g, x, y, s, color) {
  g.fillStyle = color;
  g.beginPath();
  for (const [a, b] of [[-0.5, -0.14], [0.05, -0.14], [0.05, -0.4], [0.5, 0], [0.05, 0.4], [0.05, 0.14], [-0.5, 0.14]]) g.lineTo(x + a * s, y + b * s);
  g.fill();
}

/** 受付・入口まわり */
export const ENTRANCE = {
  gateTicket(k) {
    for (const x of [-1.08, 0, 1.08]) {
      k.soft(0.22, 0.95, 1.25, WHITE, x, 0, 0, { r: 0.08 }).box(0.225, 0.1, 1.1, SEA, x, 0.12, 0);
      k.soft(0.2, 0.05, 0.4, 0x20262c, x, 0.93, 0.35, { r: 0.02 }).cyl(0.06, 0.012, 0x39d0ff, x, 0.978, 0.4, { m: 'glow' });
      k.box(0.08, 0.012, 0.16, 0x7ff09a, x, 0.95, -0.1, { m: 'glow' });
    }
    // 半開きのゲート板
    for (const x of [-0.97, 0.11]) k.soft(0.3, 0.55, 0.03, 0x58c4ee, x + 0.13, 0.32, 0, { m: 'glass', ry: -0.5 });
    for (const x of [-0.11, 0.97]) k.soft(0.3, 0.55, 0.03, 0x58c4ee, x - 0.13, 0.32, 0, { m: 'glass', ry: 0.5 });
  },
  gateArch(k, { w }) {
    // 波の形のアーチ
    for (const sx of [-1, 1]) {
      k.soft(0.36, 2.2, 0.36, [NAVY, SEA], sx * (w / 2 - 0.2), 0, 0, { r: 0.06 }).box(0.42, 0.12, 0.44, WHITE, sx * (w / 2 - 0.21), 0, 0);
      times(3, (i) => k.ball(0.05 + i * 0.015, 0xbfeaff, sx * (w / 2 - 0.2 + (i % 2) * 0.06), 0.6 + i * 0.4, 0.17, { m: 'gloss', seg: 10 }));
    }
    const top = [];
    times(25, (i) => top.push([-w / 2 + (w * i) / 24, 0.5 + Math.sin((i / 24) * PI) * 0.12 + Math.abs(Math.sin((i / 24) * PI * 4)) * 0.07]));
    k.slab([[-w / 2, 0], ...top, [w / 2, 0]], 0.3, [SEA, 0x9fe0f6], 0, 2.1, 0);
    k.art(2, 0.36, 0, 2.36, 0.152, (g, W, H) => {
      text(g, 'AQUARIUM', W / 2, H * 0.55, H * 0.72, '#ffffff', { max: W * 0.9 });
    }, { lit: true, clear: true });
    fish3(k, -1.2, 2.32, 0.17, 0xffc04a);
    fish3(k, 1.2, 2.32, 0.17, 0xff8a6a);
  },
  infoDesk(k) {
    // 弧のカウンター
    times(7, (i) => {
      const a = (i - 3) * 0.24;
      k.at(Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3 - 0.86, { ry: a }, () => {
        k.box(0.36, 0.95, 0.4, WHITE, 0, 0, 0).box(0.365, 0.1, 0.42, NAVY, 0, 0, 0).box(0.385, 0.05, 0.56, WOOD, 0, 0.95, 0).box(0.334, 0.06, 0.01, 0x7fdcff, 0, 0.8, 0.202, { m: 'glow' });
      });
    });
    for (const sx of [-1, 1]) k.cyl(0.03, 2.2, STEEL, sx * 0.8, 0, -0.45, { m: 'metal' });
    k.soft(1.9, 0.42, 0.08, NAVY, 0, 1.85, -0.45, { r: 0.03 });
    k.art(1.8, 0.36, 0, 2.06, -0.405, (g, W, H) => {
      ground(g, W, H, '#123f63');
      disc(g, H * 0.55, H / 2, H * 0.34, '#ffffff');
      text(g, 'i', H * 0.55, H * 0.53, H * 0.52, '#123f63', { font: 'Georgia, serif' });
      text(g, t('総合案内'), W * 0.58, H * 0.36, H * 0.4, '#ffffff', { max: W * 0.6 });
      text(g, 'INFORMATION', W * 0.58, H * 0.76, H * 0.24, '#9fe0f6', { max: W * 0.6 });
    }, { lit: true });
    k.soft(0.3, 0.2, 0.02, 0x20262c, 0.45, 1.04, 0.2, { rx: -0.2 }).box(0.03, 0.06, 0.03, STEEL, 0.45, 1, 0.2);
    k.cyl(0.05, 0.03, 0xe0b040, -0.4, 1, 0.42, { m: 'metal', top: 0.02 }).box(0.24, 0.05, 0.17, 0x9fd6ee, 0, 1, 0.42);
  },
  pamphletRack(k, { w }) {
    for (const sx of [-1, 1]) k.rod([sx * w * 0.47, 0, 0.18], [sx * w * 0.47, 1.5, -0.12], 0.018, STEEL, { m: 'metal' }).rod([sx * w * 0.47, 0, -0.2], [sx * w * 0.47, 1.1, -0.04], 0.014, STEEL, { m: 'metal' });
    const cols = [0x2a8fc0, 0xffb84a, 0xf07a6a, 0x5ab88a, 0x8a7ad0, 0xf2f3f0];
    times(4, (j) => {
      const y = 0.32 + j * 0.3;
      const z = 0.12 - y * 0.2;
      k.box(w * 0.9, 0.02, 0.1, STEEL, 0, y, z + 0.06).box(w * 0.9, 0.09, 0.012, 0xdfe6ea, 0, y, z + 0.11);
      times(4, (i) => k.box(0.13, 0.22, 0.03, cols[(i * 2 + j) % 6], (i - 1.5) * 0.155, y + 0.02, z + 0.07, { rx: -0.2 }).box(0.13, 0.05, 0.031, WHITE, (i - 1.5) * 0.155, y + 0.16, z + 0.041, { rx: -0.2 }));
    });
  },
  mapBoard(k, { w }) {
    for (const sx of [-1, 1]) k.cyl(0.035, 1.9, IRON, sx * (w / 2 - 0.04), 0, 0, { m: 'metal' }).box(0.07, 0.03, 0.4, IRON, sx * (w / 2 - 0.04), 0, 0);
    k.box(w - 0.1, 1.05, 0.06, NAVY, 0, 0.72, 0);
    k.art(w - 0.16, 0.99, 0, 1.245, 0.032, (g, W, H) => {
      ground(g, W, H, '#eef7fb');
      g.fillStyle = '#123f63';
      g.fillRect(0, 0, W, H * 0.17);
      text(g, t('館内マップ'), W / 2, H * 0.09, H * 0.1, '#ffffff', { max: W * 0.8 });
      const rooms = [[0.06, 0.24, 0.26, 0.3, '#9bd4ee'], [0.34, 0.24, 0.32, 0.42, '#5fb4dc'], [0.68, 0.24, 0.26, 0.24, '#f7c98a'], [0.06, 0.57, 0.26, 0.34, '#a9dcb4'], [0.34, 0.69, 0.32, 0.22, '#f3e2a4'], [0.68, 0.51, 0.26, 0.4, '#c3b4e6']];
      for (const [x, y, a, b, c] of rooms) (g.fillStyle = c), g.fillRect(x * W, y * H, a * W, b * H);
      for (const [x, y, c] of [[0.19, 0.39, '#1f6d96'], [0.5, 0.42, '#ffffff'], [0.81, 0.72, '#6a55a8'], [0.19, 0.74, '#3a8a55']]) fish(g, x * W, y * H, W * 0.13, c);
      g.setLineDash([W * 0.015, W * 0.012]);
      g.strokeStyle = '#e0483c';
      g.lineWidth = W * 0.008;
      g.beginPath();
      for (const [x, y] of [[0.5, 0.86], [0.27, 0.84], [0.27, 0.48], [0.6, 0.6], [0.73, 0.42], [0.73, 0.84]]) g.lineTo(x * W, y * H);
      g.stroke();
      disc(g, 0.5 * W, 0.82 * H, W * 0.02, '#e0483c');
    });
  },
  ticketMachine(k, { w, h, d }) {
    k.soft(w, h, d, WHITE, 0, 0, 0, { r: 0.05 }).box(w + 0.004, 0.14, d + 0.004, NAVY, 0, 0.03, 0);
    k.art(w * 0.86, 0.22, 0, h - 0.18, d / 2 + 0.003, (g, W, H) => {
      ground(g, W, H, '#1f7fb4');
      text(g, t('きっぷ'), W / 2, H * 0.52, H * 0.62, '#ffffff', { max: W * 0.86 });
    }, { lit: true });
    k.box(w * 0.78, 0.44, 0.03, 0x20262c, 0, 1.06, d / 2);
    k.art(w * 0.72, 0.38, 0, 1.28, d / 2 + 0.032, (g, W, H) => {
      ground(g, W, H, '#e8f6ff');
      text(g, t('枚数を選んでください'), W / 2, H * 0.12, H * 0.11, '#123f63', { max: W * 0.9 });
      times(6, (i) => {
        g.fillStyle = ['#ff9a4a', '#4ab0e0', '#6ac07a'][i % 3];
        g.fillRect(W * (0.05 + (i % 3) * 0.315), H * (0.26 + Math.floor(i / 3) * 0.36), W * 0.27, H * 0.3);
        text(g, String(i + 1), W * (0.185 + (i % 3) * 0.315), H * (0.42 + Math.floor(i / 3) * 0.36), H * 0.2, '#ffffff');
      });
    }, { lit: true });
    k.box(0.2, 0.025, 0.02, 0x20262c, -0.18, 0.94, d / 2).box(0.04, 0.07, 0.02, 0x20262c, 0.1, 0.92, d / 2).box(0.12, 0.08, 0.02, 0x58c4ee, 0.25, 0.9, d / 2, { m: 'glow' });
    k.box(0.44, 0.17, 0.02, 0xb8c2c8, 0, 0.6, d / 2).box(0.38, 0.11, 0.024, 0x20262c, 0, 0.63, d / 2);
  },
  ticketBooth(k, { w, h }) {
    const d = 1.2;
    k.box(w - 0.1, 1, d, [NAVY, SEA], 0, 0, -0.1).box(w, 0.06, d + 0.24, WOOD, 0, 1, 0);
    for (const sx of [-1, 1]) for (const z of [-0.66, 0.46]) k.box(0.08, 1.2, 0.08, WHITE, sx * (w / 2 - 0.09), 1.06, z);
    k.box(w - 0.2, 1.14, 0.015, 0xd4f1ff, 0, 1.06, 0.46, { m: 'glass' }).box(w - 0.2, 1.14, 0.04, 0xe6eef2, 0, 1.06, -0.66);
    for (const x of [-0.38, 0.38]) k.ring(0.1, 0.012, STEEL, x, 1.55, 0.47, { m: 'metal' }).box(0.3, 0.03, 0.2, STEEL, x, 1.06, 0.52, { m: 'metal' });
    // しま模様のひさし
    times(10, (i) => k.box(w / 10, 0.03, 0.62, i % 2 ? WHITE : 0xe8604c, -w / 2 + (i + 0.5) * (w / 10), 2.24, 0.42, { rx: 0.35 }).cyl(w / 20, 0.03, i % 2 ? WHITE : 0xe8604c, -w / 2 + (i + 0.5) * (w / 10), 2.13, 0.72, { rx: PI / 2, seg: 14 }));
    k.box(w, 0.08, d + 0.1, WHITE, 0, 2.26, -0.12);
    k.soft(1.2, 0.26, 0.07, 0xffd05a, 0, h - 0.27, 0.3, { r: 0.03 });
    k.art(1.1, 0.2, 0, h - 0.14, 0.337, (g, W, H) => text(g, 'TICKETS', W / 2, H * 0.54, H * 0.9, '#123f63', { max: W * 0.94 }), { clear: true });
  },
  lockers(k, { w, h, d }) {
    k.box(w, h, d - 0.04, 0xd4dade, 0, 0, -0.02).box(w + 0.002, 0.08, d - 0.03, IRON, 0, 0, -0.02);
    const cols = [0x4aa8d4, 0x3a94c4, 0x62b8dc];
    times(6, (i) => times(4, (j) => {
      const tall = 0.42;
      const x = -w / 2 + (i + 0.5) * (w / 6);
      const y = 0.09 + j * 0.425;
      k.soft(w / 6 - 0.02, tall - 0.01, 0.025, cols[(i + j) % 3], x, y, d / 2 - 0.04, { r: 0.01 });
      k.box(0.05, 0.07, 0.02, 0x2a3036, x + 0.08, y + 0.16, d / 2 - 0.026).box(0.02, 0.05, 0.03, (i * 5 + j * 3) % 4 ? 0xffb13d : 0x8a9298, x + 0.08, y + 0.1, d / 2 - 0.022);
      k.box(0.06, 0.035, 0.004, WHITE, x - 0.07, y + 0.33, d / 2 - 0.026);
    }));
  },
  beltPole(k, { w }) {
    for (const sx of [-1, 1]) {
      const x = sx * (w / 2 - 0.16);
      k.lathe([[0.001, 0], [0.16, 0], [0.16, 0.02], [0.03, 0.05], [0.026, 0.9], [0.038, 0.9], [0.038, 0.98], [0.001, 1]], STEEL, x, 0, 0, { m: 'metal' });
    }
    k.surf(12, 1, (u, v) => [(u - 0.5) * (w - 0.36), 0.9 + v * 0.05 - Math.sin(u * PI) * 0.035, 0], 0x1f5f94);
  },
  routeSign(k) {
    stand(k, 1);
    k.soft(0.58, 0.46, 0.04, WHITE, 0, 1, 0, { r: 0.02 });
    k.art(0.54, 0.42, 0, 1.23, 0.022, (g, W, H) => {
      ground(g, W, H, '#1f7fb4');
      text(g, t('順路'), W / 2, H * 0.3, H * 0.34, '#ffffff', { max: W * 0.86 });
      arrow(g, W / 2, H * 0.72, H * 0.52, '#ffffff');
    });
  },
  exitSign(k) {
    stand(k, 1.86);
    k.soft(0.68, 0.34, 0.09, 0xe6ece8, 0, 1.84, 0, { r: 0.02 });
    for (const back of [0, 1]) k.art(0.64, 0.3, 0, 2.01, back ? -0.047 : 0.047, (g, W, H) => {
      ground(g, W, H, '#0f9a55');
      g.fillStyle = '#ffffff';
      g.fillRect(W * 0.54, H * 0.14, W * 0.17, H * 0.72);
      runner(g, W * 0.42, H * 0.52, H * 0.76, '#ffffff');
      arrow(g, W * 0.86, H * 0.5, H * 0.4, '#ffffff');
      text(g, t('非常口'), W * 0.14, H * 0.5, H * 0.24, '#ffffff', { max: W * 0.24 });
    }, { lit: true, ry: back ? PI : 0 });
  },
  umbrellaStand(k, { w, d }) {
    legs(k, w, d, 0.55, 0.014, STEEL, { m: 'metal' });
    for (const y of [0.28, 0.54]) {
      for (const sz of [-1, 0, 1]) k.rod([-w / 2, y, sz * (d / 2 - 0.014)], [w / 2, y, sz * (d / 2 - 0.014)], 0.01, STEEL, { m: 'metal' });
      times(6, (i) => k.rod([-w / 2 + 0.014 + (i * (w - 0.028)) / 5, y, -d / 2], [-w / 2 + 0.014 + (i * (w - 0.028)) / 5, y, d / 2], 0.008, STEEL, { m: 'metal' }));
    }
    k.box(w, 0.04, d, 0x5a6268, 0, 0, 0);
    const cols = [0x2a5fa8, 0xe8604c, 0xf2c84a, 0x3a3f46, 0xd8eef8];
    times(5, (i) => k.at(-0.3 + i * 0.152, 0.05, i % 2 ? 0.075 : -0.075, { rz: (i - 2) * 0.03 }, () => {
      k.cyl(0.012, 0.5, cols[i], 0, 0.02, 0, { top: 0.036, seg: 8 }).cyl(0.036, 0.08, cols[i], 0, 0.52, 0, { top: 0.01, seg: 8 }).cyl(0.007, 0.16, 0x20262c, 0, 0.6, 0, { seg: 6 });
      k.ring(0.035, 0.01, i % 2 ? WOOD : 0x20262c, 0.035, 0.76, 0, { arc: PI, seg: 10, rs: 6 });
    }));
  },
  strollerPark(k, { w }) {
    // 囲いと看板、ベビーカー2台
    k.box(w, 0.012, 1.1, 0xcfe9f5, 0, 0, 0).box(w - 0.08, 0.014, 1.02, 0xe9f6fb, 0, 0, 0);
    k.cyl(0.02, 1.2, STEEL, -w / 2 + 0.1, 0, -0.45, { m: 'metal' }).soft(0.36, 0.36, 0.03, SEA, -w / 2 + 0.19, 1.12, -0.45, { r: 0.02 });
    k.art(0.32, 0.32, -w / 2 + 0.19, 1.3, -0.433, (g, W) => {
      ground(g, W, W, '#1f7fb4');
      g.fillStyle = g.strokeStyle = '#ffffff';
      g.lineWidth = W * 0.05;
      g.beginPath();
      g.moveTo(W * 0.5, W * 0.48);
      g.arc(W * 0.5, W * 0.48, W * 0.26, PI, PI * 1.5);
      g.fill();
      g.fillRect(W * 0.24, W * 0.5, W * 0.46, W * 0.16);
      g.beginPath();
      g.moveTo(W * 0.68, W * 0.56);
      g.lineTo(W * 0.84, W * 0.26);
      g.stroke();
      for (const x of [0.32, 0.62]) disc(g, W * x, W * 0.78, W * 0.07, null, ['#ffffff', W * 0.045]);
    });
    for (const [x, c] of [[-0.25, 0x4a7fb8], [0.55, 0xe88a7a]]) k.at(x, 0, 0.02, { ry: -0.15 }, () => {
      for (const sx of [-1, 1]) {
        k.rod([sx * 0.22, 0.12, 0.34], [sx * 0.22, 1, -0.4], 0.013, IRON, { m: 'metal' }).rod([sx * 0.22, 0.12, -0.32], [sx * 0.22, 0.62, 0.1], 0.013, IRON, { m: 'metal' });
        for (const z of [0.34, -0.32]) k.ring(0.075, 0.025, 0x24282c, sx * 0.24, 0.1, z, { ry: PI / 2, seg: 16 }).cyl(0.05, 0.02, STEEL, sx * 0.24, 0.1, z, { rz: PI / 2, seg: 10 });
      }
      k.rod([-0.22, 1, -0.4], [0.22, 1, -0.4], 0.018, 0x24282c);
      k.soft(0.4, 0.08, 0.38, c, 0, 0.42, 0.08, { r: 0.03 }).soft(0.4, 0.44, 0.07, c, 0, 0.46, -0.12, { r: 0.03, rx: -0.35 }).soft(0.36, 0.05, 0.2, c, 0, 0.22, 0.32, { rx: 0.5 });
      k.surf(10, 6, (u, v) => {
        const a = v * 1.7 + 0.1;
        return [(u - 0.5) * 0.44, 0.74 + Math.sin(a) * 0.26 + Math.sin(u * PI) * 0.03, -0.12 + Math.cos(a) * 0.3];
      }, c);
      k.box(0.36, 0.14, 0.3, 0x3a4046, 0, 0.16, -0.08);
    });
  },
};

function stand(k, h) {
  k.cyl(0.17, 0.025, IRON, 0, 0, 0, { m: 'metal', seg: 24 }).cyl(0.02, h, STEEL, 0, 0.02, 0, { m: 'metal' });
}
/** 小さな立体の魚（正面に貼る飾り） */
function fish3(k, x, y, s, c) {
  k.ball(s * 0.6, c, x, y, 0.16, { s: [1, 0.62, 0.3], m: 'gloss' }).slab([[0, 0], [s * 0.5, s * 0.4], [s * 0.5, -s * 0.4]], 0.04, c, x + s * 0.45, y, 0.17).ball(s * 0.09, 0x15181c, x - s * 0.32, y + s * 0.08, 0.16 + s * 0.16, { seg: 8 });
}
