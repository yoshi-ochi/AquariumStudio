/** アイコンの10案。1案＝1関数で、1024px の canvas を返す */
import * as THREE from 'three';
import { stage, fish, tank, decorate, visitors, camera, shoot, board, bg, glow, rays, bubbles, lay } from './kit.js';

const VIVID = 'saturate(1.2) contrast(1.05)';
const SEA = [[0, '#7be3f7'], [0.5, '#23b0e6'], [1, '#0b6fc4']];
const RAYS = [[120, 90, -120, 220, 0.4], [360, 130, 260, 300, 0.32], [700, 80, 760, 220, 0.34], [900, 110, 1040, 260, 0.26]];
const box = (parent, w, h, d, color, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};
/** 水槽の奥の面に張る、明るい水の色 */
const waterBack = (parent, w, h, at) => {
  const [cv, g] = board();
  bg(g, [[0, '#8be8fa'], [0.6, '#2fb6ea'], [1, '#1584d2']]);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
  m.position.set(...at);
  parent.add(m);
};
const solo = (cvBg, scene, cam, after) => {
  const [cv, g] = board();
  cvBg(g);
  lay(g, shoot(scene, cam), VIVID);
  after?.(g);
  return cv;
};

/**
 * 砂から顔を出すチンアナゴ。list：[種, 全長, 手前を向く角度, 左向きか, x, z, 頭の高さ]。砂は 2D で重ねる
 * k：チンアナゴだけを、砂の上端を軸に縮める（丸く切り抜かれる SNS で頭が欠けないように）
 */
const garden = (list, { k = 1, air = [[190, 200, 42], [280, 110, 22]] } = {}) => {
  const s = stage();
  for (const [id, size, yaw, flip, x, z, top] of list) fish(s, id, { size, yaw, flip, at: [x, 0, z], top });
  const [cv, g] = board();
  bg(g, SEA);
  rays(g, RAYS);
  g.setTransform(k, 0, 0, k, 512 * (1 - k), 820 * (1 - k));
  lay(g, shoot(s, camera({ pos: [0, 0, 10] })), VIVID);
  g.resetTransform();
  const l = g.createLinearGradient(0, 780, 0, 1024);
  l.addColorStop(0, '#fff0c9'); l.addColorStop(1, '#eec98a');
  g.fillStyle = l;
  g.beginPath(); g.moveTo(0, 850); g.quadraticCurveTo(300, 760, 560, 825); g.quadraticCurveTo(800, 880, 1024, 800); g.lineTo(1024, 1024); g.lineTo(0, 1024); g.fill();
  bubbles(g, air);
  return cv;
};
const EELS = [['chinanago', 7.5, 40, false, 0, 0, 1.35], ['nishikianago', 4.8, 40, true, 1.12, 0.4, 0], ['chinanago', 4.6, 40, false, -1.12, 0.4, -0.2]];

export const ICONS = {
  /** 1 クマノミのどアップ */
  '01_kumanomi': () => {
    const s = stage();
    fish(s, 'kakure', { size: 3.25, yaw: 32, pitch: 6, at: [-0.12, 0, 0], t: 0.15 });
    return solo((g) => { bg(g, SEA); rays(g, RAYS); }, s, camera({ pos: [0, 0.4, 10] }), (g) => bubbles(g, [[850, 220, 46], [770, 120, 26], [915, 110, 20]]));
  },
  /** 2 四角い水槽とクマノミ（アイコン＝水槽） */
  '02_tank': () => {
    const s = stage();
    const t = tank(s, { shape: 'box', w: 220, h: 200, d: 110 }, { frame: 0xffffff, water: 0.06, glass: 0.04, sand: 0xffe9b8 });
    waterBack(s, 2.22, 1.9, [0, 0.98, -0.5]);
    decorate(t, [['rock50', -0.6, -0.1, { s: 1.6, ry: 0.4 }], ['rock30', 0.72, -0.1, { s: 1.5, ry: 1.2 }], ['heteractis', -0.6, -0.1, { s: 3, sink: 0.14 }], ['tosaka', 0.74, -0.1, { s: 2.6, seed: 5 }]]);
    fish(s, 'kakure', { size: 1.75, yaw: 25, pitch: 4, at: [0.02, 1.16, 0.3], t: 0.15 });
    return solo((g) => bg(g, [[0, '#ffd45e'], [1, '#ff9f3d']]), s, camera({ pos: [0, 1.6, 34], look: [0, 1.0, 0], fov: 4.3 }));
  },
  /** 3 ジンベエザメの大水槽と来館者 */
  '03_jinbei': () => {
    const s = stage({ ground: 0x5d8fc8, hemi: 2.6, key: 2.6 });
    fish(s, 'jinbei', { size: 3.7, yaw: 38, pitch: 3, roll: 36, at: [-0.08, 0.72, 0], t: 0.6 });
    const p = stage();
    visitors(p, [[-0.62, 0, 180, 0.52], [-0.33, 0, 180, 0.34], [0.5, 0, 180, 0.52]], 0x04142f);
    const people = shoot(p, camera({ pos: [0, 0.9, 10], look: [0, 0.9, 0], fov: 12.5 }));
    const [cv, g] = board();
    bg(g, [[0, '#6fe0fa'], [0.55, '#1f97e2'], [1, '#0b47a4']]);
    rays(g, RAYS, 760);
    lay(g, shoot(s, camera({ pos: [0, 0.3, 10] })), 'saturate(1.35) contrast(1.1) brightness(1.25)');
    // 影絵は少し太らせて、腕と体のすき間を埋める（小さくしても人に見える）
    for (let a = 0; a < 16; a++) g.drawImage(people, Math.cos(a * 0.3927) * 7, Math.sin(a * 0.3927) * 7 + 4);
    g.fillStyle = '#04142f';
    g.fillRect(0, 925, 1024, 99);
    return cv;
  },
  /** 4 円形水槽（いまのアイコンを明るく・大きく） */
  '04_round': () => {
    const s = stage();
    const t = tank(s, 'round', { frame: 0xffffff, water: 0.12, glass: 0.1, sand: 0xffe9b8 });
    decorate(t, [['rock50', -0.16, -0.1, { s: 1.0, ry: 0.4 }], ['rock30', 0.28, 0, { s: 0.9, ry: 1.4 }], ['heteractis', -0.16, -0.1, { s: 1.6, sink: 0.07 }], ['tosaka', 0.3, 0, { s: 1.4, seed: 5 }]]);
    fish(s, 'kakure', { size: 0.92, yaw: 25, pitch: 4, at: [0.0, 0.76, 0.28], t: 0.15 });
    return solo((g) => { bg(g, [[0, '#2aa7ee'], [1, '#0a4fb0']]); glow(g, 512, 520, 560, '170,240,255', 0.95); }, s, camera({ pos: [0, 2.0, 5.2], look: [0, 0.56, 0], fov: 17.6 }));
  },
  /** 5 ペンギン */
  '05_penguin': () => {
    const s = stage({ ground: 0xb8d4ea });
    fish(s, 'humboldt', { size: 4.2, yaw: 56, at: [-0.05, 0, 0], top: 1.5 });
    return solo((g) => { bg(g, SEA); glow(g, 512, 420, 560, '255,255,255', 0.4); }, s, camera({ pos: [0, 0.3, 10], fov: 20 }), (g) => bubbles(g, [[160, 260, 50], [250, 140, 26], [885, 480, 38]]));
  },
  /** 6 トンネル水槽 */
  '06_tunnel': () => {
    const s = stage({ hemi: 2.2 });
    fish(s, 'nanyoumanta', { size: 2.1, yaw: 78, pitch: 52, at: [0, 0.98, 0.5] });
    fish(s, 'kiirohagi', { size: 0.62, yaw: 20, at: [-1.22, 0.02, 0], t: 0.3 });
    fish(s, 'nanyouhagi', { size: 0.74, yaw: 20, flip: true, at: [1.2, -0.12, 0], t: 0.3 });
    // 通路：トンネル水槽と同じ形（半円＋まっすぐな壁）のガラスの縁と、奥の明るい出口
    const arch = (r, color, z) => {
      const sh = new THREE.Shape();
      sh.moveTo(-r, -2.2); sh.lineTo(-r, -0.72); sh.absarc(0, -0.72, r, Math.PI, 0, true); sh.lineTo(r, -2.2);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 48), new THREE.MeshBasicMaterial({ color }));
      m.position.z = z;
      s.add(m);
    };
    arch(0.98, 0xffffff, 0.6);
    arch(0.88, 0x0d4f9e, 0.61);
    arch(0.66, 0x3fc4f2, 0.62);
    visitors(s, [[-0.17, 1.2, 180, 0.78, -1.62], [0.26, 1.2, 180, 0.52, -1.62]]);
    return solo((g) => { bg(g, SEA); rays(g, RAYS); }, s, camera({ pos: [0, 0, 10] }), (g) => { g.fillStyle = '#ffe9b8'; g.fillRect(0, 960, 1024, 64); });
  },
  /** 7 光るミズクラゲ */
  '07_kurage': () => {
    const s = stage({ hemi: 2.6, rim: 2 });
    fish(s, 'mizukurage', { size: 2.75, at: [-0.05, 0.42, 0], pitch: 12 });
    fish(s, 'mizukurage', { size: 0.85, at: [1.15, -0.75, -1], pitch: -14 });
    return solo((g) => { bg(g, [[0, '#3b35c4'], [0.6, '#221b86'], [1, '#100c4c']]); glow(g, 490, 400, 560, '110,200,255', 0.85); }, s, camera({ pos: [0, -0.6, 10] }), (g) => bubbles(g, [[170, 850, 30], [240, 930, 16]]));
  },
  /** 8 人気の3種 */
  '08_trio': () => {
    const s = stage();
    fish(s, 'kiirohagi', { size: 1.7, yaw: 24, at: [0.72, 0.72, -0.6], t: 0.2 });
    fish(s, 'nanyouhagi', { size: 2.15, yaw: 24, flip: true, at: [-0.5, 0.36, 0], t: 0.5 });
    fish(s, 'kakure', { size: 2.35, yaw: 28, pitch: 4, at: [0.2, -0.72, 0.9], t: 0.15 });
    return solo((g) => { bg(g, SEA); rays(g, RAYS); }, s, camera({ pos: [0, 0.3, 10] }), (g) => bubbles(g, [[190, 175, 44], [275, 88, 24]]));
  },
  /** 9 水族館の箱庭 */
  '09_diorama': () => {
    const s = stage({ keyPos: [2, 7, 6] });
    box(s, 4.4, 0.22, 4.4, 0xf6e7c4, 0, -0.11, 0);
    box(s, 4.4, 2.5, 0.18, 0x2f7fd0, 0, 1.25, -2.2);
    box(s, 0.18, 2.5, 4.4, 0x3f97e4, -2.2, 1.25, 0);
    const big = tank(s, { shape: 'box', w: 330, h: 190, d: 90 }, { frame: 0xffffff, water: 0.2 });
    big.position.set(0.15, 0, -1.6);
    fish(s, 'jinbei', { size: 3.0, yaw: 12, roll: 25, at: [0.05, 1.05, -1.5], t: 0.5 });
    const cy = tank(s, { shape: 'cylinder', w: 120, h: 150, d: 120 }, { frame: 0xffffff, water: 0.16 });
    cy.position.set(1.15, 0, 0.75);
    fish(s, 'kakure', { size: 1.05, yaw: 5, at: [1.15, 0.8, 0.85], t: 0.1 });
    const side = tank(s, { shape: 'box', w: 70, h: 140, d: 170 }, { frame: 0xffffff, water: 0.16 });
    side.position.set(-1.7, 0, 0.75);
    fish(s, 'nanyouhagi', { size: 0.9, yaw: 88, at: [-1.6, 0.8, 0.75], t: 0.1 });
    visitors(s, [[-0.3, 0.1, 200, 0.75], [0.15, 0.2, 170, 0.5], [0.1, 1.6, 90, 0.75]]);
    return solo((g) => bg(g, [[0, '#ffe27a'], [1, '#ffb347']]), s, camera({ pos: [9, 8.2, 11.5], look: [-0.05, 0.72, -0.1], fov: 21 }));
  },
  /** 10 チンアナゴ（採用：アプリと Web のアイコン） */
  '10_chinanago': () => garden(EELS),
  /** 10 の SNS のプロフィール用（丸く切り抜かれても欠けない配置） */
  sns: () => garden(EELS, { k: 0.86, air: [[262, 262, 40], [345, 178, 22]] }),
};
