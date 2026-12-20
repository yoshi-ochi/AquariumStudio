import * as THREE from 'three';
import { PLANNED } from '../../src/expedition/speciesRoster.js';
import { CREATURES } from '../../src/expedition/creatureData.js';
import { softParts } from '../../src/expedition/creatureBuilder.js';
import { poseOf } from '../../src/expedition/creatureSoftLumpRest.js';
import { packPos, packIdx, packCol, readPos, readIdx, readCol } from '../../src/expedition/creatureEdited.js';
import { weld } from './mesh.js';

/**
 * 編集中のモデル。parts：{ g 組, role, fin, clear, P 位置（泳ぐ姿）, R 休む姿の追加のずれ, I 面, C 面の色, B 付け根の頂点番号 }
 * Q は、いま画面に出ている姿（泳ぐ／休む）の位置。操作は Q を動かし、commit で P か R へ戻す
 */
const NAMES = { body: '体', eye: '目', mouth: '口', streak: '目のまわりの筋', noseA: '鼻の管（前）', noseB: '鼻の管（後ろ）', whisker: 'あごのひげ', dot: '白い粒', gill: 'えら穴', sucker: '吸盤', spine: '第1背びれ', dorsal: '背びれ', anal: '尻びれ', caudal: '尾びれ', pectoral: '胸びれ', pelvic: '腹びれ' };
export const FIN_NAMES = { 1: '背びれ', 2: '尻びれ', 3: '尾びれ', 4: '胸びれ', 5: '腹びれ', 0: '動かさない' };

/** 組の名前の末尾（1 右・-1 左）から、表示名と左右の相手を決める */
function groupOf(id) {
  const m = id.match(/^([a-zA-Z]+?)(\d+)?_?(-?1)?$/);
  const tail = id.match(/(-?1)$/)?.[1];
  const stem = tail ? id.slice(0, -tail.length) : id;
  const key = Object.keys(NAMES).find((k) => stem.startsWith(k)) ?? m?.[1];
  const name = NAMES[key] ?? id;
  return tail ? { name: `${name}（${tail === '1' ? '右' : '左'}）`, pair: `${stem}${tail === '1' ? '-1' : '1'}` } : { name, pair: null };
}

export class Model {
  constructor(id) {
    this.def = [...CREATURES, ...PLANNED].find((c) => c.id === id);
    this.mode = 'swim';
    this.sym = true;
    this.past = [];
    this.future = [];
  }

  /** 組み立てのコードの形から始める */
  fromCode() {
    const c = new THREE.Color();
    this.groups = {};
    this.parts = softParts({ ...this.def, raw: true }).parts.map((g) => {
      const { meta, clear, opacity } = g.userData;
      const [pos, col, T] = [g.attributes.position.array, g.attributes.color.array, g.attributes.aFinT?.array];
      const { P, I, C } = weld(pos, (t) => {
        const h = c.setRGB(col[t * 9], col[t * 9 + 1], col[t * 9 + 2]).getHex();
        return [h >> 16, (h >> 8) & 255, h & 255];
      });
      let B = null;
      if (meta.role === 'fin') {
        const root = new Set();
        for (let i = 0; i < T.length; i++) if (T[i] < 0.04) root.add([0, 1, 2].map((a) => Math.round(pos[i * 3 + a] * 1e5)).join());
        B = Array.from({ length: P.length / 3 }, (_, i) => i).filter((i) => root.has([0, 1, 2].map((a) => Math.round(P[i * 3 + a] * 1e5)).join()));
      }
      this.groups[meta.g] ??= groupOf(meta.g);
      return { g: meta.g, role: meta.role, fin: meta.fin ?? 0, clear: clear ? opacity ?? 0.38 : 0, P, R: new Float32Array(P.length), I, C, B };
    });
    for (const g of Object.values(this.groups)) if (g.pair && !this.groups[g.pair]) g.pair = null;
    // 体・目・口・ひれ…の順に並べ、同じ名前には番号を付ける
    const order = ['body', 'eye', 'mouth', 'spine', 'dorsal', 'anal', 'caudal', 'pectoral', 'pelvic', 'sucker'];
    const rank = (id) => { const i = order.findIndex((k) => id.startsWith(k)); return i < 0 ? 99 : i; };
    this.groups = Object.fromEntries(Object.entries(this.groups).sort(([a], [b]) => rank(a) - rank(b)));
    const all = Object.values(this.groups);
    const count = {};
    for (const g of all) count[g.name] = (count[g.name] ?? 0) + 1;
    const seen = {};
    for (const g of all) if (count[g.name] > 1) {
      seen[g.name] = (seen[g.name] ?? 0) + 1;
      g.name = `${g.name} ${seen[g.name]}`;
    }
    this.refresh();
    return this;
  }

  load(d) {
    this.groups = structuredClone(d.groups);
    this.parts = d.parts.map((x) => {
      const P = readPos(x.p);
      return { g: x.g, role: x.role, fin: x.fin ?? 0, clear: x.clear ?? 0, P, R: x.r ? readPos(x.r) : new Float32Array(P.length), I: readIdx(x.i), C: readCol(x.c), B: x.b ?? null };
    });
    this.refresh();
    return this;
  }

  data() {
    const parts = this.parts.map((p) => ({
      g: p.g, role: p.role, ...(p.fin ? { fin: p.fin } : {}), ...(p.clear ? { clear: p.clear } : {}),
      ...(p.B ? { b: p.B, base: this.basePoints(p) } : {}), ...(p.role === 'eye' ? { center: this.center(p.g) } : {}),
      p: packPos(p.P), i: packIdx(p.I), c: packCol(p.C), ...(p.R.some((v) => Math.abs(v) > 3e-5) ? { r: packPos(p.R) } : {}),
    }));
    return { v: 1, id: this.def.id, groups: this.groups, parts };
  }

  of(g) { return this.parts.filter((p) => p.g === g); }
  get body() { return this.parts.find((p) => p.role === 'body'); }
  get tris() { return this.parts.reduce((s, p) => s + p.I.length / 3, 0); }

  /** 組の中心（key は P か Q） */
  center(g, key = 'P') {
    const box = new THREE.Box3();
    const v = new THREE.Vector3();
    for (const p of this.of(g)) for (let i = 0; i < p[key].length; i += 3) box.expandByPoint(v.fromArray(p[key], i));
    return box.getCenter(v).toArray();
  }

  /** ひれの付け根の点（近い点はまとめる） */
  basePoints(p) {
    const out = [];
    for (const i of p.B ?? []) {
      const q = Array.from(p.P.subarray(i * 3, i * 3 + 3), (v) => Math.round(v * 1e4) / 1e4);
      if (!out.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) < 0.009)) out.push(q);
    }
    return out;
  }

  /** P → いまの姿の位置（休む姿の追加のずれを除く） */
  posed(p) {
    if (this.mode === 'swim') return Float32Array.from(p.P);
    const f = poseOf({ role: p.role, fin: p.fin, base: this.basePoints(p), center: p.role === 'eye' ? this.center(p.g) : null }, 1);
    const out = new Float32Array(p.P.length);
    const v = new THREE.Vector3();
    for (let i = 0; i < out.length; i += 3) {
      f(v.fromArray(p.P, i));
      v.toArray(out, i);
    }
    return out;
  }

  refresh() {
    for (const p of this.parts) {
      p.Q = this.posed(p);
      if (this.mode === 'rest') for (let i = 0; i < p.Q.length; i++) p.Q[i] += p.R[i];
    }
  }

  setMode(m) {
    this.mode = m;
    this.refresh();
  }

  /** 画面で動かした Q を、泳ぐ姿は P、休む姿は R に戻す */
  commit(parts) {
    for (const p of parts) {
      if (this.mode === 'swim') p.P = Float32Array.from(p.Q);
      else {
        const base = this.posed(p);
        p.R = p.Q.map((v, i) => v - base[i]);
      }
    }
  }

  /** 左右対称：組 g の形を、反対側の組へ写す（泳ぐ姿のときだけ） */
  mirror(g) {
    const pair = this.groups[g]?.pair;
    if (!this.sym || this.mode !== 'swim' || !pair) return [];
    const flip = (a) => a.map((v, i) => (i % 3 === 2 ? -v : v));
    const old = this.of(pair);
    const made = this.of(g).map((p) => {
      const I = [];
      for (let t = 0; t < p.I.length; t += 3) I.push(p.I[t], p.I[t + 2], p.I[t + 1]);
      return { ...p, g: pair, P: flip(p.P), Q: flip(p.Q), R: flip(p.R), I, C: [...p.C], B: p.B && [...p.B] };
    });
    // 休む姿の直しは左右で違うので、頂点の数が同じなら相手のものを残す
    made.forEach((p, k) => { if (old[k]?.R.length === p.R.length) p.R = old[k].R; });
    this.parts = [...this.parts.filter((p) => p.g !== pair), ...made];
    return made;
  }

  // ---- 元に戻す ----
  shot() {
    return { groups: structuredClone(this.groups), parts: this.parts.map((p) => ({ ...p, P: p.P.slice(), R: p.R.slice(), Q: null, I: [...p.I], C: [...p.C], B: p.B && [...p.B] })) };
  }

  /** 変更の前に呼ぶ */
  mark() {
    this.past.push(this.shot());
    if (this.past.length > 60) this.past.shift();
    this.future = [];
  }

  /** 何も変わらなかった操作の印を消す */
  unmark() { this.past.pop(); }

  step(from, to) {
    if (!from.length) return false;
    to.push(this.shot());
    Object.assign(this, from.pop());
    this.refresh();
    return true;
  }
  undo() { return this.step(this.past, this.future); }
  redo() { return this.step(this.future, this.past); }
}
