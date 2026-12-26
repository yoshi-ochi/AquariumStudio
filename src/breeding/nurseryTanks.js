import * as THREE from 'three';
import { disposeObject } from '../tanks/tankBuilder.js';
import { mulberry32 } from '../tanks/random.js';
import { getCreature } from '../expedition/creatureData.js';
import { nurseryPose } from './nurseryPose.js';
import { juveniles } from './juvenileShots.js';

/**
 * バックヤードの繁殖水槽の中の子ども：保育の段階の間、育てている数だけ幼体モデル（juvenile/）を出す。
 * 水槽は仕切りで左右に分かれているので、交互に入れる。大きさは水槽に収まる範囲（SHOW）に合わせる（実物が1cm でも見えるように）。
 * 居方（nurseryPose.js）：swim 泳ぐ／drift 漂う／floor 底にいる／top 水面に浮く／dry 水を抜いて敷材の上にいる
 */
const NAME = 'nursery';
const SHOW = [0.21, 0.36]; // 見せる大きさ（いちばん長い辺、m）
const HALF = { x: 0.38, w: 0.3, d: 0.36 }; // 仕切りの片側の中心と、動ける幅・奥行の半分
const FLOOR = 0.6;
const TOP = 1.2;
const BED = 0.05; // 敷材の厚さ
const WATER = { full: 0.65, seen: 0.3 }; // 水の濃さ（子がいる間は中が見えるように薄くする）
const TURN = Math.PI * 2;

const box = new THREE.Box3();
const size = new THREE.Vector3();
const bedMat = new THREE.MeshStandardMaterial({ color: 0xd9c39a, roughness: 1 });
bedMat.userData.shared = true;

const waterOf = (tank) => tank.getObjectByName('breedWater');

export class NurseryTanks {
  /** getJobs：進行中の繁殖 { 水槽uid: job }（breeding.js） */
  constructor({ manager, getJobs }) {
    Object.assign(this, { manager, getJobs });
    this.shown = new Map(); // uid → { key, tank, group, list }
  }

  _clear(uid) {
    const s = this.shown.get(uid);
    this.shown.delete(uid);
    s.tank.remove(s.group);
    disposeObject(s.group);
    this._water(s.tank, WATER.full, true);
  }

  _water(tank, opacity, visible) {
    const w = waterOf(tank);
    if (!w) return;
    w.visible = visible;
    w.material.opacity = opacity;
  }

  _build(J, uid, key, tank, job) {
    const pose = nurseryPose(job.id, J.juvenileData(job.id));
    const group = new THREE.Group();
    group.name = NAME;
    const rand = mulberry32(job.seed);
    const base = FLOOR + (pose === 'dry' ? BED : 0);
    const list = [];
    for (let k = 0; k < job.alive; k++) {
      const o = J.buildJuvenile(job.id);
      box.setFromObject(o).getSize(size);
      const long = Math.max(size.x, size.y, size.z) || 1;
      const s = Math.min(SHOW[1], Math.max(SHOW[0], long)) / long;
      o.scale.setScalar(s);
      const half = Math.hypot(size.x, size.z) * s * 0.5; // 向きを変えてもガラスに当たらない幅
      list.push({
        o, pose, k, low: base - box.min.y * s, high: TOP - box.max.y * s, len: size.x * s,
        cx: k % 2 ? HALF.x : -HALF.x, rx: Math.max(0.02, HALF.w - half), rz: Math.max(0.02, HALF.d - half),
        level: (Math.floor(k / 2) + 0.5) / Math.ceil(job.alive / 2), phase: rand() * TURN, dir: rand() < 0.5 ? -1 : 1,
      });
      group.add(o);
    }
    if (pose === 'dry') {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, BED, 0.8), bedMat);
      bed.position.y = 0.55 + BED / 2 + 0.02;
      group.add(bed);
    }
    this._water(tank, WATER.seen, pose !== 'dry');
    tank.add(group);
    this.shown.set(uid, { key, tank, group, list });
  }

  /** 毎コマ：出し入れと動き。見えていない水槽は作らず、動かさない */
  update(time) {
    const jobs = this.getJobs();
    for (const [uid, s] of this.shown) if (jobs[uid]?.stage !== 2 || this.manager.objects.get(+uid) !== s.tank || !waterOf(s.tank)) this._clear(uid);
    let built = false;
    for (const uid in jobs) {
      const job = jobs[uid];
      const tank = this.manager.objects.get(+uid);
      if (job.stage !== 2 || !tank?.visible || tank.userData.offscreen || tank.userData.lodTiny || !getCreature(job.id)) {
        const s = this.shown.get(uid);
        if (s) s.group.visible = false;
        continue;
      }
      const key = `${job.id}:${job.seed}:${job.alive}`;
      if (this.shown.has(uid) && this.shown.get(uid).key !== key) this._clear(uid);
      if (!this.shown.has(uid)) {
        const J = juveniles();
        if (!J?.hasJuvenile(job.id) || built) continue; // 形を作るのは重いので、1コマに1基ずつ
        this._build(J, uid, key, tank, job);
        built = true;
      }
      const s = this.shown.get(uid);
      s.group.visible = true;
      for (const f of s.list) this._move(f, time);
    }
  }

  _move(f, time) {
    const { o, pose, phase, dir } = f;
    o.userData.uni.uTime.value = time + phase;
    const slow = pose === 'floor' || pose === 'dry';
    if (slow) {
      // 底・敷材の上：場所を分けて置き、ゆっくり向きを変える
      const a = phase + f.k * 2.4;
      o.position.set(f.cx + Math.cos(a) * f.rx * 0.8, f.low, Math.sin(a) * f.rz * 0.8);
      o.rotation.y = phase + Math.sin(time * 0.25 + phase) * 0.5;
      return;
    }
    const y = pose === 'top' ? f.high : f.low + (f.high - f.low) * f.level;
    if (pose === 'drift') {
      o.position.set(f.cx + Math.sin(time * 0.17 + phase) * f.rx * 0.7, y + Math.sin(time * 0.6 + phase) * 0.03, Math.cos(time * 0.13 + phase) * f.rz * 0.7);
      return;
    }
    // 楕円を回る。速さは1秒に体長の 0.45 倍
    const w = (0.45 * f.len) / Math.max(0.08, (f.rx + f.rz) / 2);
    const a = phase + dir * time * w;
    o.position.set(f.cx + Math.cos(a) * f.rx, y + Math.sin(time * 0.7 + phase) * 0.012, Math.sin(a) * f.rz);
    o.rotation.y = Math.atan2(-dir * Math.cos(a) * f.rz, -dir * Math.sin(a) * f.rx); // 頭（+X）を進む向きへ
  }
}
