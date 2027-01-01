/** 特別編「鳥類が、追加されました」第1〜6弾（開発用。各3種・20秒）。1種につき、立つ（浮く）姿と飛ぶ姿を1カットずつ。台本は docs/sns/birds.md */
import * as THREE from 'three';
import { makeField } from '../sets.js';
import { follow, motions } from '../kit.js';

const rad = (d) => (d * Math.PI) / 180;
const _h = new THREE.Vector3();
/** 個体の周りの景色（木・岩・草。水面などの透ける物と生き物は除く） */
function scenery(f) {
  const scene = f.parent.parent.parent;
  if (scene.userData.prSolid) return scene.userData.prSolid;
  const list = [];
  const walk = (o) => {
    if (o === f.parent || !o.visible) return;
    if (o.isMesh && !o.material.transparent) list.push(o);
    o.children.forEach(walk);
  };
  walk(scene);
  return (scene.userData.prSolid = list);
}
/** 個体から向き az・el（度）の r m 先のカメラまでに、景色が無いか（片面だけの葉もあるので、両側から見る） */
function clear(f, az, el, r, up = 0.1) {
  const o = f.getWorldPosition(new THREE.Vector3());
  o.y += up;
  const d = new THREE.Vector3(Math.sin(rad(az)) * Math.cos(rad(el)), Math.sin(rad(el)), Math.cos(rad(az)) * Math.cos(rad(el)));
  const ray = new THREE.Raycaster(o, d, 0.02, r);
  if (ray.intersectObjects(scenery(f), false).length) return false;
  ray.set(o.clone().addScaledVector(d, r), d.clone().negate());
  ray.far = r - 0.02;
  return !ray.intersectObjects(scenery(f), false).length;
}

/** 立っている（wet なら水に浮いている）個体のうち、顔がカメラの斜め前を向き、前に仲間も景色も無いもの（0 に近いほどよい） */
const posed = ({ az, el, d, end = [az, d], wet = false, face = 0.55 }) => (m, f) => {
  if (m.fly) return -99;
  const a = rad(az);
  _h.set(1, 0, 0).applyQuaternion(f.quaternion);
  const over = f.position.y - f.parent.userData.ctx.box.surf;
  if (wet !== 'any' && (wet ? over > -0.02 : over < 0.02)) return -50; // 水に浮いているか、足まで水の上に出ているか（any はどちらでもよい）
  const others = f.parent.children.filter((o) => o !== f && o.userData.motion).map((o) => {
    const [dx, dz] = [o.position.x - f.position.x, o.position.z - f.position.z];
    return { fly: o.userData.motion.fly, far: Math.hypot(dx, dz), near: dx * Math.sin(a) + dz * Math.cos(a), lat: Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) };
  });
  const crowd = others.filter((o) => (o.fly ? o.fly.st !== 'air' && o.far < 2 + d * 1.5 : o.near > -m.L * 0.3 && o.near < d * 1.6 && o.lat < m.L * 0.5 + o.near * 0.45 + 0.1)).length;
  const twin = others.filter((o) => !o.fly && Math.abs(o.near) < m.L * 2.5 && o.lat < m.L * 0.8).length; // すぐ後ろに重なると、1羽に頭が2つあるように見える
  const s = -2 * twin - 3 * Math.abs(_h.x * Math.sin(a) + _h.z * Math.cos(a) - face) - 2 * crowd;
  if (s < -2.5) return s - 8;
  const wall = clear(f, az + 180, 4, Math.max(2.5, d * 2), m.L * 0.5) ? 0 : 1; // すぐ後ろが幹や岩だと、暗くて見えにくい
  const late = [0.2, 0.55].filter((k) => !clear(f, end[0], el, end[1] * 1.15, m.L * k)).length; // カメラが動き終わる所でも、前が開けているか
  return s - wall - 3 * late - 3 * [[-7, 0.2], [0, 0.2], [7, 0.2], [0, 0.55], [0, 0.06]].filter(([q, k]) => !clear(f, az + q, el, d * 1.15, m.L * k)).length;
};
/** 飛んでいる個体のうち、これからもしばらくまっすぐ飛び、カメラの側が開けているもの */
const flying = ({ az, el, d, dur = 2.3 }) => (m, f) => {
  if (m.fly?.st !== 'air' || m.fly.hang > 0) return -99;
  const way = (m.yaw * 180) / Math.PI + 90; // 進む向き（+z から +x へ測る角度）
  const gone = Math.hypot(m.x + Math.cos(m.yaw) * m.v * dur, m.z - Math.sin(m.yaw) * m.v * dur);
  const s = -Math.abs(m.fly.yw) * 1.5 - 0.3 * Math.max(0, gone - m.air0.room * 0.75);
  if (s < -2) return s - 8;
  // いまと、撮り終わるころの両方で、カメラまでの間に物が無いか
  const at = f.position.clone();
  let n = 0;
  const e = rad(way + az);
  const mates = f.parent.children.map((o) => o.userData.motion).filter((o) => o?.fly && o !== m);
  for (const t of [0, dur * 0.25, dur * 0.5, dur * 0.75, dur]) {
    if (n > 2) break;
    f.position.set(at.x + Math.cos(m.yaw) * m.v * t, at.y, at.z - Math.sin(m.yaw) * m.v * t);
    f.updateMatrixWorld();
    n += [-8, 8].filter((q) => !clear(f, way + az + q, el, d * 1.15, 0)).length;
    // 仲間が、カメラとの間に入ってこないか
    n += mates.filter((o) => {
      const [dx, dz] = [o.x + Math.cos(o.yaw) * o.v * t - f.position.x, o.z - Math.sin(o.yaw) * o.v * t - f.position.z];
      const near = dx * Math.sin(e) + dz * Math.cos(e);
      return near > 0 && near < d * 1.8 && Math.abs(o.y - f.position.y) < d * 0.8 && Math.abs(dx * Math.cos(e) - dz * Math.sin(e)) < d * 0.5 + m.L;
    }).length;
  }
  f.position.copy(at);
  f.updateMatrixWorld();
  return s - 0.8 * n;
};
/** 立つ姿を撮る前：空の仲間を順に降ろし、立っている仲間は飛び立たせない */
const settle = (s, id) => motions(s, id).forEach((m, i) => {
  if (!m.fly) m.flyIn = Math.max(m.flyIn, 20);
  else if (m.fly.st === 'air' && m.fly.t > 3) m.fly.t = (i % 6) * 0.5;
});
/** よい個体（点が least より上）が出るまで、描かずに進める。見るのは10コマごと。10秒待っても出なければ、10秒につき1点ずつ甘くする */
const wait = (id, score, least, up = true) => {
  let k = 0;
  return (s) => (up || settle(s, id), k++ % 10 === 0) && (s.tank.children.find((c) => c.name === 'life')?.children ?? []).some((f) => f.userData.motion?.c.id === id && score(f.userData.motion, f) > least - Math.max(0, k / 300 - 1));
};
/** 空にいる仲間を、撮り終わるまで降ろさない・立っている仲間を飛び立たせない */
const hold = (s, id, up) => {
  for (const m of motions(s, id)) {
    if (m.fly) up && (m.fly.t = Math.max(m.fly.t, 8));
    else if (!up) m.flyIn = Math.max(m.flyIn, 20);
  }
};

/** 立ち姿のカット。az は世界の向き（度。180〜300 が水の側）。least：これより悪い個体しかいなければ、待つ */
const stand = (id, set, { d, az, el = 7, wet, face, least = -1.3, ...o }) => {
  const pick = posed({ az: az[0], el, d: d[0], end: [az[1], d[1]], wet, face });
  return { d: 2.1, set, on: (s) => hold(s, id, false), until: wait(id, pick, least, false), make: () => follow({ id, rel: false, fov: 36, up: 0.02, fill: 0.72, d, az, el, pick, ...o }) };
};
/** 飛ぶ姿のカット。az は進む向きからの角度（0 = 正面、90 = 横） */
const fly = (id, set, { d, az, el = 4, dur = 2.3, least = -0.7, ...o }) => {
  const pick = flying({ az: az[0], el, d: d[0], dur });
  return {
    d: dur, set, until: wait(id, pick, least),
    on: (s) => { const all = motions(s, id); all.filter((m) => !m.fly).slice(0, Math.ceil(all.length / 2)).forEach((m, i) => (m.flyIn = 0.1 * i)); },
    make: () => { let held = false; const cam = follow({ id, rel: true, fov: 46, lag: Math.max(10, 18 / d[0]), fill: 0.8, d, az, el, pick, ...o }); return (u, dt, s, lt) => { if (!held) held = (hold(s, id, true), true); return cam(u, dt, s, lt); }; },
  };
};

const ask = (at, to) => [
  { at, to, cap: 'ほしい生き物、\nコメントで募集中', size: 78 },
  { at: at + 0.4, to, cap: '水族館をつくるゲーム「アクスタ」', size: 46, y: 590 },
];
/** open：はじめ 3.2 秒、cuts：1種につき [立つ, 飛ぶ]、last：終わり 3.6 秒。a：[種の名前, ひとこと] */
const birds = (n, id, sets, open, cuts, last, a, o = {}) => ({
  id, field: true, pre: 8, dur: 20, end: 99, cover: 1.6, sets, grade: { con: 1.08, sat: 1.15 },
  shots: [{ ...open, d: 3.2 }, ...cuts.flat(), { ...last, d: 3.6 }],
  lines: [
    { at: 0.1, to: 3, cap: '鳥類が、\n追加されました', size: 92 },
    { at: 0.1, to: 3, cap: `特別編 第${n}弾`, size: 54, y: 610 },
    ...a.flatMap(([name, text], i) => [{ at: 3.3 + i * 4.4, to: 7.5 + i * 4.4, cap: name, size: name.length > 9 ? 76 : 88 }, { at: 4.8 + i * 4.4, to: 7.5 + i * 4.4, cap: text, size: 58, y: 500 }]),
    ...ask(16.6, 19.8),
  ],
  ...o,
});

export const BIRD_FILMS = [
  birds(1, 'b1-parrot', () => ({ r: makeField({ id: 'rainforest', creatures: { onioohashi: 9, rurikongou: 9, kibatan: 7 } }) }),
    fly('rurikongou', 'r', { dur: 3.2, d: [3.6, 3], az: [50, 70] }),
    [
      [stand('onioohashi', 'r', { d: [1.5, 1.3], az: [255, 265] }), fly('onioohashi', 'r', { d: [2.4, 2.1], az: [65, 80] })],
      [stand('rurikongou', 'r', { d: [1.8, 1.6], az: [255, 265] }), fly('rurikongou', 'r', { d: [2.6, 2.2], az: [60, 75] })],
      [stand('kibatan', 'r', { d: [1.3, 1.1], az: [255, 265] }), fly('kibatan', 'r', { d: [2.4, 2], az: [60, 75] })],
    ],
    fly('kibatan', 'r', { dur: 3.6, d: [3.8, 4.4], az: [40, 60] }),
    [['オニオオハシ', '大きなくちばしで、\n体の熱を逃がす'], ['ルリコンゴウインコ', '固い木の実も、\n割って食べる'], ['キバタン', '黄色い冠羽を立てて、\n気持ちを表す']]),
  birds(2, 'b2-kingfisher', () => ({ s: makeField({ id: 'stream', creatures: { kawasemi: 10, yamasemi: 8 } }), v: makeField({ id: 'river', creatures: { yatsugashira: 10 } }) }),
    fly('yamasemi', 's', { dur: 3.2, d: [2.2, 1.9], az: [50, 70] }),
    [
      [stand('kawasemi', 's', { d: [0.55, 0.48], az: [255, 265] }), fly('kawasemi', 's', { fill: 1.2, d: [0.8, 0.7], az: [65, 80] })],
      [stand('yamasemi', 's', { d: [1.05, 0.9], az: [255, 265] }), fly('yamasemi', 's', { d: [1.6, 1.4], az: [65, 80] })],
      [stand('yatsugashira', 'v', { d: [0.8, 0.7], az: [255, 265] }), fly('yatsugashira', 'v', { d: [1.2, 1], az: [60, 75] })],
    ],
    fly('kawasemi', 's', { dur: 3.6, fill: 1.2, d: [1, 1.2], az: [40, 60] }),
    [['カワセミ', '背中の青は、\n羽のつくりが生む色'], ['ヤマセミ', '日本でいちばん大きい、\nカワセミの仲間'], ['ヤツガシラ', '頭の冠羽を、\n扇のように開く']]),
  birds(3, 'b3-crane', () => ({ l: makeField({ id: 'lake', creatures: { shimaenaga: 18 } }), w: makeField({ id: 'wetland', creatures: { tancho: 8, toki: 9 } }) }),
    fly('tancho', 'w', { dur: 3.2, d: [6, 5.2], az: [50, 70] }),
    [
      [stand('shimaenaga', 'l', { d: [0.45, 0.38], az: [45, 55] }), fly('shimaenaga', 'l', { fill: 1.2, d: [0.7, 0.6], az: [55, 70] })],
      [stand('tancho', 'w', { up: 0.2, d: [5, 4.6], az: [255, 265] }), fly('tancho', 'w', { d: [4.6, 4], az: [65, 80] })],
      [stand('toki', 'w', { d: [1.8, 1.6], az: [255, 265] }), fly('toki', 'w', { d: [2.8, 2.4], az: [60, 75] })],
    ],
    fly('toki', 'w', { dur: 3.6, d: [4.6, 5.2], az: [40, 60] }),
    [['シマエナガ', '北海道にすむ、\n顔の白いエナガ'], ['タンチョウ', '頭の赤は、\n羽ではなく皮ふ'], ['トキ', '日本で一度絶滅し、\n佐渡の空にもどった']]),
  birds(4, 'b4-swan', () => ({ l: makeField({ id: 'lake', creatures: { oohakucho: 9, karugamo: 14 } }), t: makeField({ id: 'tidalflat', creatures: { aosagi: 8 } }) }),
    fly('oohakucho', 'l', { dur: 3.2, d: [6, 5.2], az: [50, 70] }),
    [
      [stand('oohakucho', 'l', { d: [3, 2.6], az: [45, 55], wet: true }), fly('oohakucho', 'l', { d: [4.6, 4], az: [65, 80] })],
      [stand('aosagi', 't', { up: 0.12, d: [3, 2.8], az: [255, 265] }), fly('aosagi', 't', { d: [3.4, 3], az: [60, 75] })],
      [stand('karugamo', 'l', { d: [1.4, 1.2], az: [45, 55], wet: true }), fly('karugamo', 'l', { d: [2.2, 1.9], az: [60, 75] })],
    ],
    fly('karugamo', 'l', { dur: 3.6, d: [3.6, 4.2], az: [40, 60] }),
    [['オオハクチョウ', 'シベリアなどから渡り、\n日本で冬を越す'], ['アオサギ', '日本で見られるサギで、\n最大級'], ['カルガモ', 'くちばしの先だけが、\n黄色い']]),
  birds(5, 'b5-seabird', () => ({ c: makeField({ id: 'cliff', creatures: { albatross: 6, aoashi: 16, umineko: 12 } }) }),
    fly('umineko', 'c', { dur: 3.2, d: [3.6, 3], az: [50, 70] }),
    [
      [stand('albatross', 'c', { d: [2.4, 2.1], az: [225, 235] }), fly('albatross', 'c', { d: [5.4, 4.8], az: [55, 70] })],
      [stand('aoashi', 'c', { d: [1.9, 1.6], az: [225, 235] }), fly('aoashi', 'c', { d: [3, 2.6], az: [60, 75] })],
      [stand('umineko', 'c', { d: [1.2, 1], az: [225, 235], wet: 'any' }), fly('umineko', 'c', { d: [2.6, 2.2], az: [60, 75] })],
    ],
    fly('albatross', 'c', { dur: 3.6, d: [5.4, 6], az: [65, 80], least: -0.3 }),
    [['ワタリアホウドリ', '広げた翼は3mにも。\n鳥の中で最大級'], ['アオアシカツオドリ', '青い足を見せて踊り、\n求愛する'], ['ウミネコ', 'ネコのような声で鳴く']]),
  birds(6, 'b6-sparrow', () => ({ r: makeField({ id: 'rainforest', creatures: { bunchou: 14 } }), v: makeField({ id: 'river', creatures: { suzume: 20, barnswallow: 15 } }) }),
    fly('barnswallow', 'v', { dur: 3.2, fill: 1.2, d: [1.2, 1], az: [50, 70] }),
    [
      [stand('bunchou', 'r', { d: [0.45, 0.4], az: [255, 265] }), fly('bunchou', 'r', { fill: 1.2, d: [0.75, 0.65], az: [60, 75] })],
      [stand('suzume', 'v', { face: 0.1, least: -0.6, d: [0.45, 0.4], az: [255, 265] }), fly('suzume', 'v', { fill: 1.2, d: [0.75, 0.65], az: [60, 75] })],
      [stand('barnswallow', 'v', { face: 0.2, least: -0.9, d: [0.5, 0.44], az: [205, 215] }), fly('barnswallow', 'v', { fill: 1.2, d: [0.95, 0.8], az: [60, 75] })],
    ],
    fly('suzume', 'v', { dur: 3.6, fill: 1.2, d: [1.3, 1.6], az: [40, 60] }),
    [['ブンチョウ', 'ふるさとは、\nインドネシア'], ['スズメ', '白いほおの、\n黒い点が目印'], ['ツバメ', '泥と枯れ草で、\n軒下に巣をつくる']]),
];
