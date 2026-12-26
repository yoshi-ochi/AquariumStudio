import * as THREE from 'three';
import DATA from './models.json';
import { solid, flat, box } from './models.js';
import { instanced, put } from './view.js';

const LENGTH = 2.7; // 大きさ 1 のときの全長（m）
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** 本編のホッキョクグマ（tools/minigame-bake/rescue.mjs で焼き出した形。陰影は色に焼き込み済み）。正面を +z に向ける */
function bearGeo() {
  const d = DATA.hokkyokuguma;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(d.p).buffer), (v) => v / 16384), 3));
  g.setAttribute('color', new THREE.BufferAttribute(bytes(d.c), 3, true));
  g.setAttribute('aLeg', new THREE.BufferAttribute(bytes(d.f), 1, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i).buffer), 1));
  return g.rotateY(-Math.PI / 2).scale(LENGTH, LENGTH, LENGTH);
}

/** 首に巻いたマフラー。白で作り、段階ごとの色をかける */
const scarfGeo = () => solid([
  [new THREE.TorusGeometry(0.108, 0.027, 6, 14).scale(1, 1.14, 1.3), '#ffffff', 0, 0.49, 0.275, -0.44],
  [box(0.05, 0.15, 0.024), '#e6e6e6', 0.085, 0.36, 0.33, -0.25, 0, 0.2], [box(0.06, 0.025, 0.03), '#ffffff', 0.1, 0.29, 0.35, -0.25, 0, 0.2],
]).scale(LENGTH, LENGTH, LENGTH);

/** 脚の動き：対角の脚をそろえて踏み出し、戻す間は持ち上げる（本編の歩き方を、走る速さに簡単にしたもの） */
const RUN = `
  float gp = aGait + (position.z * position.x > 0.0 ? 3.1416 : 0.0);
  float up = max(0.0, cos(gp));
  transformed.z += (sin(gp) * 0.34 + up * 0.5 * (1.0 - aLeg)) * aLeg;
  transformed.y += up * 0.24 * aLeg * aLeg;`;

function bearMat() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute float aLeg;\nattribute float aGait;\n${sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${RUN}`)}`;
  };
  m.customProgramCacheKey = () => 'camp-bear';
  return m;
}

const PLAIN = new THREE.Color('#ffffff');
const HOT = new THREE.Color(2.2, 2.2, 2.2);
export const SORE = new THREE.Color(1.25, 0.82, 0.78); // 続けて斬られる巨大グマは、白く飛ばさず赤みだけ差す
/** ホッキョクグマの群れ。体とマフラーを同じ場所に置く */
export class Bears {
  constructor(scene, max, hot = HOT) {
    this.max = max;
    this.hot = hot;
    this.body = instanced(scene, bearGeo(), bearMat(), max, true);
    this.scarf = instanced(scene, scarfGeo(), flat, max, true);
    this.gait = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.body.geometry.setAttribute('aGait', this.gait);
    this.n = 0;
  }

  /** @param {number} gait 脚の進み（ラジアン） @param {THREE.Color} scarf @param {boolean} hot 斬られて光る */
  add(gait, scarf, hot, ...place) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.gait.setX(i, gait);
    this.body.setColorAt(i, hot ? this.hot : PLAIN);
    this.scarf.setColorAt(i, scarf);
    put(this.body, i, ...place);
    put(this.scarf, i, ...place);
  }

  /** 1コマぶんを置き終えたら呼ぶ */
  flush() {
    for (const m of [this.body, this.scarf]) { m.count = this.n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    this.gait.needsUpdate = true;
    this.n = 0;
  }
}
