import * as THREE from 'three';

const LIGHT = [0.4, 0.78, 0.48];
const HALF = [0.22, 0.72, 0.66];
const tmp = new THREE.Color();

/** 面の向きによる明暗と、うろこの照り。色は sRGB の 0〜255 */
export function shade([r, g, b], [x, y, z], gloss = 0) {
  const q = Math.abs(z);
  const raw = 0.5 + 0.5 * (x * LIGHT[0] + y * LIGHT[1] + q * LIGHT[2]);
  const k = 0.62 + 0.45 * raw;
  const s = gloss * Math.max(0, x * HALF[0] + y * HALF[1] + q * HALF[2]) ** 22 * 255;
  return [r * k + s, g * k + s, b * k + s];
}

/** 頂点ごとに色を持つ形（面をまたいで色がなめらか）。userData.baked：明暗を焼き込み済み */
export class Geo {
  pos = [];
  col = [];
  fin = [];
  len = [];
  idx = [];

  v(p, [r, g, b], fin = 0, len = 0) {
    this.pos.push(p[0], p[1], p[2]);
    tmp.setRGB(Math.min(1, Math.max(0, r / 255)), Math.min(1, Math.max(0, g / 255)), Math.min(1, Math.max(0, b / 255)), THREE.SRGBColorSpace);
    this.col.push(tmp.r, tmp.g, tmp.b);
    this.fin.push(fin);
    this.len.push(len);
    return this.pos.length / 3 - 1;
  }

  tri(a, b, c) {
    this.idx.push(a, b, c);
  }

  /** a-b と c-d が向かい合う辺 */
  quad(a, b, c, d) {
    this.idx.push(a, c, d, a, d, b);
  }

  /** rows：同じ長さの頂点番号の列。となり同士をつなぐ */
  sheet(rows) {
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) this.quad(rows[i][j], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]);
  }

  build(data = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFin', new THREE.Float32BufferAttribute(this.fin, 1));
    g.setAttribute('aFinT', new THREE.Float32BufferAttribute(this.len, 1));
    g.setIndex(this.idx);
    Object.assign(g.userData, { baked: true }, data);
    return g;
  }
}
