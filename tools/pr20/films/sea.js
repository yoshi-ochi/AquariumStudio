/** 環境保護区のフィールドで撮る回（開発用） */
import { makeField } from '../sets.js';
import { above, act, after, atSchool, best, crowdCam, cue, farOut, follow, followSchool, gathered, motions, plunge, running } from '../kit.js';

/** 胸の上で貝を割って食べているところから始める（lifeRaft.js の eat） */
const EATING = { st: 'eat', t: 40, p: 0, snack: 1, roll: 0, spin: null };
/** 水面に浮いているラッコ（岸から遠い順に選ぶ） */
const afloat = (m, f) => (m.st === 'float' || m.st === 'eat' ? 100 : 0) + farOut(m, f);
/** 沖向きのカメラに、体の横を見せている個体（胸の貝と石がよく見える） */
const side = (m, f) => (m.st === 'float' || m.st === 'eat' ? 100 : 0) - 60 * Math.abs(Math.cos(m.ryaw) - Math.sin(m.ryaw)) * 0.707 + farOut(m, f);
const feed = (s) => act(s, 'rakko', (s.k = best(s.tank, 'rakko', side)), EATING);
/** 岸から遠い個体に合図を出す */
const cueFar = (id, type) => (s) => cue(s, id, (s.k = best(s.tank, id, farOut)), type);
const K = (s) => s.k;
/** i 番目だけに跳ばせる（ほかの個体は、しばらく跳ばない） */
const solo = (id, i) => (s) => {
  for (const m of motions(s, id)) if (m.will) m.will.gap = 25;
  cue(s, id, i, 'leap');
};
/** 水面から 4m ほどの所を泳いでいる個体 */
const diving = (m, f) => -Math.abs(f.parent.userData.ctx.box.surf - f.position.y - 4) + Math.min(3, m.v ?? 0);
const BIRDS = ['adelie', 'emperorpenguin'];
/** まわりをいちばん多くの仲間が泳いでいる個体 */
const flocking = (m, f) => (m.st === 'swim' ? f.parent.children.filter((o) => o.userData.motion?.st === 'swim' && o.position.distanceTo(f.position) < 7).length : -9);
/** 集めるために寒がらせた群れを、元の気分に戻して海へ帰す */
const letGo = (s) => {
  for (const m of BIRDS.flatMap((id) => motions(s, id))) Object.assign(m.need, { cold: 0, tired: 0 });
  plunge(s, BIRDS, { r: 3 });
};
const flying = (m, f) => (m.st === 'swim' ? 0 : -9) - Math.abs(f.parent.userData.ctx.box.surf - f.position.y - 2.5);

export const SEA = [
  {
    id: '01-iwashi', field: true, pre: 20,
    sets: () => ({ sea: makeField({ id: 'offshore', creatures: { maiwashi: 9600, kuromaguro: 10, bashou: 5 } }) }),
    grade: { con: 1.14, sat: 1.35 },
    shots: [
      { d: 6, make: () => followSchool({ d: [9, 6.5], az: [0, 40], el: -8, fov: 62 }) },
      { d: 7, make: () => follow({ id: 'bashou', d: [6, 4.6], az: [140, 60], el: 8, fov: 50 }) },
      { d: 7, make: () => followSchool({ d: 5, az: [90, 150], el: 12, fov: 66 }) },
      { d: 7, make: () => follow({ id: 'kuromaguro', d: [5, 3.6], az: [70, 20], el: -8, fov: 52 }) },
      { d: 7, make: () => followSchool({ d: [7, 5], az: [180, 230], el: -42, fov: 70 }) },
      { d: 11, make: () => followSchool({ d: [6.5, 12], az: [250, 310], el: -10, fov: 62 }) },
    ],
    lines: [],
  },
  {
    id: '02-penguin', field: true, pre: 5,
    sets: () => ({ sea: makeField({ id: 'icefloe', creatures: { adelie: 80, emperorpenguin: 40 } }) }),
    grade: { con: 1.1, sat: 1.2 },
    shots: [
      { d: 7, on: (s) => (s.go = 0), until: gathered(BIRDS, 11, 3), each: (s, u, lt) => lt > 0.2 && !s.go && ((s.go = 1), plunge(s, BIRDS, { r: 3 })), make: () => crowdCam(BIRDS, { d: [9.5, 8], az: [232, 245], el: 12, up: 0.3, fov: 50, r: 3 }) },
      { d: 6, make: () => follow({ id: 'adelie', pick: flying, d: [2.8, 2.3], az: [70, 100], el: -4, fov: 52, sea: true }) },
      { d: 8, make: () => follow({ id: 'adelie', pick: diving, d: [3.2, 4.6], az: [30, 70], el: [-34, -26], fov: 72, sea: true }) },
      { d: 7, until: gathered(BIRDS, 9, 3), make: () => crowdCam(BIRDS, { d: [7.5, 6.2], az: [215, 235], el: 7, up: 0.45, fov: 46, r: 3 }) },
      { d: 6, on: letGo, until: after(180), make: () => follow({ id: 'emperorpenguin', pick: flying, d: [3.4, 2.8], az: [40, 70], el: -6, fov: 54, sea: true }) },
      { d: 11, make: () => follow({ id: 'adelie', pick: flocking, d: [2, 5], az: [60, 100], el: [-6, -16], fov: 58, sea: true }) },
    ],
    lines: [],
  },
  {
    id: '06-rakko', field: true, pre: 30,
    sets: () => ({ sea: makeField({ id: 'kelp', creatures: { rakko: 12, garibaldi: 20, maaji: 600 } }) }),
    shots: [
      { d: 8, on: feed, make: () => follow({ id: 'rakko', i: K, d: [2.6, 1.9], az: [60, 85], el: 28, fov: 42, sea: true, fill: 1.1 }) },
      { d: 9, on: feed, make: () => follow({ id: 'rakko', i: K, d: 1.5, az: [20, 45], el: [38, 30], fov: 40, up: 0.1, sea: true, fill: 1.25 }) },
      { d: 9, on: (s) => act(s, 'rakko', 5, { st: 'float', t: 0.5, need: { hungry: 1, tired: 0, fur: 0 } }), make: () => follow({ id: 'rakko', i: 5, d: 2.8, az: [80, 60], el: -6, fov: 52, sea: true }) },
      { d: 9, on: (s) => act(s, 'rakko', (s.k = best(s.tank, 'rakko', afloat)), { st: 'float', t: 20, snack: 0, spin: { t: -0.6, n: 2, dur: 3.6 } }), make: () => follow({ id: 'rakko', i: K, d: 2, az: [100, 120], el: 28, fov: 42, sea: true }) },
      { d: 10, on: feed, make: () => follow({ id: 'rakko', i: K, d: [1.9, 5], az: [70, 50], el: 24, fov: 44, sea: true, fill: 1 }) },
    ],
    lines: [],
  },
  {
    id: '11-manta', field: true, pre: 20,
    sets: () => ({ sea: makeField({ id: 'reef', creatures: { nanyoumanta: 6, kiirohagi: 30, hanagoi: 40, gingame: 500 } }) }),
    shots: [
      { d: 6, make: () => follow({ id: 'nanyoumanta', pick: farOut, d: [6.5, 4.8], az: [20, 45], el: -18, fov: 58, sea: true, under: true }) },
      { d: 10, on: cueFar('nanyoumanta', 'loop'), make: () => follow({ id: 'nanyoumanta', i: K, d: 5.6, az: 90, el: -4, fov: 60, sea: true, under: true }) },
      { d: 7, make: () => follow({ id: 'nanyoumanta', pick: farOut, d: [5.2, 4.2], az: [165, 140], el: 14, fov: 55, sea: true, under: true }) },
      { d: 10, on: cueFar('nanyoumanta', 'loop'), make: () => follow({ id: 'nanyoumanta', i: K, d: 5, az: 60, el: 0, fov: 60, sea: true, under: true }) },
      { d: 12, make: () => follow({ id: 'nanyoumanta', pick: farOut, d: [5, 8.5], az: [10, 40], el: -30, fov: 60, sea: true, under: true }) },
    ],
    lines: [],
  },
  {
    id: '12-zatou', field: true, pre: 20,
    sets: () => ({ sea: makeField({ id: 'whale', creatures: { zatoukujira: 3, bandou: 8 } }) }),
    grade: { con: 1.15, sat: 1.3 },
    shots: [
      { d: 7, rate: 0.5, on: solo('zatoukujira', 0), until: running('zatoukujira', 0, 52), make: () => above({ id: 'zatoukujira', d: 27, az: 75, h: 2.2, fov: 60, up: 3 }) },
      { d: 10, make: () => follow({ id: 'zatoukujira', i: 2, d: [19, 14], az: [40, 70], el: -16, fov: 60 }) },
      { d: 7, rate: 0.5, on: solo('zatoukujira', 1), until: running('zatoukujira', 1), make: () => above({ id: 'zatoukujira', i: 1, d: [24, 28], az: 50, h: 1.6, fov: 60, up: 3 }) },
      { d: 11, make: () => follow({ id: 'bandou', d: 6.5, az: [40, 70], el: -8, fov: 55 }) },
      { d: 10, make: () => follow({ id: 'zatoukujira', i: 2, d: [14, 22], az: [0, 20], el: -35, fov: 62 }) },
    ],
    lines: [],
  },
  {
    id: '17-umigame', field: true, pre: 20,
    sets: () => ({ sea: makeField({ id: 'reef', creatures: { aoumigame: 8, akaumigame: 4, kiirohagi: 30, rurisuzume: 40, takasago: 700 } }) }),
    shots: [
      { d: 9, make: () => follow({ id: 'aoumigame', pick: farOut, d: [3.2, 2.3], az: [30, 60], el: 8, fov: 50, sea: true }) },
      { d: 9, on: cueFar('aoumigame', 'breathe'), make: () => follow({ id: 'aoumigame', i: K, d: 3, az: [110, 80], el: -12, fov: 55, sea: true }) },
      { d: 9, make: () => follow({ id: 'aoumigame', i: 2, d: 2.6, az: [170, 130], el: 25, fov: 52, sea: true }) },
      { d: 9, make: () => follow({ id: 'akaumigame', pick: farOut, d: 2.4, az: [20, 60], el: 6, fov: 50, sea: true }) },
      { d: 9, make: () => follow({ id: 'aoumigame', i: 3, d: [2.5, 5], az: [20, 50], el: -30, fov: 60, sea: true }) },
    ],
    lines: [],
  },
  {
    id: '18-shachi', field: true, pre: 20,
    sets: () => ({ sea: makeField({ id: 'whale', creatures: { shachi: 6, nishin: 5000 } }) }),
    grade: { con: 1.15, sat: 1.25 },
    shots: [
      { d: 9, make: () => follow({ id: 'shachi', d: [10, 7], az: [30, 55], el: -8, fov: 55 }) },
      { d: 3.8, make: () => followSchool({ d: 9, az: [0, 30], el: -10, fov: 62 }) },
      { d: 6.2, make: () => atSchool({ id: 'shachi', d: [13, 10], fov: 62 }) },
      { d: 5, rate: 0.5, on: solo('shachi', 0), until: running('shachi', 0, 21), make: () => above({ id: 'shachi', d: 15, az: 70, h: 1.4, fov: 56, up: 1.5 }) },
      { d: 12, make: () => follow({ id: 'shachi', i: 2, d: [6, 4.5], az: [25, 50], el: 2, fov: 52, fill: 1.35 }) },
      { d: 9, make: () => follow({ id: 'shachi', i: 4, d: [7, 13], az: [10, 40], el: -25, fov: 58 }) },
    ],
    lines: [],
  },
  {
    id: '20-daiou', field: true, pre: 20,
    sets: () => ({ sea: makeField({ id: 'trench', creatures: { daiou: 2, makkoukujira: 2, ryugu: 3 } }) }),
    grade: { bri: 0.85, con: 1.2, sat: 1.15, vig: 0.65 },
    shots: [
      { d: 9, make: () => follow({ id: 'daiou', d: [13, 9], az: [50, 80], el: 8, fov: 58 }) },
      { d: 9, make: () => follow({ id: 'makkoukujira', d: [20, 15], az: [30, 50], el: -10, fov: 60 }) },
      { d: 9, make: () => follow({ id: 'ryugu', d: 4.2, az: [60, 90], el: 0, up: 0.4, fov: 55, rel: false }) },
      { d: 9, make: () => follow({ id: 'daiou', i: 1, d: [8, 6.5], az: [130, 160], el: 10, fov: 55 }) },
      { d: 9, make: () => follow({ id: 'makkoukujira', i: 1, d: [14, 24], az: [10, 30], el: -22, fov: 60 }) },
    ],
    lines: [],
  },
];
