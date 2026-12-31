/** 生き物の話のシリーズ（Day）のうち、環境保護区の海で撮る回（開発用）。長さは dur、字幕は lines に書く */
import * as THREE from 'three';
import { makeField } from '../sets.js';
import { crowdCam, follow, gathered, inView, motions, plunge } from '../kit.js';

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

/** 個体の頭の向き（+X）が、世界の向き az（度）のカメラの斜め前を向き、間に物が無いほど高い。land：1 = 陸の上、-1 = 水の中、0 = どちらでも */
const facing = (az, { land = 0, face = 0.55, el = 6, r = 6, back = 0.2, side = 1.1 } = {}) => (m, f) => {
  const a = (az * Math.PI) / 180;
  const h = new THREE.Vector3(1, 0, 0).applyQuaternion(f.quaternion);
  const dry = f.position.y - f.parent.userData.ctx.box.surf > -0.02;
  const crowd = f.parent.children.filter((o) => {
    const [dx, dz] = [o.position.x - f.position.x, o.position.z - f.position.z];
    const near = dx * Math.sin(a) + dz * Math.cos(a);
    return o !== f && near > back && near < r && Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < side;
  }).length;
  return -3 * Math.abs(h.x * Math.sin(a) + h.z * Math.cos(a) - face) - 2 * crowd - (land && dry !== land > 0 ? 9 : 0) - (m.st === 'move' || m.st === 'slip' ? 3 : 0) - 3 * [-14, -7, 0, 7, 14].filter((q) => !inView(f, az + q, el, r)).length;
};
const one = (id, set, o, p = {}) => ({ d: 4.4, set, make: () => follow({ id, rel: false, up: 0.1, fov: 40, pick: facing(o.az[0], p), ...o }) });
/** 「水辺の動物が追加されました」の3本（各3種）。a：[種の名前, ひとこと] */
const trio = (n, id, sets, open, cuts, a) => ({
  id, field: true, pre: 6, dur: 20, end: 99, cover: 1.2, sets,
  grade: { con: 1.08, sat: 1.15 },
  shots: [open, ...cuts, { ...open, d: 3.6, skip: 3 }],
  lines: [
    { at: 0.1, to: 3, cap: '水辺の動物が、\n追加されました', size: 88 },
    { at: 0.1, to: 3, cap: `第${n}弾`, size: 54, y: 590 },
    ...a.flatMap(([name, text], i) => [{ at: 3.3 + i * 4.4, to: 7.5 + i * 4.4, cap: name, size: 88 }, { at: 4.8 + i * 4.4, to: 7.5 + i * 4.4, cap: text, size: 58, y: 560 }]),
    ...ask(16.6, 19.8),
  ],
});
SERIES.push(
  trio(1, 'w1-otter', () => ({ m: makeField({ id: 'mangrove', creatures: { kotsumekawauso: 16 } }), p: makeField({ id: 'wetland', creatures: { kamonohashi: 20 } }), k: makeField({ id: 'kelp', creatures: { rakko: 12 } }) }),
    { ...one('kotsumekawauso', 'm', { d: [2.6, 2.2], az: [215, 225], el: 10 }, { land: 1 }), d: 3.2 },
    [one('kotsumekawauso', 'm', { d: [1.7, 1.4], az: [240, 228], el: 8 }, { land: 1 }), one('kamonohashi', 'p', { d: [1.3, 1], az: [225, 240], el: 14 }, { land: 1 }), one('rakko', 'k', { d: [2.6, 2.1], az: [215, 235], el: 16 })],
    [['コツメカワウソ', 'いちばん小さなカワウソ'], ['カモノハシ', '卵を産む、ほ乳類'], ['ラッコ', 'おなかの上で、貝を割る']]),
  trio(2, 'w2-capybara', () => ({ m: makeField({ id: 'wetland', creatures: { kapibara: 8 } }), c: makeField({ id: 'wetland', creatures: { kobitokaba: 6 } }), b: makeField({ id: 'wetland', creatures: { amerikabiibaa: 9 } }) }),
    { ...one('kapibara', 'm', { d: [4, 3.4], az: [215, 225], el: 9 }, { land: 1, back: -1, side: 1.8 }), d: 3.2 },
    [one('kapibara', 'm', { d: [2.4, 2], az: [240, 228], el: 7 }, { land: 1 }), one('amerikabiibaa', 'b', { d: [2.2, 1.8], az: [225, 240], el: 13, fill: 0.85 }, { land: 1, el: 2, r: 3, side: 1.6, back: -0.6 }), one('kobitokaba', 'c', { d: [3.4, 2.8], az: [215, 232], el: 8 }, { land: 1, back: -2, side: 2.6 })],
    [['カピバラ', 'ネズミの仲間で、いちばん大きい'], ['アメリカビーバー', '木をかじって、ダムをつくる'], ['コビトカバ', '体重は、カバの10分の1ほど']]),
  trio(3, 'w3-seal', () => ({ m: makeField({ id: 'icefloe', creatures: { gomafuazarashi: 16 } }), b: makeField({ id: 'icefloe', creatures: { hokkyokuguma: 7 } }), k: makeField({ id: 'bay', creatures: { sunameri: 9 } }) }),
    { ...one('gomafuazarashi', 'm', { d: [4.4, 3.8], az: [220, 230], el: 9 }, { land: 1 }), d: 3.2 },
    [one('gomafuazarashi', 'm', { d: [2.8, 2.3], az: [240, 228], el: 6 }, { land: 1 }), { ...one('sunameri', 'k', { d: [3.6, 3], az: [55, 75], el: 4, rel: true, fov: 50, under: true, fill: 0.74 }), skip: 2 }, one('hokkyokuguma', 'b', { d: [5, 4.2], az: [218, 234], el: 6 }, { land: 1 })],
    [['ゴマフアザラシ', 'ゴマのような、まだら模様'], ['スナメリ', '背びれのない、小さなクジラの仲間'], ['ホッキョクグマ', '白い毛の下の、皮膚は黒い']]),
);

/** 泳いでいる大きな個体のうち、水面・底から離れ、水平に近いもの */
const cruising = (m, f) => -Math.abs(f.position.y - f.parent.userData.ctx.box.surf * 0.6) - 8 * Math.abs(new THREE.Vector3(1, 0, 0).applyQuaternion(f.quaternion).y);
const swim = (id, set, o) => ({ d: 5, set, skip: 2, make: () => follow({ id, pick: cruising, rel: true, el: 4, fov: 55, fill: 0.86, sea: false, under: true, ...o }) });
SERIES.push({
  id: 'd19-whale', field: true, pre: 6, dur: 24, end: 99, cover: 6,
  sets: () => ({ a: makeField({ id: 'whale', creatures: { shironagasu: 2 } }), b: makeField({ id: 'whale', creatures: { makkoukujira: 4 } }), c: makeField({ id: 'icefloe', creatures: { ikkaku: 9 } }) }),
  grade: { con: 1.1, sat: 1.15 },
  shots: [
    { ...swim('shironagasu', 'a', { d: [9, 12], az: [35, 60], el: -8, fov: 62, fill: 1.1 }), d: 3.4, exp: 1.45 },
    { ...swim('shironagasu', 'a', { d: [12, 15], az: [42, 62], fill: 0.95 }), d: 5.4, exp: 1.45 },
    { ...swim('makkoukujira', 'b', { d: [9, 11], az: [50, 80], fill: 0.95 }), d: 5.8, exp: 1.9 },
    { ...swim('ikkaku', 'c', { d: [5, 6], az: [60, 95] }), d: 5.4 },
    { ...swim('ikkaku', 'c', { d: [8, 9], az: [40, 70], el: -10 }), d: 4 },
  ],
  lines: [
    { at: 0.1, to: 3.2, cap: '海獣の、\n「すごい」3種', size: 96 },
    { at: 3.6, to: 8.6, cap: 'シロナガスクジラ', size: 88 }, { at: 5.4, to: 8.6, cap: '地球で、いちばん大きい動物', size: 58, y: 560 },
    { at: 9, to: 14.4, cap: 'マッコウクジラ', size: 88 }, { at: 10.7, to: 14.4, cap: '深さ1000mより深く潜って、\nイカを食べる', size: 58, y: 560 },
    { at: 14.8, to: 19.8, cap: 'イッカク', size: 88 }, { at: 16.3, to: 19.8, cap: '長い「角」は、のびた歯', size: 58, y: 560 },
    ...ask(20.3, 23.8),
  ],
});

/** カメラ（世界の向き az 度）から見て、さえぎる物が無く、水面と底から離れている個体 */
const open = (az, r = 5) => (m, f) => -4 * [-12, 0, 12].filter((q) => !inView(f, az + q, 0, r)).length - 0.2 * Math.abs(f.position.y - f.parent.userData.ctx.box.surf * 0.5);
const deep = (id, set, o) => ({ set, make: () => follow({ id, rel: false, pick: open(o.az[0]), fov: 45, under: true, ...o }) });
/** 【リクエスト】③ ミズヒキイカとコウモリダコ。はじめの3秒に重ねるコメントのカードは、書き出しのときに ffmpeg で足す（docs/sns/request-03.md） */
SERIES.push({
  id: 'r3-vampire', field: true, pre: 6, dur: 22, end: 99, cover: 7,
  sets: () => ({ a: makeField({ id: 'trench', creatures: { mizuhikiika: 8 } }), b: makeField({ id: 'trench', creatures: { vampire: 24 } }) }),
  grade: { con: 1.1, sat: 1.15 },
  shots: [
    { ...deep('mizuhikiika', 'a', { d: [6, 5], az: [20, 30], el: -6, up: 0.5 }), d: 4.8, exp: 1.6 },
    { ...deep('mizuhikiika', 'a', { d: [1.9, 1.6], az: [60, 85], el: 4, up: 0.62, fill: 0 }), d: 2.2, exp: 1.8 },
    { ...deep('mizuhikiika', 'a', { d: [3, 2.6], az: [60, 95], el: 2, up: 0.45 }), d: 3.6, exp: 1.8 },
    { ...deep('vampire', 'b', { d: [0.9, 0.7], az: [30, 60], el: 6 }), d: 7.4, exp: 1.8 },
    { ...deep('vampire', 'b', { d: [0.95, 1.1], az: [70, 95], el: 8 }), d: 4, exp: 1.7 },
  ],
  lines: [
    { at: 0.4, to: 2.7, cap: 'リクエストが、\n届きました', size: 88 },
    { at: 3.1, to: 4.7, cap: '2種とも、\n追加しました', size: 88 },
    { at: 4.9, to: 10.4, cap: 'ミズヒキイカ', size: 88 }, { at: 7, to: 10.4, cap: '糸のような腕の先は、\n体長の20倍になることも', size: 58, y: 560 },
    { at: 10.8, to: 17.8, cap: 'コウモリダコ', size: 88 }, { at: 12.2, to: 14.7, cap: 'タコでもイカでもない、\n独自の仲間', size: 58, y: 560 }, { at: 14.9, to: 17.8, cap: '沈んでくる\nマリンスノーを食べる', size: 58, y: 560 },
    { at: 18.2, to: 21.8, cap: '次のリクエストも、\nコメントで', size: 78 }, { at: 18.6, to: 21.8, cap: '水族館をつくるゲーム「アクスタ」', size: 46, y: 590 },
  ],
});
