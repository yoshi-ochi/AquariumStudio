/** 生き物の話のシリーズ（Day）のうち、環境保護区の海で撮る回（開発用）。長さは dur、字幕は lines に書く */
import * as THREE from 'three';
import { makeField } from '../sets.js';
import { crowdCam, follow, gathered, motions, plunge } from '../kit.js';

/** 終わりの募集の字幕 */
const ask = (at, to) => [
  { at, to, cap: 'ほしい生き物、\nコメントで募集中', size: 78 },
  { at: at + 0.4, to, cap: '水族館をつくるゲーム「アクスタ」', size: 46, y: 590 },
];

const BIRDS = ['emperorpenguin', 'kogatapenguin', 'gentoo'];
/** 頭の先の向きの、上下の傾き（泳いでいるときは体の +Y が進む向き） */
const tilt = (f) => Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(f.quaternion).y);
/** 水面の下 3m ほどを、水平に泳いでいる個体（沖のほうを優先） */
const swimming = (m, f) => (m.st === 'swim' ? 0 : -9) - Math.abs(f.parent.userData.ctx.box.surf - f.position.y - 3.4) - 4 * tilt(f) - 0.08 * Math.max(0, Math.min(f.position.x, f.position.z) + 6);
/**
 * 陸で、世界の向き az（度）から撮るのに向いた個体を選ぶ点。前に立つ仲間が少なく、顔がカメラの斜め前を向いているほど高い。
 * mate：この種が、体のすぐ横の少し奥に立っていると高い（大きさを比べる）
 */
const posing = (az, { mate = null, side = 0.5, face = 0.6, turn = 1.5 } = {}) => {
  const [x, z] = [Math.sin((az * Math.PI) / 180), Math.cos((az * Math.PI) / 180)];
  return (m, f) => {
    if (m.st !== 'ashore') return -99;
    const rel = f.parent.children.filter((o) => o !== f && o.userData.motion?.st === 'ashore').map((o) => {
      const [dx, dz] = [o.position.x - f.position.x, o.position.z - f.position.z];
      return { id: o.userData.motion.c.id, near: dx * x + dz * z, lat: Math.abs(dx * z - dz * x) };
    });
    const block = rel.filter((o) => o.near > 0.15 && o.near < 4 && o.lat < 0.55).length;
    const h = new THREE.Vector3(1, 0, 0).applyQuaternion(f.quaternion); // 顔の向き（モデルの +X）
    const pair = mate ? Math.min(3, ...rel.filter((o) => o.id === mate).map((o) => Math.abs(o.lat - side) + Math.abs(o.near + 0.35))) : 0;
    return -2 * block - turn * Math.abs(h.x * x + h.z * z - face) - 2 * pair;
  };
};
/** 集めるために寒がらせた群れを元の気分に戻して、海へ帰す */
const letGo = (s) => {
  for (const m of BIRDS.flatMap((id) => motions(s, id))) Object.assign(m.need, { cold: 0, tired: 0 });
  plunge(s, BIRDS, { r: 3, lead: 0.9, gap: 0.16 });
};

export const SERIES = [
  {
    id: 'd18-penguin', field: true, pre: 5, dur: 24, end: 99, cover: 1.2,
    sets: () => ({ sea: makeField({ id: 'icefloe', creatures: { emperorpenguin: 34, kogatapenguin: 60, gentoo: 40 } }) }),
    grade: { con: 1.1, sat: 1.2 },
    shots: [
      { d: 3.6, until: gathered(BIRDS, 11, 3), make: () => crowdCam(BIRDS, { d: [8.6, 7.2], az: [228, 238], el: 9, up: 0.35, fov: 46, r: 3 }) },
      { d: 4.6, make: () => follow({ id: 'emperorpenguin', pick: posing(222), rel: false, sea: true, d: [3.8, 3.2], az: [212, 232], el: 3, up: 0.12, fov: 40 }) },
      { d: 4.6, make: () => follow({ id: 'kogatapenguin', pick: posing(228, { mate: 'emperorpenguin', turn: 3 }), rel: false, sea: true, d: [3.4, 2.7], az: [234, 222], el: 5, up: 0.36, fov: 40 }) },
      { d: 2.6, on: letGo, make: () => crowdCam(BIRDS, { d: [7.6, 7], az: [226, 232], el: 8, up: 0.3, fov: 46, r: 3 }) },
      { d: 4.9, skip: 6, make: () => follow({ id: 'gentoo', pick: swimming, d: [2, 2.8], az: [62, 84], el: [6, 8], fov: 50, sea: true, under: true }) },
      { d: 3.7, skip: 3, make: () => follow({ id: 'gentoo', pick: swimming, d: [3.4, 4.8], az: [70, 100], el: [-16, -24], fov: 60, sea: true, under: true }) },
    ],
    lines: [
      { at: 0.1, to: 3.4, cap: 'ペンギンの、\n「いちばん」', size: 96 },
      { at: 3.7, to: 6.1, cap: 'いちばん大きい\nコウテイペンギン' },
      { at: 6.2, to: 8.1, cap: '背の高さは\n1mをこえる' },
      { at: 8.3, to: 10.7, cap: 'いちばん小さい\nコガタペンギン' },
      { at: 10.8, to: 12.7, cap: '背の高さは\n30cmほど' },
      { at: 15.6, to: 19.6, cap: '泳ぎがいちばん速いとされる\nジェンツーペンギン', size: 66 },
      ...ask(20.1, 23.8),
    ],
  },
];
/** Day 18 の表紙：コガタとコウテイが並ぶ所を引いて撮る（still d18c、10秒） */
const [d18] = SERIES;
SERIES.push({ ...d18, id: 'd18c-cover', lines: [{ at: 0, to: 0, cap: '' }], shots: [...d18.shots.slice(0, 2), { ...d18.shots[2], make: () => follow({ id: 'emperorpenguin', pick: posing(228, { mate: 'kogatapenguin', turn: 3 }), rel: false, sea: true, d: 5.6, az: 228, el: 3, up: 0.5, fov: 34 }) }] });
