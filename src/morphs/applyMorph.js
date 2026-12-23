import * as THREE from 'three';
import { stretchFins } from './longFin.js';

/**
 * 実在の変色個体・品種の見た目を、陰影を焼き込む前の部品に当てる（creatureBuilder の shapeOf から呼ぶ）。
 * 形は元の種のまま、三角形ごとの色だけを変える（ロングフィンだけ、ひれの頂点も動かす）。
 *   m.paint … 塗り方（morphPaint.js）、m.eye … 瞳の色（書かなければ元のまま）、m.iris … 虹彩の色、m.fins … ひれの伸ばし方
 *   m.pupils … その種の瞳の色（部品の組み立てで作った種は、瞳の色が種ごとに違う）。目だけに使われている色を書く
 *   m.irisHex … 同じく虹彩の色（m.pupils を書いた種で、虹彩も残す・m.iris で塗るとき）
 */
const PUPILS = [0x0c1014, 0x0a0c10];
const SHINES = new Set([0xffffff, 0xf2f2f2]);
const S = THREE.SRGBColorSpace;
const c = new THREE.Color();
const hsl = { h: 0, s: 0, l: 0 };

/** 面ごとの値（重心・元の色・ひれの部位）を集める */
function facesOf(parts) {
  const out = [];
  parts.forEach((g, gi) => {
    if (g.userData.glow || !g.attributes.color) return;
    if (g.index) throw new Error('変色個体：インデックス付きの部品には塗れません');
    const p = g.attributes.position;
    const k = g.attributes.color;
    const fin = g.attributes.aFin;
    const ft = g.attributes.aFinT;
    for (let i = 0; i < p.count; i += 3) {
      c.setRGB(k.getX(i), k.getY(i), k.getZ(i));
      const hex = c.getHex();
      c.getHSL(hsl, S);
      const mid = (f) => (f(i) + f(i + 1) + f(i + 2)) / 3;
      const s = { g, i, hex, ...hsl, x: mid((n) => p.getX(n)), y: mid((n) => p.getY(n)), z: mid((n) => p.getZ(n)), kind: fin ? fin.getX(i) : 0, finT: ft ? mid((n) => ft.getX(n)) : 0, clear: Boolean(g.userData.clear) };
      const n = Math.sin((i + gi * 977) * 12.9898) * 43758.5453;
      s.seed = n - Math.floor(n);
      out.push(s);
    }
  });
  return out;
}

/** 目の面に印を付ける（瞳・光・虹彩）。瞳の色の面を目ごとに集め、その近くを虹彩とみなす */
function markEyes(faces, eye, own = [], irisHex = null) {
  const ringed = own.length ? irisHex : eye?.iris; // null なら、塗らない（own のとき）／瞳のまわり全部（それ以外）
  const hexes = new Set([...PUPILS, ...own, ...(eye?.pupilHex != null ? [eye.pupilHex] : [])]);
  const gap = (s, e) => Math.hypot(s.x - e.x, s.y - e.y, s.z - e.z);
  const eyes = [];
  for (const s of faces) {
    if (s.kind || !hexes.has(s.hex)) continue;
    const e = eyes.find((v) => gap(s, v) < 0.05);
    if (e) e.list.push(s);
    else eyes.push({ x: s.x, y: s.y, z: s.z, list: [s] });
  }
  if (eyes.length > 4) return; // 体の黒い模様が瞳と同じ色の種（目を見分けられない）
  for (const e of eyes) {
    for (const k of ['x', 'y', 'z']) e[k] = e.list.reduce((a, s) => a + s[k], 0) / e.list.length;
    const far = Math.max(...e.list.map((s) => gap(s, e)));
    const ring = eye?.ring ?? far * 2.6;
    for (const s of e.list) s.part = 'pupil';
    for (const s of faces) {
      if (s.part || s.kind) continue;
      const d = gap(s, e);
      if (SHINES.has(s.hex) && d < (eye?.pupil ?? ring * 0.8) * 0.95) s.part = 'shine';
      else if (d < ring * 0.8 && (ringed == null ? !own.length : s.hex === ringed)) s.part = 'iris';
    }
  }
}

export function applyMorph(parts, m, eye = null) {
  const faces = facesOf(parts);
  markEyes(faces, eye, m.pupils, m.irisHex);
  const ls = faces.filter((s) => !s.part).map((s) => s.l).sort((a, b) => a - b);
  const lo = ls[Math.floor(ls.length * 0.04)] ?? 0;
  const hi = ls[Math.floor(ls.length * 0.96)] ?? 1;
  const set = (s, hex) => {
    c.set(hex);
    for (let k = 0; k < 3; k++) s.g.attributes.color.setXYZ(s.i + k, c.r, c.g, c.b);
  };
  for (const s of faces) {
    if (s.part === 'shine') continue;
    if (s.part === 'pupil') {
      if (m.eye != null) set(s, m.eye);
      continue;
    }
    if (s.part === 'iris') {
      if (m.iris != null) set(s, m.iris);
      continue;
    }
    s.q = hi - lo > 0.04 ? (s.l - lo) / (hi - lo) : 0.7;
    const hex = m.paint?.(s);
    if (hex != null) set(s, hex);
  }
  if (m.fins) stretchFins(parts, m.fins);
}
