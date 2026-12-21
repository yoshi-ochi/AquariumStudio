/**
 * 3種を順に紹介する20秒のリール（Day 15 以降）の共通の組み立て。字幕の時刻・光の集まり方・カメラの寄り方は Day 14（reel15.js）と同じ。
 * 回ごとのファイル（reel16.js など）は、水槽・字幕の文・3種の置き方と動きだけを書く。
 */
import * as THREE from 'three';
import { createStage, orbitCam, smooth } from './reelStage.js';
import { createActor } from './reelActor.js';

export const DURATION = 20;
const TH = 1.9;
const S = Math.sin(TH);
const C = Math.cos(TH);

const BORN = [0.5, 6.0, 10.6];
const BIRTH = [2.0, 1.8, 1.8];
const TIMES = [[0.3, 2.4], [2.6, 4.2], [4.4, 6.8], [7.4, 8.9], [9.1, 11.4], [12.0, 13.4], [13.6, 16.0], [16.4, 19.6]];

/**
 * @param {object} o
 * @param {string|null} o.layout レイアウト名（null は砂だけ）
 * @param {string[]} o.lines 7行：題／1種目の名前／ひとこと／2種目の名前／ひとこと／3種目の名前／ひとこと
 * @param {object[]} o.subjects 3種。{ id, sc, at: [u, v, y], vel?: [u/秒, v/秒, y/秒], bob?, turn?, pitch?, pose?, zoom?, n?, spread? }
 * @param {{ target: [number, number, number], dist: number }} [o.cover] 表紙の構図
 * @param {number} [o.dim] 全体の明るさの倍率（深海は下げる）
 */
export function createTrio({ layout = null, lines, subjects, cover = null, coverMode = false, dim = 1, black = false }) {
  const captions = [...lines, 'ほしい生き物、コメントで募集中'].map((s, i) => [...TIMES[i], s]);
  const stage = createStage({ tank: 'round', layout, black, duration: DURATION, captions, tagline: [16.8, 19.6] });
  const { F } = stage;
  const at = (u, v, y) => new THREE.Vector3(u * C + v * S, F + y, -u * S + v * C);

  const actors = subjects.map((d, i) => {
    const [u, v, y] = d.at;
    const [du, dv, dy] = d.vel ?? [0, 0, 0];
    const bob = d.bob ?? 0.015;
    const t0 = BORN[i] + BIRTH[i] + 0.4;
    const path = (t) => {
      const s = Math.max(0, t - t0);
      return at(u + du * s, v + dv * s + 0.008 * Math.sin(0.4 * t + i), y + dy * s + bob * Math.sin(0.7 * t + 2 * i));
    };
    const turn = d.turn ?? (() => 0);
    const a = createActor(stage, {
      id: d.id, sc: d.sc, born: BORN[i], birth: BIRTH[i], at: at(u, v, y), path, face: TH, turn, pitch: d.pitch ?? null,
      sway: 0.008, n: d.n ?? [320, 240, 220][i], spread: d.spread ?? [0.9, 0.7, 0.6][i], seed: [7, 23, 41][i], join: 2.0,
    });
    a.pose = d.pose ?? null;
    a.zoom = d.zoom ?? 3.2;
    return a;
  });

  const WIDE = new THREE.Vector3(0, 0.8, 0);
  const [a, b, c] = actors;
  const view = (t) => {
    if (coverMode) return orbitCam(at(...(cover?.target ?? [0, 0, 0.55])), TH - 0.16 + 0.018 * t, 0.3, cover?.dist ?? 4.2);
    const shots = [
      [1 - smooth(2.8, 4.4, t), a.at, a.zoom - 1],
      [smooth(4.0, 5.2, t) * (1 - smooth(5.8, 6.8, t)), a.pos(t), a.zoom],
      [smooth(5.8, 6.8, t) * (1 - smooth(10.2, 11.2, t)), b.pos(t), b.zoom],
      [smooth(10.2, 11.2, t) * (1 - smooth(15.6, 17.4, t)), c.pos(t), c.zoom],
    ];
    const target = WIDE.clone();
    let dist = 6.55;
    for (const [w, p, z] of shots) {
      target.add(p.clone().sub(WIDE).multiplyScalar(0.78 * w));
      dist -= z * w;
    }
    return orbitCam(target, TH - 0.16 + 0.018 * t, 0.3, dist);
  };
  const dip = (x, y, t) => smooth(x, x + 0.5, t) * (1 - smooth(y - 0.3, y + 0.7, t));
  const light = (t) => dim * (0.28 + 0.72 * smooth(a.done - 0.5, a.done + 0.9, t)) * (1 - 0.35 * dip(b.born, b.done, t)) * (1 - 0.4 * dip(c.born, c.done, t));
  const update = (t) => {
    for (const x of actors) {
      x.update(t);
      if (x.pose) x.o.userData.uni.uPose.value.set(...x.pose(t));
    }
  };
  return stage.run({ view, light, update });
}
